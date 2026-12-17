// /api/admin/resume
//
//   GET ?id=<resume uuid>   the saved resume file, streamed
//
// Applicants keep resumes on their profile and pick one per application (see
// api/account/resumes.js). Applications themselves still go through Google
// Forms and the form never sees the file, so this route is the only way a
// resume reaches a person: staff, from the two admin pages.
//
// **Who may download is whoever may see applications, and nobody else.** That
// is requireStaff, admins and job posters alike, because the tracking page in
// 8.3 is a poster's page and the resume is shown on its rows. It is not
// requireAdmin: 8.9's applicant accounts page is admins only, but a poster who
// is allowed to see who applied and their contact details is not being handed
// anything new by the file they sent. A caller with no staff session gets
// requireStaff's own 404, so the route does not announce itself to the public.
//
// **Every download is audited**, RESUME_VIEWED with the resume and applicant
// ids, because this is personal data leaving storage. The row is written before
// the bytes are sent, the same ordering the destructive routes use, and a
// failed audit write is logged by recordAudit rather than blocking staff.
//
// The bytes always pass through this function and are never a signed URL, so
// the browser never talks to Storage, and the response headers (attachment,
// nosniff, sandbox, no-store) come from sendResumeFile in api/_lib/resumes.js.

import { fail, ERROR_CODES, methodNotAllowed, failInternal } from '../_lib/respond.js';
import { TABLES, supabase } from '../_lib/supabase.js';
import { requireStaff } from '../_lib/session.js';
import { AUDIT, auditStaff } from '../_lib/audit.js';
import { isAdmin, isUuid, parameters } from '../_lib/admin.js';
import { fetchResume, downloadResumeObject, sendResumeFile } from '../_lib/resumes.js';

export default async function handler(request, response) {
  if (methodNotAllowed(request, response, ['GET', 'HEAD'])) return;

  const session = await requireStaff(request, response);
  if (!session) return;

  try {
    const id = parameters(request).get('id');
    if (!isUuid(id ?? '')) return fail(response, ERROR_CODES.BAD_REQUEST, 'That is not a resume id.');

    const row = await fetchResume(id);
    if (!row) return fail(response, ERROR_CODES.NOT_FOUND, 'That resume could not be found.');

    // Admins can open any saved resume, because the applicant detail they
    // already see (api/admin/applicants.js is admin only) lists them all. A job
    // poster reaches resumes only from the tracking page, so a poster gets one
    // only when it was actually sent with an application. Without this, a
    // poster holding a resume id could read a file the applicant never sent to
    // anybody. Answered as 404, not 403, so the id is not confirmed to exist.
    if (!isAdmin(session.user) && !(await sentWithAnApplication(row.id))) {
      return fail(response, ERROR_CODES.NOT_FOUND, 'That resume could not be found.');
    }

    // The object can be missing while the row is not, if a storage delete
    // half finished. Treated as not found rather than as a server fault.
    let buffer;
    try {
      buffer = await downloadResumeObject(row.storage_path);
    } catch (cause) {
      console.error('admin resume: object missing', id, cause?.message ?? cause);
      return fail(response, ERROR_CODES.NOT_FOUND, 'That resume could not be found.');
    }

    await auditStaff(
      session.user,
      AUDIT.RESUME_VIEWED,
      { resume_id: row.id, applicant_id: row.user_id, file_name: row.file_name },
      { targetTable: TABLES.resumes, targetId: row.id }
    );

    sendResumeFile(response, row, buffer);
    return undefined;
  } catch (cause) {
    return failInternal(response, cause, 'admin resume');
  }
}

/**
 * Whether any tracking row records this resume as the one sent.
 * @param {string} resumeId
 */
async function sentWithAnApplication(resumeId) {
  const { data, error } = await supabase
    .from(TABLES.applications)
    .select('id')
    .eq('resume_id', resumeId)
    .limit(1);

  if (error) throw error;
  return (data ?? []).length > 0;
}
