// "Your resumes" on /account/settings.
//
// Up to five saved files per account, one of them the default. The applicant
// picks which one to send each time they apply, on the posting page (see
// resume-picker.js), and staff open them from the admin pages only. Nothing
// here puts a link to a resume in a Google Form: applications are still made in
// Google Forms exactly as before.
//
// Written like the picture section beside it, and for the same reasons:
//
//   - **Uploading sends the raw file as the request body**, with its name in a
//     header. A Vercel function takes at most 4.5 MB per request, so the cap is
//     4 MB, and the bytes come through our own function because the browser
//     never talks to Supabase.
//   - **A control that cannot work says why and stays on screen.** Offline it
//     reads the section 14 sentence, under the account_settings switch it reads
//     the maintenance sentence, and at five resumes it says so. Hiding it would
//     teach people the feature does not exist.
//   - **The list is drawn here and not carried on data-i18n attributes**,
//     because every line depends on the resume, so a language change is a
//     redraw.
//
// The size and type checks before an upload are a courtesy so a photo or a very
// large file is refused at once. The server decides what a file is from its
// first bytes, and that is the one that counts.

import { t } from './i18n.js';
import { formatDate } from './format.js';
import { hydrateIcons } from './icons.js';
import { escapeHtml } from './account-row.js';
import { confirmAction } from './danger-confirm.js';
import { loadBuildStatus, applyFeatureGating } from './build-status.js';
import { applyNetworkGating } from './offline.js';
import {
  RESUME_ACCEPT,
  DEFAULT_MAXIMUM_BYTES,
  DEFAULT_MAXIMUM_COUNT,
  fetchResumes,
  uploadResume,
  renameResume,
  makeDefaultResume,
  deleteResume,
  resumeDownloadUrl,
  problemWithFile,
  resumeErrorSentence,
  formatFileSize,
} from './resumes-api.js';

/** The label's length limit, the same one the table checks. */
const LABEL_MAX = 80;

let resumes = [];
let maximumCount = DEFAULT_MAXIMUM_COUNT;
let maximumBytes = DEFAULT_MAXIMUM_BYTES;

// 'loading' | 'ready' | 'failed'. Failed is its own state, because a list that
// could not be fetched is not an empty list, and saying "no resumes yet" to
// somebody who has three would invite them to upload a fourth for nothing.
let status = 'loading';
let uploading = false;

/** Draw the section and load the list. Called once the page has a session. */
export async function mountResumes() {
  const section = document.querySelector('#resumes');
  if (!section) return;

  paint();
  document.addEventListener('gftv:localechange', () => paint());

  await load();
}

async function load() {
  status = 'loading';
  paint();

  const result = await fetchResumes();
  if (!result.ok) {
    status = 'failed';
    paint();
    return;
  }

  take(result);
  status = 'ready';
  paint();
}

function take(result) {
  resumes = result.resumes;
  maximumCount = result.maximumCount;
  maximumBytes = result.maximumBytes;
}

/* -------------------------------------------------------------------------
 * Drawing
 * ---------------------------------------------------------------------- */

function paint() {
  const controls = document.querySelector('#resumeControls');
  const list = document.querySelector('#resumeList');
  if (!controls || !list) return;

  if (status === 'loading') {
    controls.innerHTML = `<p class="muted" role="status">${escapeHtml(t('settings.resumesLoading'))}</p>`;
    list.replaceChildren();
    return;
  }

  if (status === 'failed') {
    controls.innerHTML = `
      <p class="callout warn" role="alert">${escapeHtml(t('settings.resumesLoadFailed'))}</p>
      <button type="button" class="btn btn-secondary" id="resumeRetry">
        ${escapeHtml(t('settings.resumesRetry'))}
      </button>`;
    controls.querySelector('#resumeRetry').addEventListener('click', load);
    list.replaceChildren();
    return;
  }

  paintControls(controls);
  paintList(list);
  settle(document.querySelector('#resumes'));
}

function paintControls(controls) {
  const full = resumes.length >= maximumCount;

  // **At the limit the button is disabled by this file and not marked as
  // needing the network**, so coming back online cannot re-enable it: offline.js
  // gives back only what it took, and it only takes what is marked. Everything
  // here is redrawn from scratch on each change, which also wipes any stale
  // title or hint left by an earlier pass.
  const gating = full || uploading
    ? 'disabled aria-disabled="true"'
    : 'data-needs-network="resume" data-needs-network-hint data-feature="account_settings" data-feature-hint';

  controls.innerHTML = `
    <p class="resume-count" id="resumeCount">${escapeHtml(
      t('settings.resumesCount', { count: resumes.length, total: maximumCount })
    )}</p>
    <div class="resume-controls-row">
      <input type="file" id="resumeInput" accept="${escapeHtml(RESUME_ACCEPT)}"
             class="visually-hidden" tabindex="-1"
             aria-label="${escapeHtml(t('settings.resumeChoose'))}">
      <button type="button" class="btn btn-secondary" id="resumeChoose" ${gating}>
        ${escapeHtml(uploading ? t('settings.resumeUploading') : t('settings.resumeChoose'))}
      </button>
    </div>
    ${
      full
        ? `<p class="field-hint">${escapeHtml(t('settings.resumeLimit', { total: maximumCount }))}</p>`
        : ''
    }
    <p class="field-hint">${escapeHtml(
      t('settings.resumeHint', { size: formatFileSize(maximumBytes) })
    )}</p>`;

  const input = controls.querySelector('#resumeInput');
  const choose = controls.querySelector('#resumeChoose');

  choose.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    // Cleared at once so choosing the same file twice fires change twice.
    input.value = '';
    if (file) await upload(file);
  });
}

function paintList(list) {
  if (resumes.length === 0) {
    list.innerHTML = `<li class="muted">${escapeHtml(t('settings.resumesEmpty'))}</li>`;
    return;
  }

  list.innerHTML = resumes.map(rowMarkup).join('');
  hydrateIcons(list);

  list.querySelectorAll('[data-resume-action]').forEach((button) => {
    const id = button.closest('[data-resume-id]').getAttribute('data-resume-id');
    const action = button.getAttribute('data-resume-action');
    button.addEventListener('click', () => {
      if (action === 'rename') rename(id);
      if (action === 'default') makeDefault(id);
      if (action === 'delete') remove(id);
    });
  });
}

function rowMarkup(resume) {
  const id = escapeHtml(resume.id);

  return `
    <li class="report-item" data-resume-id="${id}">
      <div class="report-item-head">
        <strong class="report-item-target">${escapeHtml(resume.label)}</strong>
        ${
          resume.is_default
            ? `<span class="badge badge-paid">${escapeHtml(t('settings.resumeDefault'))}</span>`
            : ''
        }
      </div>
      <p class="resume-item-meta muted">${escapeHtml(
        t('settings.resumeMeta', {
          name: resume.file_name,
          size: formatFileSize(resume.size_bytes),
          date: formatDate(resume.created_at),
        })
      )}</p>
      <div class="resume-item-actions">
        <a class="btn btn-secondary" href="${escapeHtml(resumeDownloadUrl(resume.id))}">
          ${escapeHtml(t('settings.resumeDownload'))}
        </a>
        <button type="button" class="btn btn-quiet" data-resume-action="rename"
                data-needs-network="resume" data-feature="account_settings">
          ${escapeHtml(t('settings.resumeRename'))}
        </button>
        ${
          resume.is_default
            ? ''
            : `<button type="button" class="btn btn-quiet" data-resume-action="default"
                       data-needs-network="resume" data-feature="account_settings">
                 ${escapeHtml(t('settings.resumeMakeDefault'))}
               </button>`
        }
        <button type="button" class="btn btn-quiet" data-resume-action="delete"
                data-needs-network="resume" data-feature="account_settings">
          ${escapeHtml(t('settings.resumeDelete'))}
        </button>
      </div>
    </li>`;
}

/**
 * The two reasons a drawn control can be held down, applied to what was just
 * drawn. These controls did not exist when the page's own passes ran, the same
 * situation apply.js documents for the Apply button, and neither pass undoes
 * the other.
 */
function settle(root) {
  loadBuildStatus().then((built) => applyFeatureGating(built, root));
  applyNetworkGating(root);
}

/* -------------------------------------------------------------------------
 * Messages
 * ---------------------------------------------------------------------- */

function say(kind, message) {
  const error = document.querySelector('#resumeError');
  const ok = document.querySelector('#resumeMessage');
  if (error) {
    error.textContent = kind === 'error' ? (message ?? '') : '';
    error.hidden = kind !== 'error';
  }
  if (ok) {
    ok.textContent = kind === 'ok' ? (message ?? '') : '';
    ok.hidden = kind !== 'ok';
  }
}

function labelOf(id) {
  return resumes.find((resume) => resume.id === id)?.label ?? '';
}

/* -------------------------------------------------------------------------
 * Actions
 * ---------------------------------------------------------------------- */

async function upload(file) {
  say(null);

  const problem = problemWithFile(file, maximumBytes);
  if (problem) {
    say('error', resumeErrorSentence(problem));
    return;
  }

  uploading = true;
  paint();

  const result = await uploadResume(file);

  uploading = false;

  if (!result.ok) {
    paint();
    say('error', resumeErrorSentence(result.error));
    return;
  }

  take(result);
  paint();
  say('ok', t('settings.resumeSaved'));
}

async function rename(id) {
  say(null);

  const answer = await confirmAction({
    title: t('settings.resumeRenameTitle'),
    confirmLabel: t('settings.resumeRenameSave'),
    danger: false,
    field: {
      label: t('settings.resumeRenameLabel'),
      value: labelOf(id),
      maxLength: LABEL_MAX,
    },
  });

  // Cancelled, or left empty. An empty name is not a rename, and the endpoint
  // would refuse it anyway.
  if (!answer?.value || answer.value === labelOf(id)) return;

  const result = await renameResume(id, answer.value);
  if (!result.ok) {
    say('error', resumeErrorSentence(result.error));
    return;
  }

  take(result);
  paint();
  say('ok', t('settings.resumeRenamed'));
}

async function makeDefault(id) {
  say(null);

  const label = labelOf(id);
  const result = await makeDefaultResume(id);
  if (!result.ok) {
    say('error', resumeErrorSentence(result.error));
    return;
  }

  take(result);
  paint();
  say('ok', t('settings.resumeNowDefault', { label }));
}

async function remove(id) {
  say(null);

  const resume = resumes.find((item) => item.id === id);
  if (!resume) return;

  // The ordinary "are you sure", not the three step ritual: a resume is a file
  // somebody can upload again in a minute, which is the line danger-confirm.js
  // draws between the two.
  const confirmed = await confirmAction({
    title: t('settings.resumeDeleteTitle', { label: resume.label }),
    body: t('settings.resumeDeleteBody'),
    consequences: resume.is_default && resumes.length > 1 ? [t('settings.resumeDeleteDefault')] : [],
    confirmLabel: t('settings.resumeDeleteConfirm'),
  });
  if (!confirmed) return;

  const result = await deleteResume(id);
  if (!result.ok) {
    say('error', resumeErrorSentence(result.error));
    return;
  }

  take(result);
  paint();
  say('ok', t('settings.resumeDeleted'));
}
