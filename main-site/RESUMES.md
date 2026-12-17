# Resumes

How an applicant's saved resumes get from their phone into Supabase Storage,
how staff read them, and how to set up the bucket they land in.

**This changes a settled decision, for the second time.** Section 10 item 1 of
the specification reads: "Applications and resumes: handled entirely in Google
Forms. The portal stores no files and builds no application form. No Supabase
Storage, no uploads." The avatar was the first exception, recorded in
[AVATARS.md](AVATARS.md). **On 17 December 2026 an applicant's saved resumes
became the second.** Everything below assumes that change is deliberate.

What did not change, and is what the original sentence was protecting:

- **The application itself is still a Google Form.** The portal builds no
  application form and stores no answers to one. Nothing in this document puts
  a resume into a form, prefills one, or links one.
- **A resume is a file the applicant keeps ready, not a submission.** It
  reaches staff only through the admin pages. A role whose form asks for a file
  still gets it through that form.
- **No other file type, anywhere.** Not on a question, not on the free text
  box, not a portfolio. Three kinds of document are accepted and each is
  checked, as section 3 below says.

The decisions the project owner made, so nobody has to reconstruct them:

| Question | Answer |
|---|---|
| How does a saved resume reach reviewers? | **Admin pages only.** No Google Form prefill and no link in the form. |
| How many per account? | **Several, picked per job.** Five at most. |
| Which file types? | **PDF, DOCX and legacy DOC.** |

---

## The constraint that shapes all of this

Section 2: *"The browser never talks to Supabase directly and never receives an
anon key, so there is no Supabase client bundled into the frontend at all."*

That rules out the usual pattern of uploading straight to Storage with policies
on `storage.objects`. It also rules out handing a browser a signed URL to read
a file back. So the bytes go through us, in both directions:

```
upload
browser                     Vercel function                Supabase Storage
   |                              |                               |
   |--- POST the raw file ------->|                               |
   |    X-Resume-Filename         | check size, then magic bytes  |
   |    X-Resume-Label            |------ upload, service key --->|
   |                              | insert the gftvjobs_resumes row
   |<---- { resume, resumes } ----|                               |

download, by the applicant or by staff
browser                     Vercel function                Supabase Storage
   |--- GET ?id=... ------------->| check who is asking           |
   |                              |------ download, service key ->|
   |<---- the file, streamed -----|                               |
```

Two consequences worth knowing before you change any of it:

- **A Vercel serverless function accepts a request body of at most 4.5 MB.**
  That is why the cap is 4 MB (4,194,304 bytes). Unlike the avatar, a document
  cannot be compressed in the browser first, so the cap is the only thing
  keeping the upload inside the limit. Do not raise it past what one request
  can carry.
- **`readJson` in `api/_lib/respond.js` caps bodies at 64 KB.** Right for JSON,
  far too small for a document. Do not raise it globally. The upload route
  reads the raw body with its own 4 MB cap, the way `api/account/avatar.js`
  does.

---

## 1. Create the bucket

### In the dashboard

Supabase, Storage, **New bucket**.

| Field | Value | Why |
|---|---|---|
| Name | `gftvjobs-resumes` | Matches the `gftvjobs_` prefix every other object in this project uses. |
| Public bucket | **off** | A resume holds a name, a phone number, an address and a work history. Nobody should be able to read one by knowing or guessing a URL. See section 2. |
| File size limit | `4194304` (4 MB) | A ceiling the storage layer enforces even if the endpoint has a bug. |
| Allowed MIME types | `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/msword` | Nothing else can be stored here even by mistake. |

### Or in the SQL editor

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gftvjobs-resumes',
  'gftvjobs-resumes',
  false,
  4194304,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword'
  ]
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
```

**Migration `045_applicant_resumes.sql` also creates the bucket**, with the
same values and the same `on conflict` clause, so running it is enough. Unlike
the avatars bucket, which no migration touches, a fresh environment does not
need this step by hand. The SQL is kept here so the dashboard route and the
migration can be compared, and so a bucket that was made by hand and drifted
can be put right by pasting it.

### Policies: add none

`storage.objects` has row level security on by default, and this project adds
no policies to it, exactly as every `gftvjobs_` table has RLS on with no
policies. The service role bypasses RLS, so the function can write and read.
Nothing holding an anon key can do either, because nothing holds one.

**Private bucket** also means there is no open read path at all, which is the
difference from the avatars bucket and the whole point of this one.

If you find yourself writing a storage policy, stop: it means something is
trying to reach Storage without going through the API, and that is the thing
section 2 forbids.

### Confirm it

```sql
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'gftvjobs-resumes';

-- Should be zero. A policy here would mean something other than the service
-- role is expected to read or write, which is not the design.
select count(*) from pg_policies
where schemaname = 'storage' and tablename = 'objects';
```

`public` must read `false`. If it reads `true`, every resume ever uploaded is
readable by anybody who learns its path. Fix it before anything else.

---

## 2. Why private, and why streamed

The avatars bucket is public because an avatar is not a secret and a signed URL
per view would break caching and the offline story. **A resume is the opposite
case on both counts.**

- **It is personal data.** It is read rarely, by a small number of people, and
  never needs to be cached.
- **Every read has to be checked and recorded.** An applicant may read their
  own. Staff may read one only through the admin pages, and each view writes an
  audit row. A public URL cannot do either.

A signed URL would be private, but it fails for three reasons here:

- **It is a bearer link.** Anybody who has it can read the file until it
  expires, and it can be pasted into a chat. Our function checks the session on
  every request instead.
- **It sends the browser to Supabase.** Section 2 says the browser never talks
  to Supabase.
- **It cannot carry our headers.** The function sets the response headers
  itself, listed below.

So the function downloads the object with the service key and **streams it
back**:

| Header | Why |
|---|---|
| `Content-Type` | The type stored when it was uploaded, which came from the magic bytes. |
| `Content-Disposition: attachment; filename*=UTF-8''...` | The file downloads instead of opening in the browser. The name is the applicant's original, percent encoded. |
| `Cache-Control: private, no-store` | No browser or proxy keeps a copy. |
| `X-Content-Type-Options: nosniff` | The browser does not guess a different type. |
| `Content-Security-Policy: sandbox` | If a file did open inline, it would run with no permissions. |

The shared helpers are in `api/_lib/resumes.js`: `fetchResume`,
`downloadResumeObject` and `sendResumeFile`. The applicant route and the admin
route both use them, so the headers cannot differ between the two.

---

## 3. What is accepted, and how it is decided

**The type is decided by the first bytes of the file. Never by the
`Content-Type` header, and never by the extension.** Both are whatever the
client felt like sending.

| Type | The check | Stored content type |
|---|---|---|
| PDF | Starts with `%PDF-` | `application/pdf` |
| DOCX | Starts with `PK\x03\x04` (a ZIP) **and** the buffer contains the text `word/document.xml` | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| DOC | Starts with the OLE compound file signature `D0 CF 11 E0 A1 B1 1A E1` | `application/msword` |

`sniffResumeType(buffer)` in `api/_lib/resumes.js` returns the content type and
the extension, or `null`. A `null` is a refusal with `details: { resume:
'invalid' }`.

Things worth knowing about those checks:

- **DOCX is the only one that needs two tests**, because every `.xlsx`,
  `.pptx`, `.jar` and plain ZIP starts with the same four bytes. The entry name
  `word/document.xml` is what separates a Word file from the rest. It is a
  search of the buffer and not an unzip, so no unzip library is added.
- **This does not prove a file is safe or well formed.** It proves the file
  claims to be one of three kinds of document. A file can pass and still be
  corrupt, or carry a macro, or a booby trapped PDF. That is why the file is
  never opened by the server, never converted, and always sent as an
  attachment with the headers above. A person downloads it and opens it in
  their own software, as they would an email attachment.
- **A legacy `.doc` can carry macros.** It is accepted because many people still
  hold their resume in that format. Staff should treat a downloaded resume as
  they would any attachment from a stranger.
- **SVG, HTML, and everything else are refused.** SVG and HTML can both carry
  script, and served from our own domain, script would run with the portal's
  cookies. A text file, an image, a ZIP and an executable are refused for the
  plain reason that nobody agreed to accept them. The allow list is three
  entries long on purpose.
- **The bucket's `allowed_mime_types` is a second line of defence.** It is not a
  reason to skip the check above, and the check is not a reason to skip it.
- **No document processing on the server.** No text extraction, no preview, no
  conversion. A parser in a request path is a large attack surface for a small
  convenience.

### The 4 MB cap

4,194,304 bytes, enforced three times: the browser checks first for a fast
message, the upload route stops reading at the cap and answers 413 with
`details: { resume: 'too_long' }`, and the bucket refuses anything larger. The
server is the authority. The browser check is a courtesy. The cap is 4 MB and
not 4.5 because the request also carries headers.

---

## 4. The endpoint

`main-site/api/account/resumes.js`. Same guards as `avatar.js`: the
`account_settings` maintenance switch, `requireApplicant`, and a rate limit
bucket named `resume` on writes only.

| Request | What it does |
|---|---|
| `GET /api/account/resumes` | The applicant's resumes, default first and then newest first, with `maximum_count` and `maximum_bytes`. |
| `GET /api/account/resumes?id=<uuid>&download=1` | The file itself, streamed. Own resumes only; anybody else's id is a 404. |
| `POST /api/account/resumes` | A raw body. The file name comes in `X-Resume-Filename` and the optional label in `X-Resume-Label`, both `encodeURIComponent`ed. With no label, the file name without its extension is used, trimmed to 80 characters. |
| `PATCH /api/account/resumes?id=<uuid>` | `{ label }` renames. `{ is_default: true }` makes it the default. |
| `DELETE /api/account/resumes?id=<uuid>` | Removes the row and then the object. |

Errors carry `details`: `resume: 'too_long'` (413), `resume: 'invalid'`,
`resume: 'too_many'` and `label: 'invalid'`.

The upload order is the avatars order: **validate, upload the object, insert
the row.** If the insert fails after the upload, `storeResume` removes the
object it just uploaded, and only a failed removal leaves an orphan that nobody
can reach. On delete it goes the other way round, **row first, then object**:
if removing the object fails, the
applicant sees the resume gone and there is one orphan, which is cheap. The
reverse would leave a row pointing at nothing.

The object path is `{user_id}/{random token}.{pdf|docx|doc}`. The random part
means two uploads never collide, and the applicant's original file name is kept
only in the row, for display. **It never reaches Storage**, so a name with
slashes, dots or Unicode cannot become a path.

Audit rows, per `api/_lib/audit.js`: `resume_added`, `resume_updated` and
`resume_removed`.

---

## 5. Five per account, and the default

- **At most five per account.** A sixth upload is refused with `details: {
  resume: 'too_many' }`, and the settings page disables the control with the
  reason beside it. The limit is enforced by the route, not only by the page.
- **Each has a label** the applicant can rename. It defaults to the file name.
  It is for the applicant and for staff reading a list. It is not a file name.
- **Exactly one is the default**, when there is at least one. The database
  enforces it with a partial unique index: one `is_default` per user.
- **The first upload becomes the default.**
- **Deleting the default promotes the most recently uploaded one that remains.**
  An applicant is never left with resumes and no default.
- **Making another one the default** clears the old flag and sets the new one in
  the same request.

The default is only a preselection. At Apply the applicant picks which resume
goes with that application, or none.

---

## 6. What an application remembers

`gftvjobs_applications.resume_id` is the resume the applicant chose the last
time they were handed over to that posting's form. It is a record of what they
chose, and nothing more.

- **It is not a submission.** The application is in Google Forms. This column
  says which saved resume staff can open beside it, if any.
- **A fresh handover overwrites it.** Applying to the same role again after the
  waiting period replaces the id, because the row is the latest handover and
  not a history.
- **It is `on delete set null`.** When an applicant deletes a resume, every
  application that pointed at it keeps existing and its `resume_id` becomes
  null. The admin pages then show "No resume". Nothing else about the
  application changes. The file is gone and so is the link.
- **Null also means they chose none**, or that the applicant used an old client
  that did not send the field and had no default.

`POST /api/applications/start` takes `{ job_id, resume_id? }`:

| Body | Result |
|---|---|
| `resume_id` absent | The applicant's default, if they have one. This keeps old clients and offline queued clicks working. |
| `resume_id: null` | No resume. |
| `resume_id: <uuid>` | Must belong to this applicant, else 400 with `details: { resume_id: 'invalid' }`. |

The chosen id is written on the same upsert that records the handover, in
`startApplication` in `api/_lib/apply.js`. The Google Form is opened exactly as
before and receives nothing about the resume.

---

## 7. How staff see a resume

**Only through the admin pages, and every view is recorded.**

- `GET /api/admin/resume?id=<resume uuid>` streams the file through the same
  helpers as the applicant route. It needs a staff session.
- **Admins and job posters reach different resumes.** An admin can open any
  saved resume, because the applicant detail (admin only) lists them all. A job
  poster sees applications but not the applicant detail, so a poster can open a
  resume only when some tracking row records it as sent. Anything else answers
  404, so a poster holding an id learns nothing about a file nobody was sent.
- **Each view writes an audit row**, `resume_viewed`, carrying the resume id and
  the applicant id. A resume is read, so it is logged, in the way a status
  change is.
- The applications list and the applicant detail show the resume sent with that
  application and a download button. The applicant detail also lists the
  applicant's current resumes.
- **There is no link outside the admin pages.** Not in the Google Form, not in a
  notification, not in a Telegram message. A staff member who needs to share a
  resume has to download it, which is the point.

---

## 8. Things that will otherwise be forgotten

- **Deleting an account must delete its objects.** The `on delete cascade` on
  `gftvjobs_resumes.user_id` removes the rows. Storage is not part of that
  cascade and would quietly keep the files forever. `removeAllResumeObjects(userId)`
  lists everything under `{user_id}/` and removes it, and **every place that
  deletes an applicant has to call it**: the applicant's own danger zone in
  `api/account/danger/delete.js`, and the admin's permanent delete.
- **A resume is not in the offline cache.** The service worker does not
  intercept a download, the response is `no-store`, and nothing here is kept in
  IndexedDB. The list itself is fetched when the page loads. Uploading,
  renaming, choosing a default and deleting all need a connection, and the
  settings controls are disabled offline the way the avatar's are.
- **A deactivated applicant's resumes are not public.** The bucket is private, so
  nothing changes about who can read them.
- **With no resumes saved, Apply is unchanged** except for an optional short
  hint. With one or more, a small choice appears first.
- **The picker's confirm click is the user gesture that opens the form tab.**
  The ordering rules from 7c still hold from that click, so the form must open
  in the same tick the choice is confirmed.

---

## Checklist

- [ ] Bucket `gftvjobs-resumes` exists, **private**, 4 MB limit, three MIME types only
- [ ] Zero policies on `storage.objects`
- [ ] Migration `045` applied, and the table and `resume_id` column exist
- [ ] The browser never sees a Supabase key and never gets a signed URL
- [ ] The endpoint checks magic bytes, not the Content-Type header or the extension
- [ ] SVG, HTML and anything outside the three types are refused
- [ ] The body is capped at 4 MB while it is being read, not after
- [ ] A sixth resume is refused
- [ ] The first upload is the default, and deleting the default promotes the newest
- [ ] Deleting a resume sets `resume_id` to null on its applications and keeps them
- [ ] Downloads send `attachment`, `no-store`, `nosniff` and `Content-Security-Policy: sandbox`
- [ ] Every staff view writes a `resume_viewed` audit row
- [ ] Account deletion, by the applicant and by an admin, removes everything under `{user_id}/`
