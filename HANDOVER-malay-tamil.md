# Handover: finishing Malay and Tamil support

Paste this file into the chat first. Then attach the files listed under each task, one task at a time.

The repository is `augy-studios/careers-gftv`, branch `ccr-1bde3bf0-bxu5ub`. The last commit is `1270324`.

## What is already done

- `main-site/assets/i18n/ms.json` and `ta.json` are fully translated, 1,934 strings each, in Singapore Malay and Singapore Tamil. They are no longer copies of `en.json`. `node check-i18n.js` passes, and every `{placeholder}` matches the English.
- `main-site/assets/build-status.json`: all 15 phases have `name_ms`, `description_ms`, `shipped_note_ms` and the three `_ta` fields.
- `featureHeld.locale_ms` and `featureHeld.locale_ta` now read "Translated, and waiting for a fluent reader to check it", in all four dictionaries.
- Both language switches, `locale_ms` and `locale_ta`, are still **off**. An admin turns them on at `/admin/maintenance` after a fluent reader has checked the translations. No code change does this.
- The docs site stays English and 华文 only. That was settled on purpose; do not add Malay or Tamil there.

## House rules for any copy you write

- No em dashes (—) in any string.
- English copy: plain words, and no sentence over 25 words (`check-copy.js` enforces this).
- Never translate these names: Careers@GFTV, Global Furry Television, GFTV, Telegram, gftv.asia.
- Do not translate the native language names: English, 华文, Bahasa Melayu, தமிழ்.
- Keep every `{placeholder}` exactly as it is. Keep the bot's HTML tags (`<b>`, `<i>`) exactly as they are.
- Tamil: add a hyphen before a suffix on a Latin word, such as `Telegram-இல்` or `{title}-க்கு`.

## Terms already used (keep them consistent)

| English | Malay | Tamil |
|---|---|---|
| role / posting / opening | jawatan / iklan jawatan / kekosongan | பொறுப்பு / பொறுப்பு அறிவிப்பு / வாய்ப்பு |
| apply / application / applicant | memohon / permohonan / pemohon | விண்ணப்பி / விண்ணப்பம் / விண்ணப்பதாரர் |
| account, sign in, sign out | akaun, log masuk, log keluar | கணக்கு, உள்நுழை, வெளியேறு |
| volunteer, unpaid | sukarelawan, tidak berbayar | தொண்டூழியர், ஊதியமில்லாத |
| phase, live, build status | fasa, tersedia, status pembinaan | கட்டம், நடப்பில், உருவாக்க நிலை |
| feature, switched off | ciri, dimatikan | அம்சம், நிறுத்தப்பட்டது |
| task, invite, helper | tugasan, jemputan, pembantu | பணி, அழைப்பு, உதவியாளர் |
| team (department), tag | pasukan, tag | குழு, குறிச்சொல் |
| settings, dashboard | tetapan, papan pemuka | அமைப்புகள், கட்டுப்பாட்டுப் பலகை |
| email, password, passkey | e-mel, kata laluan, kunci laluan | மின்னஞ்சல், கடவுச்சொல், கடவுவிசை |
| recovery code, backup code | kod pemulihan, kod sandaran | மீட்புக் குறியீடு, காப்புக் குறியீடு |
| authenticator app | aplikasi pengesah | அங்கீகரிப்புச் செயலி |
| translation, maintenance | terjemahan, penyelenggaraan | மொழிபெயர்ப்பு, பராமரிப்பு |
| staff, admin | kakitangan, pentadbir | பணியாளர், நிர்வாகி |
| you | anda | நீங்கள் (formal) |
| bot | bot | போட் |

---

## Task 1: the Telegram bot's strings (the biggest job)

**Attach:**
- `telegram-bot/strings.py`
- `telegram-bot/commands.py`
- `telegram-bot/setup.md`

**What to do:**
1. In `strings.py`, add an `"ms"` table and a `"ta"` table to `STRINGS`, after `"zh"`. Each needs exactly the same 134 keys as `"en"`; the file refuses to import if a key is missing or extra.
   - `join.sentence` is `" "` (one space) for both, the same as English.
   - Note: `button.docs*` strings contain emoji arrows. Keep the emoji.
2. Add `"language.name.ms": "Bahasa Melayu"` and `"language.name.ta": "தமிழ்"` to **all four** tables (en, zh, ms, ta), next to `language.name.en` and `language.name.zh`.
3. In `commands.py`, every one of the 11 `Command(...)` entries needs an `"ms"` and a `"ta"` line in its `summary` dict. The bot stops at import without them.
4. Run `cd telegram-bot && python3 commands.py`. It prints a BotFather block for each language. Paste the new `# ms` and `# ta` blocks into `setup.md`, after the 华文 block (around line 146), in the same format.
5. Run `python3 commands.py --check`. It must pass.

No change is needed in `bot.py` or `lang.py`. They already offer only the locales that are both published (switch on) and present in `STRINGS`.

## Task 2: the copy checker and the review page

**Attach:**
- `check-copy.js`
- `gen-review.js`

**What to do:**
1. In `check-copy.js`, `copiedDictionaryStrings()` (around line 159) still treats `ms.json` and `ta.json` as English copies, under the 25 word rule. Replace it with a source for the translated Malay and Tamil dictionaries that applies only the language-neutral rules: no em dash. No 25 word cap, because that is an English measurement. Update its label in the `SOURCES` list (around line 425) and the comment above the function.
2. In `gen-review.js`, remove the two `EXEMPT` entries for `main-site/assets/i18n/ms.json` and `ta.json` (around lines 199 to 202), and the comment above them. Run `node gen-review.js` to confirm it still passes. It only checks files carrying Chinese characters.
3. Run `node check-copy.js`. It must pass.

## Task 3: offline caching

**Attach:**
- `main-site/sw.js`
- `check-precache.js`

**What to do:**
1. In `sw.js`, add `'/assets/i18n/ms.json'` and `'/assets/i18n/ta.json'` to the precache list after `zh.json` (around line 209), and rewrite the comment above them. They are real dictionaries now.
2. Bump `VERSION` (line 74). It is `careers-gftv-phase15-v143` now, so make it `careers-gftv-phase15-v144`. The file asks for a bump on every change.
3. In `check-precache.js`, delete the two `EXPECTED_ABSENT` entries for `assets/i18n/ms.json` and `ta.json` (lines 83 and 84).
4. Run `node check-precache.js`. It must pass.

Optional judgement call: precaching dictionaries that are still switched off costs about 300KB per install. The alternative is to leave this task until the day the switches go on. Either is defensible; the original memo said to do it "the day a translation is in".

## Task 4 (optional): Tamil line height

**Attach:** `main-site/assets/css/theme.css`

Around line 158 there is a `:root[data-locale='zh'] body` rule giving Chinese more line height. Tamil script has tall stacked vowel signs and usually needs the same. Consider adding `:root[data-locale='ta'] body { line-height: 1.8; }` beside it, then look at a Tamil page before keeping it.

## Task 5: run every check, then commit

These need the whole repository, not attachments. Run them yourself in a terminal from the repo root:

```bash
node check-i18n.js
node check-copy.js
node check-precache.js
node gen-review.js
(cd telegram-bot && python3 -c "import strings, commands" && python3 commands.py --check)
node tests/phase15-test.mjs
```

Commit to `ccr-1bde3bf0-bxu5ub` and push.

## After the code is done (people, not code)

1. A fluent Malay reader and a fluent Tamil reader check `ms.json`, `ta.json`, the bot strings and the phase notes. All of them were machine written, so this check matters.
2. An admin turns `locale_ms` and `locale_ta` on at `/admin/maintenance`. That is the whole of publishing. The language control, postings, API and bot all follow within about a minute.
3. Job postings themselves are translated by helpers in the admin translation area. That was open to both languages all along.
