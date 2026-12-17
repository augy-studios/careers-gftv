// The small choice that comes before the handoff when somebody has saved
// resumes: which one goes with this application, or none.
//
// **It is a step in front of 7c, not a change to it.** The ordering rules in
// apply-dialog.js still hold, and they hold from the click on Continue here:
//
//   - The handoff modal goes up in the same tick as that click, with nothing
//     awaited first. The picker closes and apply.js opens the modal in the
//     same function, so there is no frame where the page shows neither.
//   - The new tab is still held back at least 800ms by apply-dialog.js, and a
//     blocked tab still turns into a real anchor. The click on Continue is a
//     fresh user gesture exactly as the click on Apply was.
//   - **The picker never makes a request.** The list was loaded alongside the
//     applicant's state when the page drew, so nothing here waits on the network.
//     If that list could not be loaded, apply.js does not open this at all and
//     leaves resume_id out, so the server uses the default.
//
// A native <dialog> through dialog.js's createDialog, like the other modals, so
// the focus trap, Escape and the backdrop come from the browser. Dismissing it
// is not an answer and starts nothing: no application row is written until
// Continue.

import { t } from './i18n.js';
import { createDialog } from './dialog.js';
import { escapeHtml } from './markdown.js';
import { formatDate } from './format.js';
import { formatFileSize } from './resumes-api.js';

/** The address of the section on the settings page. */
export const RESUMES_SETTINGS_PATH = '/account/settings#resumes';

/**
 * Show the choice.
 *
 * Synchronous: the dialog is on screen when this returns, which is what lets
 * the click that opened it stay inside one tick.
 *
 * @param {{
 *   resumes: Array<{ id: string, label: string, file_name: string,
 *                    size_bytes: number, is_default: boolean, created_at: string }>,
 *   jobTitle: string,
 *   onContinue: (resumeId: string|null) => void
 * }} options onContinue is called inside the click on Continue, after the
 *   picker has closed, with a resume id or null for "Don't send a resume".
 */
export function openResumePicker({ resumes, jobTitle, onContinue }) {
  const preselected = (resumes.find((resume) => resume.is_default) ?? resumes[0]).id;

  const rows = resumes
    .map(
      (resume) => `
        <label class="resume-choice">
          <input type="radio" name="resume" value="${escapeHtml(resume.id)}"
                 ${resume.id === preselected ? 'checked' : ''}>
          <span class="resume-choice-text">
            <span class="resume-choice-label">
              ${escapeHtml(resume.label)}
              ${
                resume.is_default
                  ? `<span class="badge badge-paid">${escapeHtml(t('settings.resumeDefault'))}</span>`
                  : ''
              }
            </span>
            <span class="muted resume-choice-meta">${escapeHtml(
              t('settings.resumeMeta', {
                name: resume.file_name,
                size: formatFileSize(resume.size_bytes),
                date: formatDate(resume.created_at),
              })
            )}</span>
          </span>
        </label>`
    )
    .join('');

  const dialog = createDialog({
    id: 'resumePicker',
    titleKey: 'apply.resumeTitle',
    bodyHtml: `
      <p class="apply-lede">${escapeHtml(t('apply.resumeBody', { title: jobTitle }))}</p>

      <fieldset class="resume-choices">
        <legend class="visually-hidden">${escapeHtml(t('apply.resumeLegend'))}</legend>
        ${rows}
        <label class="resume-choice">
          <input type="radio" name="resume" value="">
          <span class="resume-choice-text">
            <span class="resume-choice-label">${escapeHtml(t('apply.resumeNone'))}</span>
          </span>
        </label>
      </fieldset>

      <p class="field-hint">
        <a href="${RESUMES_SETTINGS_PATH}">${escapeHtml(t('apply.resumeManage'))}</a>
      </p>

      <div class="danger-actions">
        <button type="button" class="btn btn-secondary" data-close-dialog>
          ${escapeHtml(t('danger.cancel'))}
        </button>
        <button type="button" class="btn btn-primary" data-resume-continue data-autofocus>
          ${escapeHtml(t('apply.resumeContinue'))}
        </button>
      </div>`,
  });

  dialog.panel.querySelector('[data-resume-continue]').addEventListener('click', () => {
    const chosen = dialog.panel.querySelector('input[name="resume"]:checked');
    const id = chosen && chosen.value !== '' ? chosen.value : null;

    // Closed first and the callback second, both before this handler returns.
    dialog.close();
    onContinue(id);
  });

  dialog.open();
}
