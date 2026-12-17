-- 045_applicant_resumes.sql
--
-- Creates: gftvjobs_resumes, and the private Storage bucket gftvjobs-resumes.
-- Changes: gftvjobs_applications gains resume_id.
-- Spec:    section 10 item 1, which this changes the same way AVATARS.md
--          recorded the avatar exception; section 7a, whose handoff is where a
--          resume is chosen.
-- Run after: 044, the previous numbered file. It depends on 002, which created
--            gftvjobs_users and gftvjobs_touch_updated_at(), and on 006, which
--            created gftvjobs_applications.
--
-- ---------------------------------------------------------------------------
-- What this is, and what it deliberately is not
-- ---------------------------------------------------------------------------
--
-- An applicant can keep up to five resumes on their account (PDF, DOCX, or
-- legacy DOC, at most 4 MB each) and pick one each time they are handed over to
-- a posting's application form. **Staff see them in the admin pages and nowhere
-- else.** Nothing here is prefilled into a Google Form and no link to one is
-- put in a form: applications are still made in Google Forms exactly as before,
-- and this table is a convenience for the applicant and for the people
-- reviewing, not a second application channel.
--
-- That is a change to section 10 item 1, "the portal stores no files", and it
-- is recorded the same way the avatar exception was. The rule it protected was
-- that the portal does not become the system of record for an application.
-- That still holds: the application, its answers, and its attachments are in
-- the form's responses, and a resume here is a saved file the applicant chose
-- to keep.
--
-- ---------------------------------------------------------------------------
-- The bucket, and why it is private where the avatar bucket is public
-- ---------------------------------------------------------------------------
--
-- AVATARS.md made its bucket public because an avatar is not a secret and a
-- signed URL per view would break caching for nothing. **A resume is the
-- opposite case**: a name, an address, a phone number, a work history, and the
-- file is exactly what somebody would want to scrape. Public = false, so there
-- is no URL that works without the service key, and every read goes through a
-- function that checks who is asking and streams the bytes itself. No signed
-- URL is ever issued, because one would be a link that outlives the check that
-- made it.
--
-- No policies on storage.objects, for the reason AVATARS.md gives and
-- unchanged: the service role bypasses RLS, and nothing holding an anon key
-- should be able to touch Storage at all. If you find yourself writing a
-- storage policy, stop.
--
-- file_size_limit and allowed_mime_types are the storage layer's own ceiling,
-- a second line of defence behind the endpoint, which decides the type from the
-- file's magic bytes and not from anything the client said. 4194304 is 4 MB,
-- chosen because a Vercel function takes at most 4.5 MB of request body and the
-- bytes always pass through one.
--
-- ---------------------------------------------------------------------------
-- The table
-- ---------------------------------------------------------------------------
--
-- storage_path is the object's path inside the bucket, {user_id}/{token}.{ext},
-- and is unique because it names exactly one object. The folder is the user id
-- so that deleting an account can list one folder and remove all of it, which
-- is the same reason avatars are laid out that way.
--
-- file_name is the name the file had on the applicant's computer. It is for
-- display and for the download's suggested name only, and it is never used to
-- build a path: the path is a random token, so a name like ../../x cannot do
-- anything. label is the applicant's own name for it ("Design CV", "Short
-- version") and can be changed without touching the file.
--
-- content_type, size_bytes: stored so a list can show them without asking
-- Storage, and the checks repeat the endpoint's rules so a bug in the endpoint
-- cannot store something the rules forbid.
--
-- **is_default: at most one per applicant, enforced by a partial unique
-- index** rather than by the code alone, so two uploads racing each other
-- cannot both become the default. The first upload becomes the default, and
-- deleting the default promotes the newest of the rest; both of those are the
-- API's job, because "which one" is a decision and not a constraint.
--
-- **The limit of five is not enforced here.** A check constraint cannot count
-- rows, and a trigger to do so would be a second copy of a number that lives in
-- main-site/api/_lib/resumes.js. The endpoint checks it, and the worst a race
-- can do is leave somebody with six files they can delete one of.
--
-- ---------------------------------------------------------------------------
-- gftvjobs_applications.resume_id
-- ---------------------------------------------------------------------------
--
-- The resume the applicant chose the last time they were handed over to that
-- posting's form. It is a record of what was offered at the click and not of
-- what was submitted: the form is Google's and the portal cannot see what was
-- attached there, which is the same distinction 7a makes about the click itself
-- ("never infer an application from the click").
--
-- on delete set null, so deleting a resume does not delete the application
-- tracking row it was chosen for. Null means they sent none or they deleted it
-- since, and nothing records which. That is fine: the admin pages say "no
-- resume" for both, and a deleted resume is the applicant withdrawing their
-- consent to its being kept.
--
-- The application row cascades from the applicant, and so does this table, so
-- deleting an account needs no ordering between the two. Storage is the part no
-- cascade reaches, and removeAllResumeObjects in api/_lib/resumes.js is what
-- covers it.

begin;

create table if not exists gftvjobs_resumes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references gftvjobs_users (id) on delete cascade,
  label        text not null,
  file_name    text not null,
  content_type text not null,
  size_bytes   integer not null,
  storage_path text not null,
  is_default   boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint gftvjobs_resumes_label_check
    check (char_length(label) between 1 and 80),

  constraint gftvjobs_resumes_file_name_check
    check (char_length(file_name) between 1 and 200),

  constraint gftvjobs_resumes_content_type_check
    check (content_type in (
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    )),

  constraint gftvjobs_resumes_size_check
    check (size_bytes between 1 and 4194304),

  constraint gftvjobs_resumes_storage_path_key
    unique (storage_path)
);

-- The list on the settings page and the picker on a posting, newest last or
-- first as the API chooses.
create index if not exists gftvjobs_resumes_user_id_idx
  on gftvjobs_resumes (user_id, created_at);

-- One default per applicant. Partial, so any number of non-default rows are
-- unconstrained.
create unique index if not exists gftvjobs_resumes_one_default_idx
  on gftvjobs_resumes (user_id)
  where is_default;

drop trigger if exists gftvjobs_resumes_touch on gftvjobs_resumes;
create trigger gftvjobs_resumes_touch
  before update on gftvjobs_resumes
  for each row execute function gftvjobs_touch_updated_at();

alter table gftvjobs_resumes enable row level security;

comment on table gftvjobs_resumes is
  'Resume files an applicant keeps on their account, at most five, chosen per application. The bytes are in the private gftvjobs-resumes bucket at storage_path. Staff read them only through the admin pages. See migration 045.';
comment on column gftvjobs_resumes.file_name is
  'The original file name, for display and the download name only. Never used to build a path.';
comment on column gftvjobs_resumes.storage_path is
  'Path inside the gftvjobs-resumes bucket: {user_id}/{random token}.{pdf|docx|doc}.';
comment on column gftvjobs_resumes.is_default is
  'At most one true per user_id, by gftvjobs_resumes_one_default_idx. Preselected in the apply picker.';

alter table gftvjobs_applications
  add column if not exists resume_id uuid references gftvjobs_resumes (id) on delete set null;

comment on column gftvjobs_applications.resume_id is
  'The resume the applicant chose when last handed over to this posting''s form. A record of what was offered at the click, not of what was submitted. Null: none sent, or deleted since.';

-- Deleting a resume sets this null on every row that named it, so the lookup
-- needs an index or that delete scans the whole table.
create index if not exists gftvjobs_applications_resume_id_idx
  on gftvjobs_applications (resume_id)
  where resume_id is not null;

-- The bucket. Private, 4 MB, three types, and no policies on storage.objects.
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

insert into gftvjobs_migrations (filename)
values ('045_applicant_resumes.sql')
on conflict (filename) do update set applied_at = now();

commit;

-- ---------------------------------------------------------------------------
-- Rollback
-- ---------------------------------------------------------------------------
--
-- Loses every saved resume row and the column on applications, and the code
-- that reads them has to go in the same breath or the account settings page and
-- the apply handoff answer 500. The bucket's objects are not removed by this:
-- Supabase refuses to delete a bucket that still has objects, and emptying it
-- is a deliberate act in the dashboard, not a rollback side effect.
--
-- begin;
-- drop index if exists gftvjobs_applications_resume_id_idx;
-- alter table gftvjobs_applications drop column if exists resume_id;
-- drop table if exists gftvjobs_resumes;
-- delete from gftvjobs_migrations where filename = '045_applicant_resumes.sql';
-- commit;
--
-- Then, once the bucket is empty in the dashboard:
--
-- delete from storage.buckets where id = 'gftvjobs-resumes';
