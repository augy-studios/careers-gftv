// Talking to /api/account/resumes, and the few facts about a resume file that
// the settings page and the apply picker both need.
//
// Saved resumes are the second file this portal stores for an applicant, after
// the avatar, and the same rules shape both: the bytes always pass through our
// own functions (the browser never talks to Supabase), a Vercel function takes
// at most 4.5 MB per request, and the server decides what a file is from its
// first bytes and not from its name. The table is migrations/045_applicant_
// resumes.sql and the endpoint is api/account/resumes.js.
//
// **Everything checked in this file is a courtesy, not the enforcement.** The
// extension and size checks exist so somebody who picks a photo or a 20 MB file
// is told in the moment, without waiting for an upload that was always going to
// be refused. The server checks again and is the authority.

import { api } from './api.js';
import { t } from './i18n.js';

/** What the file picker offers. Both extensions and types, because phones differ. */
export const RESUME_ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,' +
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** The ceiling the server reports, repeated here so the first refusal is local. */
export const DEFAULT_MAXIMUM_BYTES = 4 * 1024 * 1024;
export const DEFAULT_MAXIMUM_COUNT = 5;

const EXTENSIONS = ['pdf', 'doc', 'docx'];

/**
 * The saved resumes, and the two limits the server applies.
 *
 * @returns {Promise<{ ok: true, resumes: object[], maximumCount: number,
 *                     maximumBytes: number } | { ok: false, error: object }>}
 */
export async function fetchResumes() {
  const result = await api('/api/account/resumes', { locale: false });
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, ...shape(result.data) };
}

/**
 * Upload one file. The raw file is the request body and its name travels in a
 * header, because a multipart body would need the function to parse it and a
 * raw one is read the same way avatar.js's is.
 */
export async function uploadResume(file) {
  const result = await api('/api/account/resumes', {
    method: 'POST',
    locale: false,
    rawBody: file,
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-Resume-Filename': encodeURIComponent(file.name),
    },
  });
  return result.ok ? { ok: true, ...shape(result.data) } : { ok: false, error: result.error };
}

export async function renameResume(id, label) {
  return change(id, { label });
}

export async function makeDefaultResume(id) {
  return change(id, { is_default: true });
}

async function change(id, body) {
  const result = await api(`/api/account/resumes?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    locale: false,
    body,
  });
  return result.ok ? { ok: true, ...shape(result.data) } : { ok: false, error: result.error };
}

export async function deleteResume(id) {
  const result = await api(`/api/account/resumes?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    locale: false,
  });
  return result.ok ? { ok: true, ...shape(result.data) } : { ok: false, error: result.error };
}

/** A plain link. The server answers with Content-Disposition: attachment. */
export function resumeDownloadUrl(id) {
  return `/api/account/resumes?id=${encodeURIComponent(id)}&download=1`;
}

/** The list endpoints all answer { resumes, maximum_count?, maximum_bytes? }. */
function shape(data) {
  return {
    resumes: Array.isArray(data?.resumes) ? data.resumes : [],
    maximumCount: Number(data?.maximum_count) || DEFAULT_MAXIMUM_COUNT,
    maximumBytes: Number(data?.maximum_bytes) || DEFAULT_MAXIMUM_BYTES,
    resume: data?.resume ?? null,
  };
}

/**
 * A reason to refuse a file before sending it, or null.
 *
 * @returns {'invalid'|'too_long'|null} the same codes the server uses, so one
 *          set of sentences covers both.
 */
export function problemWithFile(file, maximumBytes = DEFAULT_MAXIMUM_BYTES) {
  const extension = String(file.name).split('.').pop().toLowerCase();
  if (!EXTENSIONS.includes(extension) || file.size === 0) return 'invalid';
  if (file.size > maximumBytes) return 'too_long';
  return null;
}

/**
 * The sentence for a refusal, from the server's `details` or from
 * problemWithFile. The keys are written out as literals so check-i18n.js can
 * see every one of them.
 */
export function resumeErrorSentence(error) {
  const code = typeof error === 'string' ? error : error?.details?.resume;

  if (code === 'invalid') return t('settings.resumeError_invalid');
  if (code === 'too_long') return t('settings.resumeError_too_long');
  if (code === 'too_many') return t('settings.resumeError_too_many');
  if (error?.details?.label === 'invalid') return t('settings.resumeError_label');

  // Maintenance and network sentences are already worded by api.js.
  return (typeof error === 'object' && error?.message) || t('error.unexpected');
}

/** 1.2 MB, 340 KB. One decimal at most. */
export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  const format = (value) => value.toFixed(1).replace(/\.0$/, '');

  if (n >= 1024 * 1024) return `${format(n / (1024 * 1024))} MB`;
  return `${format(Math.max(1, n / 1024))} KB`;
}
