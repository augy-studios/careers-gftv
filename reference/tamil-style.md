# தமிழ் on Careers@GFTV

How the portal's Tamil is written, so the next person to touch `ta.json`, the
bot's `ta` table or a posting's Tamil translation writes it the same way. The
companion to `docs-site/content/translations/singapore-mandarin.md`, kept here
and not on the docs site, because the docs site stays in English and 华文.

Written 1 December 2026, when the dictionary was first filled in. The words
were drafted in a Claude Code session and went live without a native review,
by the user's decision. **A native reader's corrections are welcome and win
over this page.** Change the page when you change the words.

## The variety

Formal written Tamil, as Singapore's Tamil press and public bodies write it.
Pure Tamil terms where a settled one exists, and not English words written in
Tamil script. The document is tagged `ta`, and dates and numbers go through
`Intl` as `ta-SG`.

## The words that matter

| Use | Not | Meaning |
|---|---|---|
| குழு உறுப்பினர் | தன்னார்வலர், ஊழியர், பணியாளர் | volunteer and staff, any team role |
| (மொழிபெயர்ப்புத்) தன்னார்வலர் | குழு உறுப்பினர் | a translation helper, and only that |
| பொறுப்பு | வேலை, பணி | a role on the board |
| அறிவிப்பு, பொறுப்பு அறிவிப்பு | விளம்பரம் | a posting |
| விண்ணப்பதாரர், விண்ணப்பி, விண்ணப்பம் | | applicant, apply, application |
| ஊதியமில்லாத, தன்னார்வ | இலவச | unpaid, voluntary |
| குழு | துறை | a team (the database calls it a department) |
| முகப்புப் பலகை | டாஷ்போர்டு | the dashboard |
| நிர்வாகி | அட்மின் | an admin |
| அறிவிப்பாளர் | | the job poster role |
| உள்நுழை, வெளியேறு | லாகின் | sign in, sign out |
| கடவுச்சொல் | பாஸ்வேர்டு | password |
| கடவுச்சாவி | பாஸ்கீ | passkey |
| மீட்புக் குறியீடு | | recovery code |
| இரு காரணி காப்புக் குறியீடு | | two factor backup code |
| அங்கீகரிப்புச் செயலி | | authenticator app |
| நம்பகமான சாதனம் | | trusted device |
| மின்னஞ்சல் | ஈமெயில் | email |
| அம்சம் | | a feature |
| கட்டம் | ஃபேஸ் | a phase |
| பராமரிப்பு | | maintenance |
| இயக்கு, அணை | ஆன், ஆஃப் | switch on, switch off |
| பணி | டாஸ்க் | a task in the account area |

**குழு உறுப்பினர் is the one to get right**, for the reason 队员 is in 华文.
Nearly every posting is a voluntary role. Joining a team is what is on offer.
A translation helper is a different thing, granted one language at a time and
unable to publish, so only a helper is தன்னார்வலர்.

**பொறுப்பு and not வேலை.** வேலை and பணி read as a job, often a paid one.
Nothing on the board is that. பணி is kept for a task somebody is asked to do.

## Names

Careers@GFTV and Global Furry Television stay in English. GFTV has no Tamil
name, and coining one is the organisation's call. The language names itself as
**தமிழ்** in the switcher, in every language.

Other languages, when named in a sentence: ஆங்கிலம், சீனம், மலாய். When a
Latin name takes a case ending, a hyphen joins them: `Careers@GFTV-இல்`,
`Telegram-ஐ`, `{title}-க்கு`.

## Address

நீங்கள், always, with the matching polite verb endings (-ுங்கள்). Buttons and
short labels use the bare command form (சேமி, அழி, திற), the way Tamil
interfaces are usually written.

## Mechanics

- Every `{placeholder}` stays exactly as the English has it. Word order often
  moves it, and that is fine: `{total}-இல் {count}` for "{count} of {total}".
- Tamil joins words that English keeps apart, so it counts fewer words for the
  same sentence. `check-copy.js` keeps the 25 word cap anyway, as a ceiling on
  run-on strings. Two bot strings went over it once, from a line break the
  check could not see, and were split.
- No em dashes, the same as the English.
- Product words with no settled Tamil form stay in Latin script: Telegram,
  Google Forms, Discord, WCAG AA, HTTPS.
