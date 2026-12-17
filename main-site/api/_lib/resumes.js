// Saved resumes, server side. Migration 045 is the table and the bucket, and
// the decision it records is the same kind AVATARS.md records: section 10 item 1
// says the portal stores no files, and this is the second recorded exception to
// it. Applications themselves stay in Google Forms. Staff see a resume only in
// the admin pages, never in a form and never in a prefilled link.
//
// The shape is forced by section 2 exactly as it is for avatars. The browser
// never receives an anon key, so every byte goes up through a function using the
// service key, and every byte comes back down through one. A Vercel function
// takes at most 4.5 MB of request body, which is why the ceiling is 4 MB.
//
// **Two things are deliberately unlike avatars.**
//
//   **The bucket is private.** An avatar is not a secret; a resume is a name, an
//   address, a phone number and a work history. There is no public URL and no
//   signed URL: a download is a function that checks who is asking and streams
//   the bytes itself, so a link cannot outlive the check that produced it.
//
//   **Nothing here is ever rendered.** The browser is told to save the file, not
//   to show it, and sendResumeFile says so four ways. A PDF or a Word document
//   is a file format with scripting and external references in it, and the one
//   place this portal should never open one is inside its own origin.
//
// **No document parsing on the server.** Everything here is a length check and
// a few bytes of magic number, like avatars. Do not add a PDF or DOCX library:
// a parser in a request path is a large attack surface, and nothing this
// feature does needs to know what the document says.

import { supabase, TABLES } from './supabase.js';

/** The bucket from migration 045. Private, 4 MB, three types, no policies. */
export const RESUME_BUCKET = 'gftvjobs-resumes';

/** 4 MB, under Vercel's 4.5 MB request body ceiling with room for headers. */
export const RESUME_MAXIMUM_BYTES = 4 * 1024 * 1024;

/** Per account. The endpoint enforces it; a check constraint cannot count rows. */
export const RESUME_MAXIMUM_COUNT = 5;

/** The label's ceiling, repeated from the table's check constraint. */
export const RESUME_LABEL_MAXIMUM = 80;

/** The original file name's ceiling, repeated from the table's check constraint. */
export const RESUME_FILE_NAME_MAXIMUM = 200;

/**
 * The three types that may be stored, keyed by the extension an object is
 * stored under. The content types are the ones the bucket's allowed_mime_types
 * and the table's check constraint list, and all three places have to agree.
 */
export const RESUME_TYPES = Object.freeze({
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
});

const PDF_MAGIC = '%PDF-';
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const OLE_MAGIC = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const DOCX_ENTRY = Buffer.from('word/document.xml', 'ascii');

/**
 * Decide what a file is from its first bytes, and never from anything the
 * client said about it. The Content-Type header and the extension are whatever
 * the sender felt like typing, and the bucket's allowed_mime_types is a second
 * line of defence rather than the first.
 *
 *   PDF    starts with %PDF-.
 *   DOCX   is a ZIP, and the archive names word/document.xml. A zip entry's name
 *          is stored uncompressed in both its local header and the central
 *          directory, so looking for the ASCII name needs no unzip library. This
 *          is a plausibility check and not a validation: a zip that merely
 *          mentions the name passes, which is acceptable because nothing here
 *          opens it, and what it excludes is the cases that matter, a renamed
 *          image, a renamed SVG, an .xlsx or .pptx, and an ordinary archive.
 *   DOC    is an OLE compound file, the legacy Word container. Other legacy
 *          Office formats (.xls, .ppt, .msg) share these eight bytes and are not
 *          told apart; the same reasoning applies.
 *
 * @param {Buffer} buffer
 * @returns {{ contentType: string, extension: 'pdf'|'docx'|'doc' }|null}
 */
export function sniffResumeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) return null;

  if (buffer.toString('ascii', 0, PDF_MAGIC.length) === PDF_MAGIC) {
    return { contentType: RESUME_TYPES.pdf, extension: 'pdf' };
  }

  if (buffer.subarray(0, 4).equals(ZIP_MAGIC)) {
    if (buffer.includes(DOCX_ENTRY)) {
      return { contentType: RESUME_TYPES.docx, extension: 'docx' };
    }
    return null;
  }

  if (buffer.subarray(0, 8).equals(OLE_MAGIC)) {
    return { contentType: RESUME_TYPES.doc, extension: 'doc' };
  }

  return null;
}

/**
 * A label or file name made safe to store and show: control characters gone,
 * runs of whitespace collapsed, trimmed, and cut to a length counted in code
 * points, because the table's check constraint counts characters and not UTF-16
 * units and a name ending in an emoji must not be cut in half.
 *
 * @param {unknown} value
 * @param {number} maximum
 * @returns {string}
 */
function tidy(value, maximum) {
  if (typeof value !== 'string') return '';

  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(cleaned).slice(0, maximum).join('').trim();
}

/**
 * A label the applicant typed. Returns null for one that is empty once tidied,
 * so the caller answers { label: 'invalid' } rather than storing a blank.
 * Over-long input is refused, not silently cut, so what is stored is what the
 * person typed.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
export function cleanLabel(value) {
  if (typeof value !== 'string') return null;
  const tidied = tidy(value, RESUME_LABEL_MAXIMUM + 1);
  const length = Array.from(tidied).length;
  if (length < 1 || length > RESUME_LABEL_MAXIMUM) return null;
  return tidied;
}

/**
 * The original file name, for display and for the download's suggested name
 * only. Any directory part is dropped (some browsers and clients send a full
 * path), and the result is never used to build a storage path: that is a random
 * token. Returns null when nothing usable is left.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
export function cleanFileName(value) {
  if (typeof value !== 'string') return null;

  const lastSegment = value.split(/[\\/]/).pop() ?? '';
  const tidied = tidy(lastSegment, RESUME_FILE_NAME_MAXIMUM);

  return tidied === '' ? null : tidied;
}

/**
 * The label to use when the applicant did not give one: the file name without
 * its extension, cut to the label ceiling. Never empty.
 *
 * @param {string} fileName already through cleanFileName
 */
export function defaultLabel(fileName) {
  const withoutExtension = fileName.replace(/\.[A-Za-z0-9]{1,5}$/, '');
  return tidy(withoutExtension, RESUME_LABEL_MAXIMUM) || 'Resume';
}

/**
 * The shape the browser and the admin pages receive. No storage path and no
 * user id: the path is how an object is found, and nothing outside this
 * directory has any use for it.
 */
export function publicResume(row) {
  return {
    id: row.id,
    label: row.label,
    file_name: row.file_name,
    content_type: row.content_type,
    size_bytes: row.size_bytes,
    is_default: row.is_default === true,
    created_at: row.created_at,
  };
}

const COLUMNS = 'id, user_id, label, file_name, content_type, size_bytes, storage_path, is_default, created_at';

/**
 * Every resume an applicant has, the default first and then the newest first.
 * Rows include user_id and storage_path; run them through publicResume before
 * they leave the server.
 *
 * @param {string} userId
 */
export async function listResumes(userId) {
  const { data, error } = await supabase
    .from(TABLES.resumes)
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/**
 * One resume by id, including user_id and storage_path, or null. The caller
 * decides whether the person asking may see it: this does not.
 *
 * @param {string} id
 */
export async function fetchResume(id) {
  const { data, error } = await supabase
    .from(TABLES.resumes)
    .select(COLUMNS)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
}

/**
 * Decide which resume a handoff to a posting carries, per the contract:
 *
 *   key absent       the applicant's default, if they have one. Old clients and
 *                    offline queued clicks do not know about resumes, and
 *                    sending nothing for them would make the feature quietly
 *                    not work for exactly the people least able to notice.
 *   null             none, deliberately.
 *   a uuid           must be this applicant's own, else { valid: false }.
 *
 * @param {Record<string, unknown>} body the parsed request body
 * @param {string} userId
 * @param {(value: unknown) => boolean} isUuid
 * @returns {Promise<{ valid: boolean, resume: object|null }>}
 */
export async function chooseResumeForHandoff(body, userId, isUuid) {
  if (!Object.prototype.hasOwnProperty.call(body, 'resume_id')) {
    const all = await listResumes(userId);
    return { valid: true, resume: all.find((row) => row.is_default) ?? null };
  }

  if (body.resume_id === null) return { valid: true, resume: null };

  if (!isUuid(body.resume_id)) return { valid: false, resume: null };

  const row = await fetchResume(body.resume_id);

  // Somebody else's resume answers exactly like one that does not exist, so
  // this cannot be used to find out which ids are real.
  if (!row || row.user_id !== userId) return { valid: false, resume: null };

  return { valid: true, resume: row };
}

/**
 * Fetch the object's bytes. Throws on failure: a download that cannot be
 * served must say so rather than send an empty file.
 *
 * @param {string} storagePath
 * @returns {Promise<Buffer>}
 */
export async function downloadResumeObject(storagePath) {
  const { data, error } = await supabase.storage.from(RESUME_BUCKET).download(storagePath);
  if (error) throw error;
  if (!data) throw new Error('storage returned no body for a resume');

  return Buffer.from(await data.arrayBuffer());
}

/**
 * RFC 5987 percent encoding for the filename* parameter. encodeURIComponent
 * leaves ' ( ) * alone, and the grammar for an ext-value does not allow them.
 */
function encodeFilename(name) {
  return encodeURIComponent(name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

/**
 * Send a stored resume as a download.
 *
 * Every header here is doing a job:
 *
 *   Content-Type           the type we decided from the bytes at upload, never
 *                          one the client supplied.
 *   Content-Disposition    attachment, so it is saved and never opened in the
 *                          portal's own origin. filename* carries the original
 *                          name in UTF-8; the plain filename is an ASCII
 *                          fallback for the clients that ignore the other.
 *   Cache-Control          private, no-store: this is somebody's personal data,
 *                          and a shared cache or the back button should not
 *                          keep it.
 *   X-Content-Type-Options nosniff, so a browser never decides it knows better.
 *   Content-Security-Policy sandbox, so if anything ever does render it, it
 *                          runs with no scripts and no origin.
 *
 * @param {import('http').ServerResponse} response
 * @param {{ file_name: string, content_type: string }} row
 * @param {Buffer} buffer
 */
export function sendResumeFile(response, row, buffer) {
  const extension = Object.keys(RESUME_TYPES).find((key) => RESUME_TYPES[key] === row.content_type);

  // The stored name is the applicant's own and may have no extension, or the
  // wrong one for a file they renamed. A download that cannot be opened by
  // double clicking is a bad download, so make sure the right one is there.
  let name = row.file_name || 'resume';
  if (extension && !name.toLowerCase().endsWith(`.${extension}`)) name = `${name}.${extension}`;

  const fallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');

  response.statusCode = 200;
  response.setHeader('Content-Type', row.content_type);
  response.setHeader('Content-Length', String(buffer.length));
  response.setHeader(
    'Content-Disposition',
    `attachment; filename="${fallback}"; filename*=UTF-8''${encodeFilename(name)}`
  );
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', 'sandbox');
  response.end(buffer);
}

/**
 * Remove one stored object. Never throws and never fails a request, for the
 * reason avatars.js gives: an orphaned object costs some kilobytes, and a
 * request that failed because a cleanup did costs somebody their deletion.
 *
 * @param {string|null} storagePath
 */
export async function removeResumeObject(storagePath) {
  if (!storagePath) return;

  const { error } = await supabase.storage.from(RESUME_BUCKET).remove([storagePath]);
  if (error) console.warn('[careers-gftv] resume cleanup:', error);
}

/**
 * Remove everything one account has ever uploaded. Storage is not part of the
 * cascade that deletes the applicant's rows, and would keep the files forever.
 *
 * Everything for one account is under {user_id}/, which is why the paths are
 * laid out that way, and listing the folder rather than reading the table
 * catches the orphans a failed cleanup left behind. Never throws.
 *
 * @param {string} userId
 */
export async function removeAllResumeObjects(userId) {
  const { data, error } = await supabase.storage.from(RESUME_BUCKET).list(userId, {
    limit: 100,
  });

  if (error) {
    console.warn('[careers-gftv] resume list for deletion:', error);
    return;
  }

  const paths = (data ?? []).map((entry) => `${userId}/${entry.name}`);
  if (paths.length === 0) return;

  const { error: removeError } = await supabase.storage.from(RESUME_BUCKET).remove(paths);
  if (removeError) console.warn('[careers-gftv] resume bulk cleanup:', removeError);
}

/**
 * Store a new resume for an applicant and return its row.
 *
 * The order is avatars' and for the same reason: object first, then the row,
 * and if the row fails the object is removed again. A row pointing at nothing is
 * a broken download; an object nothing points at is a few kilobytes.
 *
 * The first resume an account uploads becomes its default. Two uploads racing
 * for that place cannot both win, because the partial unique index refuses the
 * second; that one is simply stored as a non-default.
 *
 * @param {string} userId
 * @param {{ buffer: Buffer, type: { contentType: string, extension: string }, fileName: string, label: string, token: string }} file
 * @param {boolean} makeDefault
 */
export async function storeResume(userId, file, makeDefault) {
  const path = `${userId}/${file.token}.${file.type.extension}`;

  const { error: uploadError } = await supabase.storage
    .from(RESUME_BUCKET)
    .upload(path, file.buffer, {
      contentType: file.type.contentType,
      cacheControl: '0',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const insert = (isDefault) =>
    supabase
      .from(TABLES.resumes)
      .insert({
        user_id: userId,
        label: file.label,
        file_name: file.fileName,
        content_type: file.type.contentType,
        size_bytes: file.buffer.length,
        storage_path: path,
        is_default: isDefault,
      })
      .select(COLUMNS)
      .single();

  let { data, error } = await insert(makeDefault);

  // 23505: unique violation. With makeDefault that means somebody else's upload
  // took the default a moment ago.
  if (error && error.code === '23505' && makeDefault) {
    ({ data, error } = await insert(false));
  }

  if (error) {
    await removeResumeObject(path);
    throw error;
  }

  return data;
}

/**
 * Make one resume the default. The partial unique index allows only one per
 * account, so the old default is cleared first and the new one set second; in
 * the gap between them there is none, which is harmless, and if the second step
 * fails the first is undone so the account is not left without one.
 *
 * @param {string} userId
 * @param {string} resumeId
 */
export async function setDefaultResume(userId, resumeId) {
  const { data: previous, error: clearError } = await supabase
    .from(TABLES.resumes)
    .update({ is_default: false })
    .eq('user_id', userId)
    .eq('is_default', true)
    .neq('id', resumeId)
    .select('id');

  if (clearError) throw clearError;

  const { error } = await supabase
    .from(TABLES.resumes)
    .update({ is_default: true })
    .eq('id', resumeId)
    .eq('user_id', userId);

  if (error) {
    for (const row of previous ?? []) {
      await supabase.from(TABLES.resumes).update({ is_default: true }).eq('id', row.id);
    }
    throw error;
  }
}

/**
 * Delete one resume, row first and object second, as avatars do: a row that
 * outlives its object is a broken download, while an object that outlives its
 * row is a few kilobytes. If it was the default, the most recently uploaded of
 * the rest takes over.
 *
 * @param {string} userId
 * @param {{ id: string, storage_path: string, is_default: boolean }} row
 */
export async function deleteResume(userId, row) {
  const { error } = await supabase
    .from(TABLES.resumes)
    .delete()
    .eq('id', row.id)
    .eq('user_id', userId);

  if (error) throw error;

  await removeResumeObject(row.storage_path);

  if (row.is_default) {
    const { data: newest } = await supabase
      .from(TABLES.resumes)
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (newest) {
      const { error: promoteError } = await supabase
        .from(TABLES.resumes)
        .update({ is_default: true })
        .eq('id', newest.id)
        .eq('user_id', userId);

      if (promoteError) console.warn('[careers-gftv] resume default promotion:', promoteError);
    }
  }
}
