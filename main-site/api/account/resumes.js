// GET    /api/account/resumes                       the applicant's resumes
// GET    /api/account/resumes?id=<uuid>&download=1  one of them, as a file
// POST   /api/account/resumes                       upload one, raw body
// PATCH  /api/account/resumes?id=<uuid>             rename, or make the default
// DELETE /api/account/resumes?id=<uuid>             remove one
//
// Saved resumes, migration 045. api/_lib/resumes.js is where the reasoning
// lives, and it is worth reading before changing this file: the bucket is
// private, the type is decided from the bytes, and staff read these through the
// admin pages and nowhere else. Applications themselves stay in Google Forms.
//
// **Not readJson, for the upload.** That caps bodies at 64 KB and expects JSON.
// A resume is read raw with its own 4 MB cap, as avatar.js reads an image, and
// the default is not raised globally for one route. PATCH is small JSON and does
// use readJson.
//
// **The type comes from the magic bytes, not from the Content-Type header or the
// file's extension.** Both are whatever the sender felt like typing. The bucket's
// allowed_mime_types is a second line of defence and neither is a reason to
// skip the first.
//
// **The file's name and label travel in headers, not in the body**, because the
// body is the file. They are percent encoded by the client (a name can be
// anything, and a header can only be ASCII): X-Resume-Filename is required and
// X-Resume-Label is optional, defaulting to the file name without its extension.
//
// **Every id is checked against the session's own user.** Somebody else's
// resume answers exactly like one that does not exist, 404, so the route cannot
// be used to find out which ids are real.

import {
  ok,
  fail,
  ERROR_CODES,
  methodNotAllowed,
  failInternal,
  readJson,
} from '../_lib/respond.js';
import { TABLES, supabase } from '../_lib/supabase.js';
import { requireApplicant } from '../_lib/session.js';
import { randomToken } from '../_lib/tokens.js';
import { AUDIT, auditApplicant } from '../_lib/audit.js';
import { isUuid } from '../_lib/job-detail.js';
import { searchParameters } from '../_lib/jobs.js';
import {
  RESUME_MAXIMUM_BYTES,
  RESUME_MAXIMUM_COUNT,
  cleanFileName,
  cleanLabel,
  defaultLabel,
  deleteResume,
  downloadResumeObject,
  fetchResume,
  listResumes,
  publicResume,
  sendResumeFile,
  setDefaultResume,
  sniffResumeType,
  storeResume,
} from '../_lib/resumes.js';
import {
  LIMITS,
  limited,
  recordFailures,
  subjectForUser,
  subjectForIp,
} from '../_lib/rate-limit.js';
import { unavailable } from '../_lib/maintenance.js';

export default async function handler(request, response) {
  if (methodNotAllowed(request, response, ['GET', 'POST', 'PATCH', 'DELETE'])) return;

  // 8.12's shared guard. Off means off, including the API: a disabled control
  // stops nobody with a stale tab or a phase 10 queued action.
  if (await unavailable(response, 'account_settings')) return;

  const session = await requireApplicant(request, response);
  if (!session) return;

  const subjects = [subjectForUser('applicant', session.user.id), subjectForIp(request)];

  // Writes only. Looking at the list or downloading your own file is not what
  // the bucket exists to bound, and a person locked out of uploading for half
  // an hour should still be able to get a file they need.
  if (request.method !== 'GET' && (await limited(response, 'resume', subjects))) return;

  try {
    switch (request.method) {
      case 'GET':
        return await read(request, response, session);
      case 'POST':
        return await upload(request, response, session, subjects);
      case 'PATCH':
        return await update(request, response, session, subjects);
      default:
        return await remove(request, response, session, subjects);
    }
  } catch (cause) {
    return failInternal(response, cause, 'resumes');
  }
}

/** What every successful list answer carries. */
async function listPayload(userId) {
  const rows = await listResumes(userId);
  return rows.map(publicResume);
}

/**
 * The resume named by ?id=, if it exists and is this applicant's. Answers the
 * request itself and returns null when it is not, so the caller reads the same
 * way as it does after readJson.
 */
async function ownResume(request, response, session) {
  const id = searchParameters(request).get('id');

  if (!isUuid(id)) {
    fail(response, ERROR_CODES.NOT_FOUND, 'That resume could not be found.');
    return null;
  }

  const row = await fetchResume(id);

  if (!row || row.user_id !== session.user.id) {
    fail(response, ERROR_CODES.NOT_FOUND, 'That resume could not be found.');
    return null;
  }

  return row;
}

async function read(request, response, session) {
  const parameters = searchParameters(request);

  if (!parameters.has('id')) {
    return ok(response, {
      resumes: await listPayload(session.user.id),
      maximum_count: RESUME_MAXIMUM_COUNT,
      maximum_bytes: RESUME_MAXIMUM_BYTES,
    });
  }

  const row = await ownResume(request, response, session);
  if (!row) return;

  if (parameters.get('download') !== '1') {
    return ok(response, { resume: publicResume(row) });
  }

  const buffer = await downloadResumeObject(row.storage_path);
  return sendResumeFile(response, row, buffer);
}

/**
 * Store a new resume, deciding what it is from its bytes.
 */
async function upload(request, response, session, subjects) {
  // Headers first: they cost nothing, and refusing a bad name before reading
  // four megabytes is kinder to everybody.
  const fileName = cleanFileName(decodeHeader(request.headers['x-resume-filename']));
  if (fileName === null) {
    return fail(response, ERROR_CODES.BAD_REQUEST, 'That file has no usable name.', {
      details: { resume: 'invalid' },
    });
  }

  const rawLabel = request.headers['x-resume-label'];
  let label;
  if (rawLabel === undefined || rawLabel === '') {
    label = defaultLabel(fileName);
  } else {
    label = cleanLabel(decodeHeader(rawLabel));
    if (label === null) {
      return fail(response, ERROR_CODES.BAD_REQUEST, 'That label is not usable.', {
        details: { label: 'invalid' },
      });
    }
  }

  const buffer = await readFile(request, response);
  if (buffer === null) return;

  if (buffer.length === 0) {
    return fail(response, ERROR_CODES.BAD_REQUEST, 'That request carried no file.', {
      details: { resume: 'invalid' },
    });
  }

  const type = sniffResumeType(buffer);
  if (!type) {
    return fail(response, ERROR_CODES.BAD_REQUEST, 'That file is not a PDF or Word document.', {
      details: { resume: 'invalid' },
    });
  }

  const existing = await listResumes(session.user.id);
  if (existing.length >= RESUME_MAXIMUM_COUNT) {
    return fail(response, ERROR_CODES.BAD_REQUEST, 'You already have the most resumes you can keep.', {
      details: { resume: 'too_many' },
    });
  }

  // The first resume an account keeps is its default. If the account has some
  // but none is the default (the last default was deleted and the promotion
  // failed), this one fills the gap rather than leaving the account without.
  const makeDefault = !existing.some((row) => row.is_default);

  const row = await storeResume(
    session.user.id,
    { buffer, type, fileName, label, token: randomToken(16) },
    makeDefault
  );

  await recordFailures('resume', subjects, LIMITS.resume);

  // Ids and sizes only. The label and the file name are a person's own words and
  // frequently their name, and the audit log is read by more people than the
  // file is.
  await auditApplicant(
    session.user,
    AUDIT.RESUME_ADDED,
    { resume_id: row.id, bytes: buffer.length, type: type.extension },
    { targetTable: TABLES.resumes, targetId: row.id }
  );

  return ok(response, { resume: publicResume(row), resumes: await listPayload(session.user.id) });
}

/**
 * Rename a resume, or make it the default. Both can be sent at once.
 */
async function update(request, response, session, subjects) {
  const row = await ownResume(request, response, session);
  if (!row) return;

  const body = await readJson(request, response);
  if (body === null) return;

  const changes = {};

  if (body.label !== undefined) {
    const label = cleanLabel(body.label);
    if (label === null) {
      return fail(response, ERROR_CODES.BAD_REQUEST, 'That label is not usable.', {
        details: { label: 'invalid' },
      });
    }
    changes.label = label;
  }

  // Only true is meaningful. A default is replaced by choosing another, never
  // switched off, because "exactly one" is the rule and a false would make a
  // request that cannot be honoured.
  if (body.is_default !== undefined && body.is_default !== true) {
    return fail(response, ERROR_CODES.BAD_REQUEST, 'A resume becomes the default by choosing it.', {
      details: { is_default: 'invalid' },
    });
  }

  if (changes.label === undefined && body.is_default !== true) {
    return fail(response, ERROR_CODES.BAD_REQUEST, 'There was nothing to change.');
  }

  if (changes.label !== undefined && changes.label !== row.label) {
    const { error } = await supabase
      .from(TABLES.resumes)
      .update({ label: changes.label })
      .eq('id', row.id)
      .eq('user_id', session.user.id);

    if (error) throw error;
  }

  const becameDefault = body.is_default === true && !row.is_default;
  if (becameDefault) await setDefaultResume(session.user.id, row.id);

  await recordFailures('resume', subjects, LIMITS.resume);

  await auditApplicant(
    session.user,
    AUDIT.RESUME_UPDATED,
    { resume_id: row.id, renamed: changes.label !== undefined, made_default: becameDefault },
    { targetTable: TABLES.resumes, targetId: row.id }
  );

  return ok(response, { resumes: await listPayload(session.user.id) });
}

async function remove(request, response, session, subjects) {
  const row = await ownResume(request, response, session);
  if (!row) return;

  await deleteResume(session.user.id, row);

  await recordFailures('resume', subjects, LIMITS.resume);

  await auditApplicant(
    session.user,
    AUDIT.RESUME_REMOVED,
    { resume_id: row.id, was_default: row.is_default === true },
    { targetTable: TABLES.resumes, targetId: row.id }
  );

  return ok(response, { resumes: await listPayload(session.user.id) });
}

/**
 * A percent encoded header value, decoded. Returns null for anything that is
 * missing or is not valid percent encoding, which both read as "not usable".
 */
function decodeHeader(value) {
  if (typeof value !== 'string') return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/**
 * The raw request body, refusing anything over the cap as it arrives rather
 * than after the whole thing is in memory.
 *
 * Answers the request itself and returns null when it refuses, matching
 * readJson's contract.
 *
 * Vercel's helper layer parses some content types before the handler runs, and
 * for application/octet-stream it hands over a Buffer in request.body with the
 * stream already consumed. A Buffer is used as it is, with the same cap. Any
 * other already parsed body (JSON, text) is not a file and is refused as one.
 */
async function readFile(request, response) {
  const tooLong = () => {
    fail(response, ERROR_CODES.PAYLOAD_TOO_LARGE, 'That file is too large.', {
      details: { resume: 'too_long' },
    });
    return null;
  };

  // A declared length over the cap is refused before a byte is read. Not
  // trusted for anything else: the loop below counts what actually arrives.
  const declared = Number(request.headers['content-length']);
  if (Number.isFinite(declared) && declared > RESUME_MAXIMUM_BYTES) return tooLong();

  if (request.body !== undefined && request.body !== null) {
    if (Buffer.isBuffer(request.body)) {
      return request.body.length > RESUME_MAXIMUM_BYTES ? tooLong() : request.body;
    }

    fail(response, ERROR_CODES.BAD_REQUEST, 'That request did not carry a file.', {
      details: { resume: 'invalid' },
    });
    return null;
  }

  const chunks = [];
  let size = 0;

  try {
    for await (const chunk of request) {
      size += chunk.length;
      if (size > RESUME_MAXIMUM_BYTES) return tooLong();
      chunks.push(chunk);
    }
  } catch (cause) {
    failInternal(response, cause, 'resume body');
    return null;
  }

  return Buffer.concat(chunks);
}
