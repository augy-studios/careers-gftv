---
title: 9. After the build
access: developer
order: 9
summary: Changes to a finished site, dated, in the order they were made.
---

# 9. After the build

Changes to a finished site, dated, in the order they were made. None is a
phase and none is a part. Each says what it touched and which check holds it.

1. **13 September 2026, the day after. The docs deploy, the flag, the way
   back to the phase list, the word "Status", and the probe.** Five things,
   found one after another by looking at the live site the morning after the
   flip. The first two are in part 3's write-up and deviation 143, because
   they are corrections to part 3 and rode with it. The other three are
   below.

   **The phase list had no address.** `viewFor()` served the service page
   once every phase read `shipped`, and the only hatch, `?view=service`, went
   the other way. So `?view=build` is its mirror. The same staff session, the
   build page after the flip, `private, no-store` and `Vary: Cookie` like the
   preview, and nothing for anybody else. The navigation and footer items
   say "Status" in both languages now, with a heartbeat for the icon. The
   hammer said build, and the page is about whether the site works. Five
   guide passages that sent readers to "the build status page" for the phase
   list are in the past tense, in both languages. `--only=banner` fails on a
   guide that still uses the phrase.

   **The status page showed one green square in ninety days.** Every other
   day was blank, and the page was right. The probe had recorded one check,
   on 31 August when part 7 was tested, and nothing since. `probe.py` lived
   in `telegram-bot/` because the VPS is the only machine outside Vercel.
   That got it read as part of the bot, which was started, while the probe
   was not. **It moved to `status-probe/` at the repository root**, asked for
   the same day. Its own virtualenv, `.env` with the same three values, lock,
   log, `run.sh` and a README. And a `setup.md` with a tmux window and a
   systemd unit. A process whose job is to be there when nobody is looking
   should survive a reboot without anybody remembering. It imports nothing
   from the bot; `lock.py` and `log.py` are copies, and the headers of both
   say so. The one Supabase call it makes is its own forty line client, so
   the bot's `strings.py` does not come with it. `tests/phase12-test.mjs
   --only=status` reads the new path. **Until it is started on the VPS, the
   ninety day bars stay blank**, and that is the page telling the truth.
2. **17 December 2026. Saved resumes, and the second exception to "no uploads".**
   An applicant can now keep up to five resumes on their profile and pick one
   each time they apply. Section 10 item 1 said the portal stores no files, and
   `main-site/AVATARS.md` had already recorded one exception. This is the
   second, and it is recorded in `main-site/RESUMES.md`, in section 10 item 1
   of the specification, and in the two bucket guides.

   **What the project owner chose, when asked.** Reviewers see a resume on the
   admin pages only: no Google Form prefill and no link in the form. An account
   holds several resumes, picked per job. PDF, DOCX and DOC are accepted, at
   most 4 MB, because a Vercel function takes at most 4.5 MB of request body.

   **The application did not move.** It is still a Google Form, and the form
   receives nothing about the resume. The tracking row gained a `resume_id`,
   which says which saved resume the applicant chose at the handover. Deleting
   a resume sets it to null and leaves the application alone.

   **Why the bucket is private and the file is streamed.** A resume is personal
   data and every read has to be checked and logged. So
   `gftvjobs-resumes` is private with no storage policies, a function downloads
   the object with the service key, and nothing hands the browser a signed URL.
   The type is decided by the file's first bytes and never by its header or its
   extension. SVG, HTML and everything outside the three types are refused.

   **Two things that are easy to forget.** Deleting an account has to remove its
   objects as well as its rows, whoever deletes it. And every staff view of a
   resume writes an audit row.

   Migration `045` adds `gftvjobs_resumes`, the `resume_id` column and the
   bucket. Documented in the applicant, job poster and admin guides.
