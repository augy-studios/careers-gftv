// Maintenance switches, from 0c and 8.12. Added to the specification on
// 21 August 2026 and built in phase 7, ahead of the rest of the settings in
// 8.10, so there is a lever for turning a broken feature off before the phases
// that add the most surface.
//
// A feature that has shipped can break. Until now the only lever for that was a
// deploy. An admin can now flip any shipped feature off temporarily and back on
// the same way.
//
// Five things about it that are decisions rather than implementation, and the
// reason each one is here rather than somewhere more convenient:
//
//   **It never edits build-status.json.** That file is the record of what has
//   been built; an override is the record of what is working right now.
//   Conflating them would have a deploy silently undo an outage response. The
//   override is a row in gftvjobs_settings, which is also the only place an
//   admin can write to from a dashboard.
//
//   **Off means off, including the API.** `unavailable` below is the shared
//   guard every flippable route calls, and it answers 503. It was called
//   requireFeature while this comment was written and this line kept the old
//   name for a fortnight, which is how a grep for the guard came back empty on
//   3 September 2026 and briefly looked like a missing one. Twenty three route
//   files import it. A disabled button
//   stops nobody with the endpoint, a stale tab, or a phase 10 queued action,
//   and if a feature is off because it is broken then the endpoint is the
//   broken thing.
//
//   **Its own sentence, never the phase one.** notYetAvailable in respond.js
//   says "Will be available in Phase 6", which is a lie about a feature
//   somebody used last week and makes a real outage indistinguishable from an
//   unbuilt one. This has its own, plus whatever note the admin wrote, which is
//   public and is shown exactly as typed.
//
//   **The denylist is in code.** Sign in and registration in both realms, and
//   anything the maintenance page itself needs. Flipping sign in off locks every
//   applicant out with no way back, and can lock out the admin who would undo
//   it. The page shows those as permanently unavailable with the reason rather
//   than hiding them, so somebody looking for the switch finds out why there is
//   not one instead of concluding the page is broken.
//
//   **This is not applications_open and the two are never merged.**
//   applications_open is a policy choice, that we are not taking applications at
//   the moment. A maintenance flip says something is broken. They read
//   completely differently to an applicant, and which of the two it is is the
//   one thing somebody turned away actually wants to know.
//
// The staleness is settings.js's minute, which is the right window: a flip
// reaching everybody inside a minute is fast enough, and a table read per
// request would not be.

import { createRequire } from 'node:module';

import { getSetting, putSetting } from './settings.js';
import { ERROR_CODES, fail } from './respond.js';

// The feature map, from the one file 0c makes the source of truth. Required
// rather than imported with an attribute so the bundler traces it into the
// function: the path is a literal, which is what makes that work.
//
// The server needs it for one thing only, and it is worth being clear about
// which: validating that a key somebody is trying to flip is a real feature
// whose phase has shipped. What the *client* draws comes from the same file
// fetched over HTTP, as it has since phase 1.
const require = createRequire(import.meta.url);
const buildStatus = require('../../assets/build-status.json');

/** The settings key the overrides live under. */
export const OVERRIDES_KEY = 'feature_overrides';

/**
 * How stale an override may be before it is read again. Five seconds.
 *
 * settings.js caches for a minute, which is right for a policy value like the
 * reapply cooldown: it is read on every apply and changed twice a year. This
 * one is different in both directions. It is read by a page load rather than by
 * a write, so re-reading it costs one small query on a five row table; and it
 * is changed *during an incident*, by somebody who flips a switch and then
 * reloads the public page to check. A minute of "did that work?" is the wrong
 * answer to give them, and it is the answer they were getting: a minute here,
 * plus thirty seconds of edge cache and sixty of stale-while-revalidate on
 * api/public/feature-status, came to about ninety seconds.
 *
 * Five seconds rather than none because the cost is per instance rather than
 * per request: a burst of traffic still collapses to one query per instance per
 * five seconds, which is the property that made the cache worth having.
 */
const FRESH_MILLISECONDS = 5 * 1000;

/**
 * Features that can never be flipped, with the reason each one is on the list.
 *
 * The reasons are shown on the page, so they are written for an admin to read
 * rather than as code comments. 8.12: "Show them greyed with the reason, so an
 * admin looking for the switch finds out why there is not one rather than
 * concluding the page is broken."
 */
export const DENYLIST = Object.freeze({
  applicant_login: 'Turning sign in off would lock every applicant out with no way back.',
  applicant_register: 'Registration is how somebody gets an account in the first place.',
  staff_login: 'Turning staff sign in off would lock you out of this page.',
  forgot_password: 'The only way back in for somebody who has lost their password.',
  recovery_codes: 'Part of getting back into an account, per 5c.',
  passkeys: 'A second factor. Turning it off would lock out anybody who has only that.',
  trusted_devices: 'Part of signing in, and turning it off would not stop a sign in anyway.',
  admin_dashboard: 'This page lives inside the dashboard.',
  admin_maintenance: 'This is that page. Switching it off would remove the way back.',
  // Phase 12 part 8, and the only entry here that is on the list for not
  // existing on the site at all rather than for being load bearing on it. The
  // key names seed.mjs, a script somebody runs from their own machine to put
  // sample postings and sample accounts in for testing. There is nothing
  // running on this site for a switch to reach, and the honest answer to an
  // admin looking for one is that sentence rather than a switch that does
  // nothing. What removes seeded data is `node seed.mjs --clear --yes`.
  seed: 'A script run from a developer machine, not a part of the site. There is nothing here to switch off.',
  // Phase 14, 3 September 2026, and the same argument as `seed` arriving from a
  // second direction: a switch here reaches nothing.
  //
  // **The docs site is a separate Vercel project and reads no switch from this
  // one.** Nothing in `docs-site/` fetches `/api/public/feature-status`, so
  // flipping `docs_site` off would leave the site it names running exactly as
  // before while this dashboard said otherwise. The five keys became visible on
  // the maintenance page the day phase 13 read `shipped`, and the check that
  // every visible feature owes a "where is it" sentence has failed since.
  //
  // Making the docs site read the switch was offered and was not taken: the
  // control that lies is the problem, and a sentence saying why there is no
  // switch is the honest half of it. Whoever wires it up later deletes the four
  // docs entries here and writes their sentences instead.
  docs_site:
    'A separate deployment that reads no switch from here, so this would change nothing on the site it names.',
  docs_staff_login:
    'Sign in, on a site that reads no switch from here. It would lock staff out of the guides if it worked.',
  admin_docs_content:
    'The staff guides are pages on the docs site, which reads no switch from here.',
  translation_helper_guide: 'A page on the docs site, which reads no switch from here.',
  admin_docs:
    'A redirect in vercel.json to the docs site. A redirect consults nothing, so there is no switch to flip.',
  // Not a docs site key, and here on its own merits: the reason the applicant
  // set above is on this list is the reason the staff set is.
  staff_recovery_codes:
    'Part of getting a staff account back, exactly as the applicant codes above are.',
  // Phase 15 part 1, 12 September 2026. **Every other language is a switch on
  // this page and English is not.** `locale_zh`, `locale_ms` and
  // `locale_ta` are feature keys, and a language is published when its key's
  // phase has shipped and the switch is on; that is what keeps a dictionary
  // that is still an English copy off the control while somebody fills it
  // in. English is the default and the fallback layer under every other
  // dictionary, so switching it off would leave the site with no language to
  // fall back to, which is `applicant_login`'s argument arriving from a
  // different direction.
  //
  // This entry replaced `more_languages`, which sat here for a day saying no
  // route consulted a switch to serve a language. Now every route does, through
  // api/_lib/locales.js.
  locale_en:
    'English is the default and the layer every other dictionary falls back to. Switching it off would leave nothing to fall back to.',
});

/** Whether a feature key may be flipped at all. */
export function isFlippable(key) {
  return !(key in DENYLIST);
}

/**
 * Features that are off until an admin switches them on, with the standing
 * note each one carries while it waits. The mirror image of the overrides.
 *
 * Phase 15 part 1, 12 September 2026. Malay and Tamil are the last phase of
 * the build and were always a plan and not a promise: the phase ships the
 * backbone, two dictionaries that are copies of the English, and the words in
 * them are somebody else's to write. So the phase flips to shipped with both
 * languages still off, and they go on the day a translation is in and checked.
 *
 * The switch mechanism as phase 7 built it could not say that. An override is
 * a record that an admin turned something *off*, ignored while its phase reads
 * `building` and absent the moment it reads `shipped`, so a language key would
 * have come on at the flip and offered an English copy under a Malay heading.
 * Section 7 of the memo records the same limit from phase 13, when
 * `HELLO_WRITES_ENABLED` had to be a constant for the same reason. This is the
 * third answer, and it fits because the thing held is meant to be switched on
 * from the dashboard and not by a deploy: for a key in this list, no override
 * means off, and the override that exists is the one saying on.
 *
 * The note is shown wherever the maintenance note would be, so a reader who
 * asks the API for Malay is told why it is not there, in the same sentence
 * shape as any other switched off feature. It is English, like the reasons
 * above, and the dictionary's `featureHeld.<key>` wins on the page when it has
 * one.
 *
 * **Empty since 1 December 2026, and kept.** Both dictionaries were written
 * and the two keys left this list, so `locale_ms` and `locale_ta` are ordinary
 * shipped keys: on unless an admin switches one off, with a note, like any
 * other feature. The mechanism stays because the next thing that ships before
 * it should be seen needs exactly this, and an empty list costs nothing. The
 * memo's section 9 has the day it happened.
 */
export const HELD = Object.freeze({});

/** Whether a feature key is off until switched on. */
export function isHeld(key) {
  return key in HELD;
}

/* -------------------------------------------------------------------------
 * The feature map, and which of it has shipped
 * ---------------------------------------------------------------------- */

/** Every feature key in the map, with the phase it belongs to. */
export function featureMap() {
  return buildStatus.features ?? {};
}

/** Phase number to status, from the same file. */
function phaseStatus() {
  const map = new Map();
  for (const phase of buildStatus.phases ?? []) map.set(phase.number, phase.status);
  return map;
}

/**
 * Whether a feature's phase has shipped.
 *
 * A feature that has not shipped is not listed on the maintenance page and
 * cannot be flipped: it is already off, and offering to turn it off again is
 * noise. It also means a stale override written before a renumbering cannot
 * quietly switch off something that is not the feature it names.
 *
 * @param {string} key
 */
export function hasShipped(key) {
  const phase = featureMap()[key];
  if (phase === undefined) return false;
  return phaseStatus().get(phase) === 'shipped';
}

/**
 * The feature keys an admin may flip, with their phase. Shipped, not on the
 * denylist, sorted by phase then key so the page reads in build order.
 */
export function flippableFeatures() {
  return Object.entries(featureMap())
    .filter(([key]) => isFlippable(key))
    .filter(([key]) => hasShipped(key))
    .map(([key, phase]) => ({ key, phase }))
    .sort((first, second) => first.phase - second.phase || first.key.localeCompare(second.key));
}

/**
 * The denylisted keys, with their reason and whether they have shipped. Shown
 * greyed rather than hidden.
 */
export function deniedFeatures() {
  return Object.entries(DENYLIST)
    .map(([key, reason]) => ({
      key,
      reason,
      phase: featureMap()[key] ?? null,
      shipped: hasShipped(key),
    }))
    .sort(
      (first, second) =>
        (first.phase ?? 99) - (second.phase ?? 99) || first.key.localeCompare(second.key)
    );
}

/* -------------------------------------------------------------------------
 * Reading the overrides
 * ---------------------------------------------------------------------- */

/**
 * The current overrides, as a key to record map of what is off right now.
 *
 * Only features that are currently off are stored. Turning one back on removes
 * its entry, and the history of both is in the audit log, per 8.12: "Turning a
 * feature back on is as much an event as turning it off, and an outage nobody
 * recorded the end of is one nobody can measure."
 *
 * A record is { off: true, note, at, by }. `by` is the staff username, since
 * the page shows who set it and a uuid is not that.
 *
 * **A held key reads the other way round.** Its stored record, when there is
 * one, is { on: true, at, by }, and its absence means off with the standing
 * note from HELD. The map this answers with is the same shape either way: a
 * held key that nobody has switched on appears here as off, so every reader
 * of this map, the guard, the public payload, the bot, treats it exactly as a
 * feature an admin switched off. Which, to a reader, it is.
 *
 * @returns {Promise<Record<string, { off: boolean, note: string|null, at: string|null, by: string|null }>>}
 */
export async function featureOverrides() {
  const value = await getSetting(OVERRIDES_KEY, {}, { maxAgeMs: FRESH_MILLISECONDS });
  let stored;

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    stored = value;
  } else {
    stored = {};
  }

  const overrides = {};

  for (const [key, record] of Object.entries(stored)) {
    if (!record || typeof record !== 'object') continue;
    if (record.off !== true) continue;
    // A stale override naming something that is no longer flippable is ignored
    // rather than honoured. The denylist is the stronger statement of the two,
    // and an override that could switch sign in off because it was written
    // before the key was denylisted is exactly what the denylist is for.
    if (!isFlippable(key)) continue;
    // A held key's off record is written by setFeatureOverride below, when an
    // admin switches it back off after having switched it on, and carries
    // their note. It is honoured like any other off record.
    overrides[key] = readRecord(record);
  }

  for (const [key, reason] of Object.entries(HELD)) {
    if (key in overrides) continue;
    const record = stored[key];
    if (record && typeof record === 'object' && record.on === true) continue;
    // `held` marks the standing state and nothing else: off because nobody has
    // switched it on, which the banners and /status must not report as
    // something broken. An admin's own off record above reads as an ordinary
    // outage, note and all, because that is what they said it was.
    overrides[key] = { off: true, note: reason, at: null, by: null, held: true };
  }

  return overrides;
}

/** One stored off record, with the three fields the page shows. */
function readRecord(record) {
  let note;

  if (typeof record.note === 'string' && record.note.trim() !== '') {
    note = record.note;
  } else {
    note = null;
  }

  let switchedAt;

  if (typeof record.at === 'string') {
    switchedAt = record.at;
  } else {
    switchedAt = null;
  }

  let switchedBy;

  if (typeof record.by === 'string') {
    switchedBy = record.by;
  } else {
    switchedBy = null;
  }

  return {
    off: true,
    note: note,
    at: switchedAt,
    by: switchedBy,
    held: false,
  };
}

/**
 * Whether one feature is currently switched off.
 * @param {string} key
 */
export async function isFeatureOff(key) {
  if (!isFlippable(key)) return false;
  const overrides = await featureOverrides();
  return overrides[key]?.off === true;
}

/**
 * The public shape, for api/public/feature-status.
 *
 * Carries only which shipped features are off and the public note on each. The
 * phase list stays in build-status.json and is not duplicated here, per section
 * 9, so a client reads two small things rather than one big one and a failure
 * to read this leaves the site working with everything on.
 */
export async function publicFeatureStatus() {
  const overrides = await featureOverrides();

  const off = {};
  for (const [key, record] of Object.entries(overrides)) {
    off[key] = { note: record.note, since: record.at };
    // Off until switched on, and off because nobody has. Everything that gates
    // on "off" treats it as off; the three places that list what is *broken*,
    // the account banner, the dashboard banner and /status, leave it out.
    if (record.held) off[key].held = true;
  }

  return { off };
}

/* -------------------------------------------------------------------------
 * The guard
 * ---------------------------------------------------------------------- */

/**
 * The sentence, in English, from 0c.
 *
 * The API is one deployment and carries no dictionary, so this is English and
 * the client prefers its own translated string, exactly as api.js already does
 * for every other error. The note is appended rather than translated, because
 * an admin wrote it in the middle of an outage and it is shown as typed.
 */
export function maintenanceMessage(note) {
  const base = 'Temporarily unavailable while we fix something.';

  if (note) {
    return `${base} ${note}`;
  } else {
    return base;
  }
}

/**
 * Guard a route behind a flippable feature. Returns true when the request
 * should stop here.
 *
 * Called by each guarded route rather than applied by a wrapper, so what is
 * flippable is a list in one file and a route's guard is visible in the route.
 *
 *   if (await unavailable(res, 'saved_jobs')) return;
 *
 * The error code is the existing NOT_YET_AVAILABLE, which is already 503 and is
 * already the code every client branches on for "this is not something you can
 * do right now". The details say which of the two it is, since the one thing
 * somebody turned away wants to know is whether it is broken or unbuilt.
 *
 * A failure to read the overrides leaves the feature on. That is the direction
 * to fail in: a settings blip must not take the site down, and an outage that
 * lasts a minute longer than intended is a smaller problem than one caused by
 * the switch itself.
 *
 * @param {import('http').ServerResponse} res
 * @param {string} key
 * @returns {Promise<boolean>}
 */
export async function unavailable(response, key) {
  const overrides = await featureOverrides();
  const record = overrides[key];
  if (!record?.off) return false;

  fail(response, ERROR_CODES.NOT_YET_AVAILABLE, maintenanceMessage(record.note), {
    details: { reason: 'maintenance', feature: key, note: record.note },
  });
  return true;
}

/* -------------------------------------------------------------------------
 * Flipping one
 * ---------------------------------------------------------------------- */

/** The longest a public note may be. Long enough for two sentences. */
export const NOTE_MAXIMUM = 300;

/**
 * Turn a feature off or back on.
 *
 * Writes the whole map rather than one key, because gftvjobs_settings holds one
 * jsonb value per key and there is no partial update of it. The read and the
 * write are not atomic, so two admins flipping different features in the same
 * second could have one overwrite the other. That is accepted: this is a page
 * two people use during an outage, the audit log records both, and the
 * alternative is a table and a migration for a map with a handful of entries.
 *
 * @param {string} key
 * @param {boolean} off
 * @param {{ note?: string|null, staffUser: { id: string, username: string } }} context
 * @returns {Promise<Record<string, object>>} the overrides as they now stand
 */
export async function setFeatureOverride(key, off, context) {
  const value = await getSetting(OVERRIDES_KEY, {}, { maxAgeMs: 0 });
  let current;

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    current = { ...value };
  } else {
    current = {};
  }

  const stamp = { at: new Date().toISOString(), by: context.staffUser?.username ?? null };

  if (off) {
    current[key] = { off: true, note: context.note ?? null, ...stamp };
  } else if (isHeld(key)) {
    // A held key is switched on by a record, not by the absence of one, and
    // the record says who did it and when. Switching it off again writes an
    // ordinary off record above, with the admin's note in place of the
    // standing one.
    current[key] = { on: true, ...stamp };
  } else {
    delete current[key];
  }

  await putSetting(OVERRIDES_KEY, current, {
    description:
      'Maintenance overrides from 8.12. Only features currently switched off appear here. Survives a deploy, because it is a row rather than a file.',
    staffId: context.staffUser?.id ?? null,
  });

  return current;
}
