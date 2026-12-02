# Bahasa Melayu on Careers@GFTV

How the portal's Malay is written, so the next person to touch `ms.json`, the
bot's `ms` table or a posting's Malay translation writes it the same way. The
companion to `docs-site/content/translations/singapore-mandarin.md`, kept here
and not on the docs site, because the docs site stays in English and 华文.

Written 1 December 2026, when the dictionary was first filled in. The words
were drafted in a Claude Code session and went live without a native review,
by the user's decision. **A native reader's corrections are welcome and win
over this page.** Change the page when you change the words.

## The variety

Singapore standard Malay, in Rumi (Latin script). Not Jawi, and not a
Malaysian or Indonesian register. The document is tagged `ms`, and dates and
numbers go through `Intl` as `ms-SG`.

The register is polite and plain, the way a public service in Singapore
writes to a member of the public. Formal enough to be trusted, never stiff.

## The words that matter

| Use | Not | Meaning |
|---|---|---|
| ahli pasukan | sukarelawan, kakitangan, pekerja | volunteer and staff, any team role |
| sukarelawan (terjemahan) | ahli pasukan | a translation helper, and only that |
| peranan | jawatan, kerja | a role on the board |
| iklan, iklan peranan | jawatan kosong | a posting |
| pemohon, memohon, permohonan | calon | applicant, apply, application |
| tidak berbayar, sukarela | percuma | unpaid, voluntary |
| pasukan | jabatan | a team (the database calls it a department) |
| papan pemuka | dasbor | the dashboard |
| pentadbir | admin | an admin |
| pengiklan peranan | | the job poster role |
| log masuk, log keluar | daftar masuk | sign in, sign out |
| kata laluan | kata kunci | password |
| kunci laluan | passkey | passkey |
| kod pemulihan | | recovery code |
| kod sandaran dua faktor | | two factor backup code |
| aplikasi pengesah | | authenticator app |
| peranti dipercayai | | trusted device |
| e-mel | emel, email | email |
| ciri | fitur | a feature |
| fasa | peringkat | a phase |
| penyelenggaraan | | maintenance |
| dihidupkan, dimatikan | diaktifkan | switched on, switched off |

**Ahli pasukan is the one to get right**, for the reason 队员 is in 华文.
Nearly every posting is a voluntary role. Joining a team is what is on offer,
and `ahli pasukan` says that without leaning on `sukarelawan`. A translation
helper is a different thing, granted one language at a time and unable to
publish, so only a helper is `sukarelawan`.

**Peranan and not jawatan.** `Jawatan` reads as a salaried post. Nothing on the
board is one, and the portal is careful never to suggest otherwise.

## Names

Careers@GFTV and Global Furry Television stay in English. GFTV has no Malay
name, and coining one is the organisation's call. The language names itself as
**Bahasa Melayu** in the switcher, in every language.

Other languages, when named in a sentence: bahasa Inggeris, bahasa Cina,
bahasa Tamil. In a list of switches the capital comes first: Bahasa Melayu.

## Address

`anda`, always, and never `awak` or `kamu`. One reader, addressed directly.

## Mechanics

- Every `{placeholder}` stays exactly as the English has it. `check-i18n.js`
  holds the keys, and `tests/phase15-test.mjs` holds the placeholders.
- No sentence over 25 words. `check-copy.js` reads `ms.json` under the cap,
  and Malay runs a little longer than English, so split rather than squeeze.
- No em dashes, the same as the English.
- Product words with no settled Malay form stay as they are: Telegram, Google
  Forms, Discord, WCAG AA, HTTPS.
