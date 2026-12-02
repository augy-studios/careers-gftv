"""Everything the bot says, in every language the build ships in.

**These are the bot's own strings and not the site's.** `main-site/assets/i18n`
is loaded by a browser on every page and shipped to every reader; nothing there
is written for a chat window, and adding chat wording to it would send eleven
kilobytes of bot copy to somebody reading the FAQ. The two files that matter are
kept identical on purpose all the same: the sentence 0c fixes word for word is
reproduced here exactly as `feature.unavailable` and `feature.maintenance` have
it in `en.json` and `zh.json`, because a reader turned away by a button and then
by a command must be told the same thing twice, not two different things.

`check-i18n.js` covers the site and cannot see this file, so the same job is done
at import: the locales must carry exactly the same keys, and a mismatch stops the
bot rather than rendering a raw key at somebody. That is the cheap half of the
rule deviation 91 leans on, that the drift a person cannot see is the one worth
making structurally impossible.

Formatting is HTML, which is what the client is configured with. Avoid em
dashes, per section 15, and rephrase rather than leaving a sentence that only
worked with one. **Since phase 15 part 2 the structured replies are rich
messages**, and `reply.py` reads these same strings as HTML and writes both
halves of one: the bold becomes a heading or bold, the italic italic, the code
a code span, and the plain text goes in the message field with the tags taken
off. So a string is written once, here, in the one markup, and nothing about
rich messages is a reason to write a string twice.
"""

from __future__ import annotations

STRINGS: dict[str, dict[str, str]] = {
    "en": {
        "start.intro": (
            "<b>Careers@GFTV</b>\n\n"
            "This is the Telegram side of the Careers@GFTV job portal. With your "
            "portal account linked you can sign in with one tap, hear about "
            "invitations to a role, and be told when one of your applications "
            "moves.\n\n"
            "Everything sent here is in the portal too, so nothing ever arrives "
            "only in this chat."
        ),
        "start.commandsHeading": "<b>What you can ask for</b>",
        "start.unavailableHeading": "<b>Not built yet</b>",
        "start.payload": "That was an account linking link.",
        # What goes between two sentences on one line. English wants a space
        # after a full stop and 华文 wants nothing at all after 。, so joining
        # with a hardcoded space puts a gap in the middle of a Chinese sentence
        # that reads as a typo to everybody who can see it.
        "join.sentence": " ",
        "button.portal": "Open the portal",
        "button.donate": "Support GFTV",
        "button.settings": "Open account settings",
        "button.unlinkYes": "Yes, unlink",
        "button.unlinkNo": "Keep it linked",
        "link.instructions": (
            "To link this Telegram account, open account settings on the portal "
            "and press <b>Link Telegram</b>. You will get a code to scan, or a "
            "link to tap if you are already reading this on the same phone.\n\n"
            "It has to start there and not here, because that page already "
            "knows which account is signed in and this chat does not."
        ),
        # Section 15 step 5: used, expired and unknown are one answer, on
        # purpose. Which of the three it was is exactly what somebody holding a
        # link that is not theirs would like to be told.
        "link.refused": (
            "That code did not work. Open account settings on the portal and ask "
            "for a new one, and it will be ready to use straight away."
        ),
        "link.failed": (
            "Something went wrong while linking and nothing has been changed. "
            "Ask for a new code in account settings and try once more."
        ),
        "link.unavailable": (
            "We could not reach the portal just now. Nothing has changed. Please "
            "try that again in a moment."
        ),
        "link.done": "Done. This Telegram account is now linked to {who}.",
        "link.doneNoName": "Done. This Telegram account is now linked.",
        "link.alreadyThis": (
            "This Telegram account is already linked. Send /unlink first if you "
            "want to link it to a different portal account."
        ),
        "link.alreadyOther": (
            "This Telegram account is already linked to a portal account. Send "
            "/unlink first if you want to link it to a different one."
        ),
        "unlink.notLinked": "This Telegram account is not linked to anything.",
        "unlink.confirm": (
            "Unlink this Telegram account?\n\n"
            "Your portal account and everything in it stays exactly as it is. "
            "This only stops us sending you anything here, and invitations and "
            "updates keep arriving on your tasks page as they always do."
        ),
        "unlink.done": "Unlinked. You can link this account again whenever you like.",
        "unlink.failed": "We could not reach the portal just now. Nothing has changed.",
        "button.signIn": "Sign in",
        # Telegram copies the digits itself when this is tapped, so the label
        # says what happens rather than what to do next. Not "Copy and sign in":
        # the button copies, and where the code is typed is the sentence above.
        "button.copyCode": "Copy the code",
        # The code is on its own line and nothing follows it on that line, so
        # tapping to copy on a phone takes the code and not a sentence around it.
        "code.message": (
            "<b>{code}</b>\n\n"
            "Your sign in code. It works once and lasts five minutes.\n\n"
            "If you did not just try to sign in, somebody has your password. "
            "Do not enter this code, and change your password on the portal."
        ),
        "code.notLinked": (
            "This Telegram account is not linked to a portal account, so there "
            "is nothing to sign in to. Send /link to see how to link one."
        ),
        "code.notEnabled": (
            "This account does not ask for a code when it signs in, so there is "
            "nowhere to type one. You can turn that on in account settings, "
            "under Telegram."
        ),
        "code.tooMany": (
            "That is a lot of codes. Try again in about {minutes} minutes, or "
            "use one of your two factor backup codes to sign in."
        ),
        "code.failed": (
            "We could not reach the portal just now, so no code was issued. "
            "Please try that again in a moment."
        ),
        "test.message": (
            "This is the test message you asked for in account settings. "
            "Everything is working, and this is what a notification from the "
            "portal will look like."
        ),
        # The three notification kinds. The role and the department inside them
        # are the posting's own words in the language it is stored in, exactly as
        # the same task reads on the dashboard, and only the sentences around
        # them are translated.
        "notify.inviteHeading": "<b>You have been invited to apply</b>",
        "notify.inviteRole": "Role: <b>{role}</b>",
        "notify.inviteDepartment": "Department: {department}",
        "notify.inviteNote": "{note}",
        "notify.taskHeading": "<b>Something is waiting for you</b>",
        "notify.taskTitle": "{title}",
        "notify.decisionHeading": "<b>An update on your application</b>",
        "notify.decisionRole": "Role: <b>{role}</b>",
        # Phase 14's fourth kind. The form's webhook, or an admin linking a
        # submission by hand, recorded the application as submitted. It says what
        # was recorded and never what the form said: the answers stay with Google.
        "notify.confirmedHeading": "<b>Your application has been recorded</b>",
        "notify.confirmedRole": "Role: <b>{role}</b>",
        "notify.confirmedBody": (
            "The application form told us it was submitted, so it now shows as "
            "applied in your applications, with the date."
        ),
        "notify.confirmedOverrode.no": (
            "You had told us you did not apply. The form says otherwise, and the "
            "form is what we go by."
        ),
        "notify.confirmedOverrode.timeout": (
            "We had marked it as no reply. The form says it was submitted, and the "
            "form is what we go by."
        ),
        # Section 15: always include an unsubscribe hint in the footer of a
        # notification. It names the command rather than describing where a
        # setting lives, because the command is one tap from reading this.
        "notify.footer": "<i>Send /notify to choose what arrives here.</i>",
        "button.viewRole": "View the role",
        "button.decline": "Decline",
        "button.openTasks": "Open your tasks",
        "button.openApplications": "Open your applications",
        "decline.done": (
            "Declined, and the team has been told. The invitation stays on your "
            "tasks page as a record, and you can still apply to the role yourself "
            "if you change your mind."
        ),
        "decline.nothing": (
            "There is nothing to decline here any more. The invitation may have "
            "been withdrawn, or you may have answered it already."
        ),
        "notify.intro": (
            "<b>What arrives here</b>\n\n"
            "Tap one to switch it on or off. Everything keeps appearing on the "
            "portal either way, so nothing is lost by turning a kind off here.\n\n"
            "Sign in codes are not on this list. Those only ever arrive because "
            "somebody is signing in to your account, so they cannot be switched "
            "off."
        ),
        "notify.kind.invite": "Invitations to apply",
        "notify.kind.task_raised": "Things waiting for you",
        "notify.kind.application_status_changed": "Updates on your applications",
        "notify.kind.application_confirmed": "Applications recorded from the form",
        "notify.state.on": "{kind}: on",
        "notify.state.off": "{kind}: off",
        "notify.word.on": "on",
        "notify.word.off": "off",
        "notify.changed": "{kind} is now {state}.",
        "notify.notLinked": (
            "This Telegram account is not linked to a portal account, so nothing "
            "is being sent here. Send /link to see how to link one."
        ),
        "notify.gone": (
            "This Telegram account is no longer linked to that portal account, so "
            "there is nothing to change."
        ),
        "notify.failed": (
            "We could not reach the portal just now. Nothing has changed."
        ),
        # The four list commands. Three of them answer about one account and say
        # the same thing when there is no link, so they say it once: three
        # wordings for one rule is how the rule stops being one rule.
        "list.notLinked": (
            "This Telegram account is not linked to a portal account, so there "
            "is nothing to look up. Send /link to see how to link one."
        ),
        # Never "you have none". A read that could not be made is not an empty
        # list, and the difference matters most on the pages that are about
        # somebody's own account.
        "list.unavailable": (
            "We could not reach the portal just now, so there is nothing to "
            "show. Please try that again in a moment."
        ),
        "list.more": "There are {count} more on the portal.",
        "button.openBoard": "See every opening",
        # /docs, phase 14 part 10. It needs no linked account: the guides are
        # the public tier and the view it reads holds nothing else.
        "docs.intro": (
            "<b>The guides</b>\n\n"
            "These are the guides to the portal and to this bot, in the language "
            "you are reading. Pick a section to see what is in it."
        ),
        "docs.section": "<b>{title}</b>",
        "docs.pick": "Pick a page to read it here.",
        "docs.unavailable": (
            "We could not reach the guides just now, so there is nothing to "
            "show. Please try that again in a moment."
        ),
        "docs.empty": (
            "There is nothing to show here yet. The guides are published with "
            "the site, so this fills up as pages go live."
        ),
        "docs.gone": (
            "That page is not there any more. Send /docs to see what is."
        ),
        "docs.page": "{count} of {total}",
        # The English notice on a page nobody has translated yet. It is the same
        # promise the site makes in the same case: the words are English, and
        # that is said rather than left to be noticed.
        "docs.english": (
            "<i>This page has not been translated yet, so it is shown in "
            "English.</i>"
        ),
        # **A block silently dropped is a procedure with a step missing.** Each
        # of these replaces something a chat window cannot draw, and says what
        # is there rather than leaving a gap.
        "docs.hasTable": "<i>[There is a table here. It reads properly on the site.]</i>",
        "docs.hasTabs": "<i>[There are per device instructions here. They read properly on the site.]</i>",
        "docs.hasBlock": "<i>[There is a block here that this chat cannot show. It reads properly on the site.]</i>",
        "docs.hasImage": "<i>[There is a screenshot here. It is on the site.]</i>",
        "button.docsBack": "↩️ Back to the guides",
        "button.docsPrev": "◀️ Previous",
        "button.docsNext": "Next ▶️",
        "button.docsFirst": "⏮️ First",
        "button.docsLast": "Last ⏭️",
        # The middle button of the pager, which says where the reader is. It is
        # numbers and one emoji in both languages: a label that has to sit
        # between two arrows on a phone has no room for a sentence, and a page
        # count reads the same in either language.
        "button.docsPage": "📄 {count}/{total}",
        "button.docsOnSite": "Read this on the site",
        "button.docs": "Read the guides",
        "invites.heading": "<b>Your open invitations</b>",
        "invites.row": "<b>{role}</b>",
        "invites.none": (
            "You have no open invitations right now. Every role that is taking "
            "applications is on the board, and you can apply to any of them "
            "yourself."
        ),
        "invites.record": (
            "<i>Each one is on your tasks page too, with the note whoever sent "
            "it wrote.</i>"
        ),
        "tasks.none": (
            "Nothing is waiting for you. That is the state that page is meant "
            "to be in."
        ),
        "tasks.one": "One thing is waiting for you.",
        "tasks.many": "{count} things are waiting for you.",
        "applications.heading": "<b>Your applications</b>",
        "applications.row": "<b>{role}</b>\n{status}",
        "applications.none": (
            "You have not applied for anything yet. The board has every role "
            "that is open."
        ),
        # A status this file has no word for. It says where to look rather than
        # inventing a sentence about somebody's application, which is the one
        # thing a chat window has no business doing.
        "applications.statusUnknown": "Open the portal to see where this one stands.",
        # The same words /account/applications uses, from status.* in en.json.
        # A status called one thing on the page and another in the chat is two
        # answers to one question.
        "application.status.started": "Started",
        "application.status.submitted": "Applied",
        "application.status.under_review": "Being read",
        "application.status.shortlisted": "Shortlisted",
        "application.status.interview": "Interviewing",
        "application.status.offered": "Offered",
        "application.status.accepted": "Accepted",
        "application.status.rejected": "Not this time",
        "application.status.withdrawn": "Withdrawn",
        "jobs.heading": "<b>The newest openings</b>",
        "jobs.row": "<b>{role}</b>",
        "jobs.department": "Department: {department}",
        "jobs.none": (
            "There is nothing listed right now. New roles go up on the board as "
            "they open."
        ),
        # The same line the feed carries for anybody reprinting it. A list of
        # roles with no word about pay reads as a list of jobs.
        "jobs.notice": (
            "<i>Roles at GFTV are voluntary and unpaid unless the posting says "
            "otherwise.</i>"
        ),
        "callback.unknown": "That button is too old to act on. Send the command again.",
        "callback.notYours": "That button belongs to somebody else's conversation.",
        # Phase 14's /language. The names are each language's own name for
        # itself, the same in every table, because a person choosing a language
        # they can read should find it written in that language.
        "language.intro": (
            "<b>The language of this chat</b>\n\n"
            "Tap a language to use it here. This changes only what the bot "
            "says. Your language on the portal stays as it is."
        ),
        "language.followingAccount": (
            "Right now the chat follows the language on your portal account, "
            "or the language of your Telegram app if nothing is linked."
        ),
        "language.chosen": "Right now the chat is in {name}.",
        "language.follow": "Follow my portal account",
        "language.current": "✓ {name}",
        "language.changed": "This chat is now in {name}.",
        "language.cleared": "This chat now follows your portal account again.",
        "language.name.en": "English",
        "language.name.zh": "华文",
        "language.name.ms": "Bahasa Melayu",
        "language.name.ta": "தமிழ்",
        "feature.unavailable": (
            "Will be available in Phase {phase}. Sorry for the inconvenience caused."
        ),
        "feature.unavailableUnknown": (
            "This is not available yet. Sorry for the inconvenience caused."
        ),
        "feature.maintenance": "Temporarily unavailable while we fix something.",
        "unknown.command": (
            "That is not one of the commands here. Send /start for the list."
        ),
        "plain.message": "Send /start to see what you can ask for.",
        "generic.error": (
            "Something went wrong at our end. Please try that again in a moment."
        ),
        # Phase 15 part 2. Column headings for the tables a rich message draws:
        # the command list under /start, and the three lists. Short on purpose,
        # since a table column on a phone is narrow.
        "table.command": "Command",
        "table.describe": "What it does",
        "table.role": "Role",
        "table.status": "Status",
        "table.department": "Department",
    },
    "zh": {
        "start.intro": (
            "<b>国际兽视入队平台</b>\n\n"
            "这里是国际兽视入队平台求职网站的 Telegram 服务。关联您的求职账户后，"
            "您可以一键登录、收到职位邀请，并在您的申请有进展时收到通知。\n\n"
            "这里发送的所有内容，在网站上同样可以查看，不会只出现在这个聊天里。"
        ),
        "start.commandsHeading": "<b>您可以使用的功能</b>",
        "start.unavailableHeading": "<b>尚未推出</b>",
        "start.payload": "这是一个账户关联链接。",
        "join.sentence": "",
        "button.portal": "打开求职网站",
        "button.donate": "支持国际兽视",
        "button.settings": "打开账户设置",
        "button.unlinkYes": "是的，解除关联",
        "button.unlinkNo": "保持关联",
        "link.instructions": (
            "要关联这个 Telegram 账户，请在求职网站上打开账户设置，然后点击"
            "<b>关联 Telegram</b>。系统会给您一个二维码，如果您正是在同一台手机上"
            "阅读这条消息，也可以直接点击链接。\n\n"
            "关联必须从那里开始，而不是从这里开始，因为那个页面已经知道是哪个账户"
            "登录了，而这个聊天并不知道。"
        ),
        "link.refused": (
            "这个二维码无法使用。请在求职网站的账户设置中重新获取一个，新的可以立即使用。"
        ),
        "link.failed": (
            "关联过程中出了问题，您的账户没有任何改动。请在账户设置中重新获取一个二维码再试一次。"
        ),
        "link.unavailable": "我们暂时无法连接到求职网站，您的账户没有任何改动。请稍后再试一次。",
        "link.done": "已完成。这个 Telegram 账户现在已关联到 {who}。",
        "link.doneNoName": "已完成。这个 Telegram 账户现在已关联。",
        "link.alreadyThis": (
            "这个 Telegram 账户已经关联过了。如果您想关联到另一个求职账户，请先发送 /unlink。"
        ),
        "link.alreadyOther": (
            "这个 Telegram 账户已经关联到某个求职账户。如果您想关联到另一个账户，请先发送 /unlink。"
        ),
        "unlink.notLinked": "这个 Telegram 账户目前没有关联任何账户。",
        "unlink.confirm": (
            "要解除这个 Telegram 账户的关联吗？\n\n"
            "您的求职账户及其中的所有内容都不会改变。这只会让我们不再通过这里向您发送信息；"
            "邀请和进度更新仍会像往常一样，送到您的待办事项页面。"
        ),
        "unlink.done": "已解除关联。您随时可以重新关联这个账户。",
        "unlink.failed": "我们暂时无法连接到求职网站，您的账户没有任何改动。",
        "button.signIn": "登录",
        "button.copyCode": "复制验证码",
        "code.message": (
            "<b>{code}</b>\n\n"
            "这是您的登录验证码，只能使用一次，有效期五分钟。\n\n"
            "如果这不是您本人正在登录，说明有人知道了您的密码。"
            "请不要输入此验证码，并立即到求职网站上修改密码。"
        ),
        "code.notLinked": (
            "这个 Telegram 账户尚未关联任何求职账户，因此没有可以登录的账户。"
            "发送 /link 可以了解如何关联。"
        ),
        "code.notEnabled": (
            "这个账户在登录时不需要验证码，因此没有地方可以输入。"
            "您可以在账户设置的 Telegram 部分开启这项功能。"
        ),
        "code.tooMany": (
            "验证码请求次数过多。请在大约 {minutes} 分钟后再试，"
            "或使用您的双重验证备用码登录。"
        ),
        "code.failed": "我们暂时无法连接到求职网站，因此没有生成验证码。请稍后再试一次。",
        "test.message": (
            "这是您在账户设置中请求的测试消息。一切正常，"
            "求职网站发来的通知就是这个样子。"
        ),
        "notify.inviteHeading": "<b>您收到了一份职位邀请</b>",
        "notify.inviteRole": "职位：<b>{role}</b>",
        "notify.inviteDepartment": "部门：{department}",
        "notify.inviteNote": "{note}",
        "notify.taskHeading": "<b>有事项等待您处理</b>",
        "notify.taskTitle": "{title}",
        "notify.decisionHeading": "<b>您的申请有新进展</b>",
        "notify.decisionRole": "职位：<b>{role}</b>",
        "notify.confirmedHeading": "<b>您的申请已被记录</b>",
        "notify.confirmedRole": "职位：<b>{role}</b>",
        "notify.confirmedBody": (
            "申请表单告诉我们它已经提交，所以这份申请现在在「我的申请」里显示为已申请，并附有日期。"
        ),
        "notify.confirmedOverrode.no": "您之前告诉我们您没有申请。表单说的不一样，而我们以表单为准。",
        "notify.confirmedOverrode.timeout": "我们之前把它记为没有回复。表单说它已经提交，而我们以表单为准。",
        "notify.footer": "<i>发送 /notify 可以选择在这里收到哪些通知。</i>",
        "button.viewRole": "查看职位",
        "button.decline": "婉拒邀请",
        "button.openTasks": "打开待办事项",
        "button.openApplications": "打开我的申请",
        "decline.done": (
            "已婉拒，我们也已经通知了团队。这份邀请仍会保留在您的待办事项页面上作为记录；"
            "如果您改变主意，随时可以自行申请这个职位。"
        ),
        "decline.nothing": (
            "这份邀请已经无法婉拒了。可能是招聘方已经撤回，也可能是您之前已经回复过。"
        ),
        "notify.intro": (
            "<b>这里会收到哪些通知</b>\n\n"
            "点击任意一项即可开启或关闭。无论开关如何，所有内容在求职网站上都能查看，"
            "关闭某一类通知不会遗漏任何信息。\n\n"
            "登录验证码不在此列。验证码只有在有人登录您的账户时才会发出，因此无法关闭。"
        ),
        "notify.kind.invite": "职位邀请",
        "notify.kind.task_raised": "待处理事项",
        "notify.kind.application_status_changed": "申请进展",
        "notify.kind.application_confirmed": "从表单记录的申请",
        "notify.state.on": "{kind}：已开启",
        "notify.state.off": "{kind}：已关闭",
        "notify.word.on": "已开启",
        "notify.word.off": "已关闭",
        "notify.changed": "{kind}{state}。",
        "notify.notLinked": (
            "这个 Telegram 账户尚未关联任何求职账户，因此不会收到任何通知。"
            "发送 /link 可以了解如何关联。"
        ),
        "notify.gone": "这个 Telegram 账户已不再关联那个求职账户，因此没有可以更改的设置。",
        "notify.failed": "我们暂时无法连接到求职网站，设置没有任何改动。",
        "list.notLinked": (
            "这个 Telegram 账户尚未关联任何求职账户，因此没有可以查询的内容。"
            "发送 /link 可以了解如何关联。"
        ),
        "list.unavailable": "我们暂时无法连接到求职网站，因此无法显示内容。请稍后再试一次。",
        "list.more": "还有 {count} 项，可以在求职网站上查看。",
        "button.openBoard": "查看全部职位",
        "docs.intro": (
            "<b>使用指南</b>\n\n"
            "这里是入队平台和这个机器人的使用指南，以您正在阅读的语言呈现。"
            "请选一个部分，看看里面有什么。"
        ),
        "docs.section": "<b>{title}</b>",
        "docs.pick": "选一页就可以在这里阅读。",
        "docs.unavailable": "我们暂时无法连接到指南，因此无法显示内容。请稍后再试一次。",
        "docs.empty": "这里暂时还没有内容。指南是随网站一起发布的，页面上线之后这里就会有。",
        "docs.gone": "那一页已经不在了。发送 /docs 可以看看现在有哪些。",
        "docs.page": "第 {count} 页，共 {total} 页",
        "docs.english": "<i>这一页还没有翻译，所以以英文显示。</i>",
        "docs.hasTable": "<i>[这里有一个表格。在网站上可以正常阅读。]</i>",
        "docs.hasTabs": "<i>[这里有分设备的说明。在网站上可以正常阅读。]</i>",
        "docs.hasBlock": "<i>[这里有一个本聊天无法显示的区块。在网站上可以正常阅读。]</i>",
        "docs.hasImage": "<i>[这里有一张截图。它在网站上。]</i>",
        "button.docsBack": "↩️ 返回指南目录",
        "button.docsPrev": "◀️ 上一页",
        "button.docsNext": "下一页 ▶️",
        "button.docsFirst": "⏮️ 第一页",
        "button.docsLast": "最后一页 ⏭️",
        "button.docsPage": "📄 {count}/{total}",
        "button.docsOnSite": "在网站上阅读这一页",
        "button.docs": "阅读使用指南",
        "invites.heading": "<b>您收到的职位邀请</b>",
        "invites.row": "<b>{role}</b>",
        "invites.none": (
            "您目前没有待回复的职位邀请。所有正在招聘的职位都列在职位板上，您也可以自行申请。"
        ),
        "invites.record": (
            "<i>每一份邀请在您的待办事项页面上也有记录，并附有邀请人写下的留言。</i>"
        ),
        "tasks.none": "目前没有需要您处理的事项。这正是该页面应有的状态。",
        "tasks.one": "有 1 项事项等待您处理。",
        "tasks.many": "有 {count} 项事项等待您处理。",
        "applications.heading": "<b>我的申请</b>",
        "applications.row": "<b>{role}</b>\n{status}",
        "applications.none": "您还没有提交任何申请。职位板上列出了所有正在招聘的职位。",
        "applications.statusUnknown": "请在求职网站上查看这份申请的最新状态。",
        "application.status.started": "已开始",
        "application.status.submitted": "已申请",
        "application.status.under_review": "审阅中",
        "application.status.shortlisted": "已入围",
        "application.status.interview": "面试中",
        "application.status.offered": "已录取",
        "application.status.accepted": "已接受",
        "application.status.rejected": "这次未获选",
        "application.status.withdrawn": "已撤回",
        "jobs.heading": "<b>最新职位</b>",
        "jobs.row": "<b>{role}</b>",
        "jobs.department": "部门：{department}",
        "jobs.none": "目前没有正在招聘的职位。新职位开放后会发布在职位板上。",
        "jobs.notice": (
            "<i>除非职位说明另有注明，国际兽视的职位均为义务性质，不提供薪酬。</i>"
        ),
        "callback.unknown": "这个按钮太旧了，无法继续操作。请重新发送该指令。",
        "callback.notYours": "这个按钮属于其他人的对话。",
        "language.intro": (
            "<b>这个聊天的语言</b>\n\n"
            "点击一种语言，就在这里使用它。这只改变机器人说的话。"
            "您在入队平台上的语言保持不变。"
        ),
        "language.followingAccount": (
            "目前这个聊天跟随您入队平台账户上的语言；如果尚未关联账户，就跟随您 Telegram 应用的语言。"
        ),
        "language.chosen": "目前这个聊天使用{name}。",
        "language.follow": "跟随我的入队平台账户",
        "language.current": "✓ {name}",
        "language.changed": "这个聊天现在使用{name}。",
        "language.cleared": "这个聊天现在重新跟随您的入队平台账户。",
        "language.name.en": "English",
        "language.name.zh": "华文",
        "language.name.ms": "Bahasa Melayu",
        "language.name.ta": "தமிழ்",
        "feature.unavailable": "此功能将在第 {phase} 阶段推出，给您带来不便，敬请谅解。",
        "feature.unavailableUnknown": "此功能尚未推出，给您带来不便，敬请谅解。",
        "feature.maintenance": "此功能暂时无法使用，我们正在修复。",
        "unknown.command": "这不是可用的指令。发送 /start 查看指令列表。",
        "plain.message": "发送 /start 查看您可以使用的功能。",
        "generic.error": "我们这边出了一点问题，请稍后再试一次。",
        "table.command": "指令",
        "table.describe": "说明",
        "table.role": "职位",
        "table.status": "状态",
        "table.department": "部门",
    },
    # Malay, 1 December 2026. Written with the portal's ms.json, in the same words:
    # ahli pasukan for team roles, sukarelawan only for a translation helper, and
    # anda throughout. Rumi, not Jawi, because that is what the portal is written in.
    "ms": {
        "start.intro": (
            "<b>Careers@GFTV</b>\n\n"
            "Ini bahagian Telegram bagi portal peranan Careers@GFTV. Dengan akaun portal anda dipautkan, anda boleh log masuk dengan satu ketikan dan dimaklumkan tentang jemputan. Anda juga diberitahu apabila permohonan anda bergerak.\n\n"
            "Semua yang dihantar di sini juga ada di portal, jadi tiada apa-apa yang sampai dalam sembang ini sahaja."
        ),
        "start.commandsHeading": "<b>Apa yang boleh anda minta</b>",
        "start.unavailableHeading": "<b>Belum dibina</b>",
        "start.payload": "Itu pautan untuk memautkan akaun.",
        "join.sentence": " ",
        "button.portal": "Buka portal",
        "button.donate": "Sokong GFTV",
        "button.settings": "Buka tetapan akaun",
        "button.unlinkYes": "Ya, nyahpaut",
        "button.unlinkNo": "Kekalkan pautan",
        "link.instructions": (
            "Untuk memautkan akaun Telegram ini, buka tetapan akaun di portal dan tekan <b>Pautkan Telegram</b>. Anda akan mendapat kod untuk diimbas, atau pautan untuk diketik jika anda sudah membaca ini pada telefon yang sama.\n\n"
            "Ia perlu bermula di sana dan bukan di sini, kerana halaman itu sudah tahu akaun mana yang log masuk dan sembang ini tidak."
        ),
        "link.refused": "Kod itu tidak berfungsi. Buka tetapan akaun di portal dan minta kod baharu, dan ia akan sedia digunakan serta-merta.",
        "link.failed": "Ada masalah semasa memautkan dan tiada apa-apa yang diubah. Minta kod baharu dalam tetapan akaun dan cuba sekali lagi.",
        "link.unavailable": "Kami tidak dapat mencapai portal sekarang. Tiada apa-apa yang berubah. Sila cuba lagi sebentar nanti.",
        "link.done": "Selesai. Akaun Telegram ini kini dipautkan kepada {who}.",
        "link.doneNoName": "Selesai. Akaun Telegram ini kini dipautkan.",
        "link.alreadyThis": "Akaun Telegram ini sudah dipautkan. Hantar /unlink dahulu jika anda mahu memautkannya kepada akaun portal yang lain.",
        "link.alreadyOther": "Akaun Telegram ini sudah dipautkan kepada akaun portal. Hantar /unlink dahulu jika anda mahu memautkannya kepada akaun yang lain.",
        "unlink.notLinked": "Akaun Telegram ini tidak dipautkan kepada apa-apa.",
        "unlink.confirm": (
            "Nyahpaut akaun Telegram ini?\n\n"
            "Akaun portal anda dan segala isinya kekal seperti sedia ada. Ini hanya menghentikan kami daripada menghantar apa-apa kepada anda di sini, dan jemputan serta kemas kini terus sampai di halaman tugasan anda seperti biasa."
        ),
        "unlink.done": "Dinyahpaut. Anda boleh memautkan akaun ini semula bila-bila masa.",
        "unlink.failed": "Kami tidak dapat mencapai portal sekarang. Tiada apa-apa yang berubah.",
        "button.signIn": "Log masuk",
        "button.copyCode": "Salin kod",
        "code.message": (
            "<b>{code}</b>\n\n"
            "Kod log masuk anda. Ia berfungsi sekali dan sah selama lima minit.\n\n"
            "Jika anda tidak baru cuba log masuk, seseorang mempunyai kata laluan anda. Jangan masukkan kod ini, dan tukar kata laluan anda di portal."
        ),
        "code.notLinked": "Akaun Telegram ini tidak dipautkan kepada akaun portal, jadi tiada apa-apa untuk dilog masuk. Hantar /link untuk melihat cara memautkannya.",
        "code.notEnabled": "Akaun ini tidak meminta kod semasa log masuk, jadi tiada tempat untuk menaipnya. Anda boleh menghidupkannya dalam tetapan akaun, di bawah Telegram.",
        "code.tooMany": "Itu terlalu banyak kod. Cuba lagi dalam kira-kira {minutes} minit, atau gunakan salah satu kod sandaran dua faktor anda untuk log masuk.",
        "code.failed": "Kami tidak dapat mencapai portal sekarang, jadi tiada kod dikeluarkan. Sila cuba lagi sebentar nanti.",
        "test.message": "Ini mesej ujian yang anda minta dalam tetapan akaun. Semuanya berfungsi, dan beginilah rupa pemberitahuan daripada portal.",
        "notify.inviteHeading": "<b>Anda telah dijemput untuk memohon</b>",
        "notify.inviteRole": "Peranan: <b>{role}</b>",
        "notify.inviteDepartment": "Pasukan: {department}",
        "notify.inviteNote": "{note}",
        "notify.taskHeading": "<b>Ada sesuatu yang menunggu anda</b>",
        "notify.taskTitle": "{title}",
        "notify.decisionHeading": "<b>Kemas kini tentang permohonan anda</b>",
        "notify.decisionRole": "Peranan: <b>{role}</b>",
        "notify.confirmedHeading": "<b>Permohonan anda telah direkodkan</b>",
        "notify.confirmedRole": "Peranan: <b>{role}</b>",
        "notify.confirmedBody": "Borang permohonan memberitahu kami ia telah dihantar, jadi kini ia dipaparkan sebagai telah dimohon dalam permohonan anda, bersama tarikhnya.",
        "notify.confirmedOverrode.no": "Anda telah memberitahu kami anda tidak memohon. Borang menyatakan sebaliknya, dan borang itulah yang kami ikut.",
        "notify.confirmedOverrode.timeout": "Kami telah menandanya sebagai tiada jawapan. Borang menyatakan ia telah dihantar, dan borang itulah yang kami ikut.",
        "notify.footer": "<i>Hantar /notify untuk memilih apa yang sampai di sini.</i>",
        "button.viewRole": "Lihat peranan",
        "button.decline": "Tolak",
        "button.openTasks": "Buka tugasan anda",
        "button.openApplications": "Buka permohonan anda",
        "decline.done": "Ditolak, dan pasukan telah dimaklumkan. Jemputan itu kekal di halaman tugasan anda sebagai rekod, dan anda masih boleh memohon peranan itu sendiri jika anda berubah fikiran.",
        "decline.nothing": "Tiada apa-apa untuk ditolak di sini lagi. Jemputan itu mungkin telah ditarik balik, atau anda mungkin sudah menjawabnya.",
        "notify.intro": (
            "<b>Apa yang sampai di sini</b>\n\n"
            "Ketik satu untuk menghidupkan atau mematikannya. Semuanya tetap dipaparkan di portal, jadi tiada apa-apa yang hilang dengan mematikan sesuatu jenis di sini.\n\n"
            "Kod log masuk tiada dalam senarai ini. Kod itu hanya sampai kerana seseorang sedang log masuk ke akaun anda, jadi ia tidak boleh dimatikan."
        ),
        "notify.kind.invite": "Jemputan untuk memohon",
        "notify.kind.task_raised": "Perkara yang menunggu anda",
        "notify.kind.application_status_changed": "Kemas kini tentang permohonan anda",
        "notify.kind.application_confirmed": "Permohonan yang direkodkan daripada borang",
        "notify.state.on": "{kind}: hidup",
        "notify.state.off": "{kind}: mati",
        "notify.word.on": "hidup",
        "notify.word.off": "mati",
        "notify.changed": "{kind} kini {state}.",
        "notify.notLinked": "Akaun Telegram ini tidak dipautkan kepada akaun portal, jadi tiada apa-apa dihantar ke sini. Hantar /link untuk melihat cara memautkannya.",
        "notify.gone": "Akaun Telegram ini tidak lagi dipautkan kepada akaun portal itu, jadi tiada apa-apa untuk diubah.",
        "notify.failed": "Kami tidak dapat mencapai portal sekarang. Tiada apa-apa yang berubah.",
        "list.notLinked": "Akaun Telegram ini tidak dipautkan kepada akaun portal, jadi tiada apa-apa untuk dicari. Hantar /link untuk melihat cara memautkannya.",
        "list.unavailable": "Kami tidak dapat mencapai portal sekarang, jadi tiada apa-apa untuk ditunjukkan. Sila cuba lagi sebentar nanti.",
        "list.more": "Ada {count} lagi di portal.",
        "button.openBoard": "Lihat setiap kekosongan",
        "docs.intro": (
            "<b>Panduan</b>\n\n"
            "Ini panduan untuk portal dan bot ini, dalam bahasa yang anda baca. Pilih bahagian untuk melihat isinya."
        ),
        "docs.section": "<b>{title}</b>",
        "docs.pick": "Pilih halaman untuk membacanya di sini.",
        "docs.unavailable": "Kami tidak dapat mencapai panduan sekarang, jadi tiada apa-apa untuk ditunjukkan. Sila cuba lagi sebentar nanti.",
        "docs.empty": "Belum ada apa-apa untuk ditunjukkan di sini. Panduan diterbitkan bersama laman, jadi ini terisi apabila halaman diterbitkan.",
        "docs.gone": "Halaman itu tiada lagi. Hantar /docs untuk melihat apa yang ada.",
        "docs.page": "{count} daripada {total}",
        "docs.english": "<i>Halaman ini belum diterjemahkan, jadi ia dipaparkan dalam bahasa Inggeris.</i>",
        "docs.hasTable": "<i>[Ada jadual di sini. Ia dibaca dengan betul di laman.]</i>",
        "docs.hasTabs": "<i>[Ada arahan mengikut peranti di sini. Ia dibaca dengan betul di laman.]</i>",
        "docs.hasBlock": "<i>[Ada blok di sini yang tidak dapat ditunjukkan oleh sembang ini. Ia dibaca dengan betul di laman.]</i>",
        "docs.hasImage": "<i>[Ada tangkapan skrin di sini. Ia ada di laman.]</i>",
        "button.docsBack": "↩️ Kembali ke panduan",
        "button.docsPrev": "◀️ Sebelumnya",
        "button.docsNext": "Seterusnya ▶️",
        "button.docsFirst": "⏮️ Pertama",
        "button.docsLast": "Terakhir ⏭️",
        "button.docsPage": "📄 {count}/{total}",
        "button.docsOnSite": "Baca ini di laman",
        "button.docs": "Baca panduan",
        "invites.heading": "<b>Jemputan terbuka anda</b>",
        "invites.row": "<b>{role}</b>",
        "invites.none": "Anda tiada jemputan terbuka sekarang. Setiap peranan yang menerima permohonan ada di papan, dan anda boleh memohon mana-mana daripadanya sendiri.",
        "invites.record": "<i>Setiap satu juga ada di halaman tugasan anda, bersama catatan yang ditulis oleh penghantarnya.</i>",
        "tasks.none": "Tiada apa-apa yang menunggu anda. Itulah keadaan yang sepatutnya bagi halaman itu.",
        "tasks.one": "Satu perkara sedang menunggu anda.",
        "tasks.many": "{count} perkara sedang menunggu anda.",
        "applications.heading": "<b>Permohonan anda</b>",
        "applications.row": "<b>{role}</b>\n{status}",
        "applications.none": "Anda belum memohon apa-apa. Papan mempunyai setiap peranan yang dibuka.",
        "applications.statusUnknown": "Buka portal untuk melihat status permohonan ini.",
        "application.status.started": "Dimulakan",
        "application.status.submitted": "Telah dimohon",
        "application.status.under_review": "Sedang dibaca",
        "application.status.shortlisted": "Disenarai pendek",
        "application.status.interview": "Temu duga",
        "application.status.offered": "Ditawarkan",
        "application.status.accepted": "Diterima",
        "application.status.rejected": "Bukan kali ini",
        "application.status.withdrawn": "Ditarik diri",
        "jobs.heading": "<b>Kekosongan terbaharu</b>",
        "jobs.row": "<b>{role}</b>",
        "jobs.department": "Pasukan: {department}",
        "jobs.none": "Tiada apa-apa disenaraikan sekarang. Peranan baharu dipaparkan di papan apabila dibuka.",
        "jobs.notice": "<i>Peranan di GFTV adalah sukarela dan tidak berbayar melainkan iklan menyatakan sebaliknya.</i>",
        "callback.unknown": "Butang itu terlalu lama untuk digunakan. Hantar arahan itu sekali lagi.",
        "callback.notYours": "Butang itu milik perbualan orang lain.",
        "language.intro": (
            "<b>Bahasa sembang ini</b>\n\n"
            "Ketik satu bahasa untuk menggunakannya di sini. Ini hanya mengubah apa yang dikatakan bot. Bahasa anda di portal kekal seperti sedia ada."
        ),
        "language.followingAccount": "Buat masa ini sembang mengikut bahasa pada akaun portal anda, atau bahasa aplikasi Telegram anda jika tiada apa-apa dipautkan.",
        "language.chosen": "Buat masa ini sembang dalam {name}.",
        "language.follow": "Ikut akaun portal saya",
        "language.current": "✓ {name}",
        "language.changed": "Sembang ini kini dalam {name}.",
        "language.cleared": "Sembang ini kembali mengikut akaun portal anda.",
        "language.name.en": "English",
        "language.name.zh": "华文",
        "language.name.ms": "Bahasa Melayu",
        "language.name.ta": "தமிழ்",
        "feature.unavailable": "Akan tersedia dalam Fasa {phase}. Harap maaf atas kesulitan.",
        "feature.unavailableUnknown": "Ini belum tersedia. Harap maaf atas kesulitan.",
        "feature.maintenance": "Tidak tersedia buat sementara waktu ketika kami membetulkan sesuatu.",
        "unknown.command": "Itu bukan salah satu arahan di sini. Hantar /start untuk senarainya.",
        "plain.message": "Hantar /start untuk melihat apa yang boleh anda minta.",
        "generic.error": "Ada masalah di pihak kami. Sila cuba lagi sebentar nanti.",
        "table.command": "Arahan",
        "table.describe": "Fungsinya",
        "table.role": "Peranan",
        "table.status": "Status",
        "table.department": "Pasukan",
    },
    # Tamil, 1 December 2026, beside the portal's ta.json and in its words: குழு
    # உறுப்பினர் for team roles, தன்னார்வலர் only for a translation helper, and the
    # formal நீங்கள் throughout.
    "ta": {
        "start.intro": (
            "<b>Careers@GFTV</b>\n\n"
            "இது Careers@GFTV பொறுப்புத் தளத்தின் Telegram பக்கம். உங்கள் தளக் கணக்கை இணைத்தால், ஒரே தட்டலில் உள்நுழையலாம், ஒரு பொறுப்புக்கான அழைப்புகளைப் பற்றி அறியலாம், உங்கள் விண்ணப்பம் நகரும்போது தெரிவிக்கப்படுவீர்கள்.\n\n"
            "இங்கு அனுப்பப்படும் அனைத்தும் தளத்திலும் இருக்கும், எனவே எதுவும் இந்த அரட்டையில் மட்டும் வருவதில்லை."
        ),
        "start.commandsHeading": "<b>நீங்கள் கேட்கக்கூடியவை</b>",
        "start.unavailableHeading": "<b>இன்னும் உருவாக்கப்படவில்லை</b>",
        "start.payload": "அது கணக்கை இணைக்கும் இணைப்பு.",
        "join.sentence": " ",
        "button.portal": "தளத்தைத் திற",
        "button.donate": "GFTV-ஐ ஆதரியுங்கள்",
        "button.settings": "கணக்கு அமைப்புகளைத் திற",
        "button.unlinkYes": "ஆம், இணைப்பை நீக்கு",
        "button.unlinkNo": "இணைப்பை வைத்திரு",
        "link.instructions": (
            "இந்த Telegram கணக்கை இணைக்க, தளத்தில் கணக்கு அமைப்புகளைத் திறந்து <b>Telegram-ஐ இணை</b> என்பதை அழுத்துங்கள். வருட ஒரு குறியீடு கிடைக்கும், அல்லது இதை ஏற்கெனவே அதே கைப்பேசியில் படித்தால் தட்ட ஓர் இணைப்பு கிடைக்கும்.\n\n"
            "அது இங்கு அல்ல, அங்கேதான் தொடங்க வேண்டும், ஏனெனில் எந்தக் கணக்கு உள்நுழைந்துள்ளது என்று அந்தப் பக்கத்துக்கு ஏற்கெனவே தெரியும், இந்த அரட்டைக்குத் தெரியாது."
        ),
        "link.refused": "அந்தக் குறியீடு செயல்படவில்லை. தளத்தில் கணக்கு அமைப்புகளைத் திறந்து புதியதைக் கேளுங்கள், அது உடனே பயன்படுத்தத் தயாராக இருக்கும்.",
        "link.failed": "இணைக்கும்போது ஏதோ தவறு நடந்தது, எதுவும் மாற்றப்படவில்லை. கணக்கு அமைப்புகளில் புதிய குறியீட்டைக் கேட்டு மீண்டும் ஒருமுறை முயலுங்கள்.",
        "link.unavailable": "இப்போது தளத்தை அணுக முடியவில்லை. எதுவும் மாறவில்லை. சற்று நேரத்தில் மீண்டும் முயலுங்கள்.",
        "link.done": "முடிந்தது. இந்த Telegram கணக்கு இப்போது {who} உடன் இணைக்கப்பட்டுள்ளது.",
        "link.doneNoName": "முடிந்தது. இந்த Telegram கணக்கு இப்போது இணைக்கப்பட்டுள்ளது.",
        "link.alreadyThis": "இந்த Telegram கணக்கு ஏற்கெனவே இணைக்கப்பட்டுள்ளது. வேறொரு தளக் கணக்குடன் இணைக்க விரும்பினால் முதலில் /unlink அனுப்புங்கள்.",
        "link.alreadyOther": "இந்த Telegram கணக்கு ஏற்கெனவே ஒரு தளக் கணக்குடன் இணைக்கப்பட்டுள்ளது. வேறொன்றுடன் இணைக்க விரும்பினால் முதலில் /unlink அனுப்புங்கள்.",
        "unlink.notLinked": "இந்த Telegram கணக்கு எதனுடனும் இணைக்கப்படவில்லை.",
        "unlink.confirm": (
            "இந்த Telegram கணக்கின் இணைப்பை நீக்கவா?\n\n"
            "உங்கள் தளக் கணக்கும் அதிலுள்ள அனைத்தும் அப்படியே இருக்கும். இது இங்கு உங்களுக்கு எதையும் அனுப்புவதை மட்டுமே நிறுத்தும், அழைப்புகளும் புதுப்பிப்புகளும் எப்போதும் போல உங்கள் பணிகள் பக்கத்தில் வந்துகொண்டிருக்கும்."
        ),
        "unlink.done": "இணைப்பு நீக்கப்பட்டது. எப்போது வேண்டுமானாலும் இந்தக் கணக்கை மீண்டும் இணைக்கலாம்.",
        "unlink.failed": "இப்போது தளத்தை அணுக முடியவில்லை. எதுவும் மாறவில்லை.",
        "button.signIn": "உள்நுழை",
        "button.copyCode": "குறியீட்டை நகலெடு",
        "code.message": (
            "<b>{code}</b>\n\n"
            "உங்கள் உள்நுழைவுக் குறியீடு. இது ஒருமுறை செயல்படும், ஐந்து நிமிடங்கள் நீடிக்கும்.\n\n"
            "நீங்கள் இப்போது உள்நுழைய முயலவில்லை என்றால், உங்கள் கடவுச்சொல் வேறொருவரிடம் உள்ளது. இந்தக் குறியீட்டை உள்ளிடாதீர்கள், தளத்தில் உங்கள் கடவுச்சொல்லை மாற்றுங்கள்."
        ),
        "code.notLinked": "இந்த Telegram கணக்கு தளக் கணக்குடன் இணைக்கப்படவில்லை, எனவே உள்நுழைய எதுவும் இல்லை. எப்படி இணைப்பது என்று பார்க்க /link அனுப்புங்கள்.",
        "code.notEnabled": "இந்தக் கணக்கு உள்நுழையும்போது குறியீடு கேட்பதில்லை, எனவே அதைத் தட்டச்சு செய்ய இடமில்லை. கணக்கு அமைப்புகளில் Telegram பகுதியில் அதை இயக்கலாம்.",
        "code.tooMany": "அது மிக அதிகமான குறியீடுகள். ஏறத்தாழ {minutes} நிமிடங்களில் மீண்டும் முயலுங்கள், அல்லது உள்நுழைய உங்கள் இரு காரணி காப்புக் குறியீடுகளில் ஒன்றைப் பயன்படுத்துங்கள்.",
        "code.failed": "இப்போது தளத்தை அணுக முடியவில்லை, எனவே குறியீடு வழங்கப்படவில்லை. சற்று நேரத்தில் மீண்டும் முயலுங்கள்.",
        "test.message": "கணக்கு அமைப்புகளில் நீங்கள் கேட்ட சோதனைச் செய்தி இது. அனைத்தும் செயல்படுகின்றன, தளத்திலிருந்து வரும் அறிவிப்பு இப்படித்தான் இருக்கும்.",
        "notify.inviteHeading": "<b>விண்ணப்பிக்க நீங்கள் அழைக்கப்பட்டுள்ளீர்கள்</b>",
        "notify.inviteRole": "பொறுப்பு: <b>{role}</b>",
        "notify.inviteDepartment": "குழு: {department}",
        "notify.inviteNote": "{note}",
        "notify.taskHeading": "<b>உங்களுக்காக ஒன்று காத்திருக்கிறது</b>",
        "notify.taskTitle": "{title}",
        "notify.decisionHeading": "<b>உங்கள் விண்ணப்பம் பற்றிய புதுப்பிப்பு</b>",
        "notify.decisionRole": "பொறுப்பு: <b>{role}</b>",
        "notify.confirmedHeading": "<b>உங்கள் விண்ணப்பம் பதிவுசெய்யப்பட்டது</b>",
        "notify.confirmedRole": "பொறுப்பு: <b>{role}</b>",
        "notify.confirmedBody": "விண்ணப்பப் படிவம் அது சமர்ப்பிக்கப்பட்டதாக எங்களிடம் சொன்னது, எனவே உங்கள் விண்ணப்பங்களில் அது இப்போது தேதியுடன் விண்ணப்பித்ததாகக் காட்டப்படும்.",
        "notify.confirmedOverrode.no": "நீங்கள் விண்ணப்பிக்கவில்லை என்று எங்களிடம் சொல்லியிருந்தீர்கள். படிவம் வேறுவிதமாகச் சொல்கிறது, நாங்கள் படிவத்தையே பின்பற்றுகிறோம்.",
        "notify.confirmedOverrode.timeout": "நாங்கள் அதைப் பதில் இல்லை எனக் குறித்திருந்தோம். அது சமர்ப்பிக்கப்பட்டதாகப் படிவம் சொல்கிறது, நாங்கள் படிவத்தையே பின்பற்றுகிறோம்.",
        "notify.footer": "<i>இங்கு வருவதைத் தேர்ந்தெடுக்க /notify அனுப்புங்கள்.</i>",
        "button.viewRole": "பொறுப்பைப் பார்",
        "button.decline": "மறு",
        "button.openTasks": "உங்கள் பணிகளைத் திற",
        "button.openApplications": "உங்கள் விண்ணப்பங்களைத் திற",
        "decline.done": "மறுக்கப்பட்டது, குழுவுக்குத் தெரிவிக்கப்பட்டது. அழைப்பு பதிவாக உங்கள் பணிகள் பக்கத்தில் இருக்கும், மனம் மாறினால் நீங்களே அந்தப் பொறுப்புக்கு இன்னும் விண்ணப்பிக்கலாம்.",
        "decline.nothing": "இங்கு மறுக்க இனி எதுவும் இல்லை. அழைப்பு திரும்பப் பெறப்பட்டிருக்கலாம், அல்லது நீங்கள் ஏற்கெனவே பதிலளித்திருக்கலாம்.",
        "notify.intro": (
            "<b>இங்கு வருபவை</b>\n\n"
            "ஒன்றை இயக்க அல்லது அணைக்கத் தட்டுங்கள். எப்படியிருந்தாலும் அனைத்தும் தளத்தில் தோன்றிக்கொண்டே இருக்கும், எனவே இங்கு ஒரு வகையை அணைப்பதால் எதுவும் இழக்கப்படாது.\n\n"
            "உள்நுழைவுக் குறியீடுகள் இந்தப் பட்டியலில் இல்லை. யாரோ உங்கள் கணக்கில் உள்நுழைவதால் மட்டுமே அவை வரும், எனவே அவற்றை அணைக்க முடியாது."
        ),
        "notify.kind.invite": "விண்ணப்பிக்க அழைப்புகள்",
        "notify.kind.task_raised": "உங்களுக்காகக் காத்திருப்பவை",
        "notify.kind.application_status_changed": "உங்கள் விண்ணப்பங்கள் பற்றிய புதுப்பிப்புகள்",
        "notify.kind.application_confirmed": "படிவத்திலிருந்து பதிவான விண்ணப்பங்கள்",
        "notify.state.on": "{kind}: இயக்கத்தில்",
        "notify.state.off": "{kind}: அணைப்பில்",
        "notify.word.on": "இயக்கத்தில்",
        "notify.word.off": "அணைப்பில்",
        "notify.changed": "{kind} இப்போது {state}.",
        "notify.notLinked": "இந்த Telegram கணக்கு தளக் கணக்குடன் இணைக்கப்படவில்லை, எனவே இங்கு எதுவும் அனுப்பப்படுவதில்லை. எப்படி இணைப்பது என்று பார்க்க /link அனுப்புங்கள்.",
        "notify.gone": "இந்த Telegram கணக்கு இனி அந்தத் தளக் கணக்குடன் இணைக்கப்படவில்லை, எனவே மாற்ற எதுவும் இல்லை.",
        "notify.failed": "இப்போது தளத்தை அணுக முடியவில்லை. எதுவும் மாறவில்லை.",
        "list.notLinked": "இந்த Telegram கணக்கு தளக் கணக்குடன் இணைக்கப்படவில்லை, எனவே பார்க்க எதுவும் இல்லை. எப்படி இணைப்பது என்று பார்க்க /link அனுப்புங்கள்.",
        "list.unavailable": "இப்போது தளத்தை அணுக முடியவில்லை, எனவே காட்ட எதுவும் இல்லை. சற்று நேரத்தில் மீண்டும் முயலுங்கள்.",
        "list.more": "தளத்தில் இன்னும் {count} உள்ளன.",
        "button.openBoard": "எல்லா வாய்ப்புகளையும் பார்",
        "docs.intro": (
            "<b>வழிகாட்டிகள்</b>\n\n"
            "நீங்கள் படிக்கும் மொழியில், தளத்துக்கும் இந்தப் போட்டுக்குமான வழிகாட்டிகள் இவை. அதில் என்ன உள்ளது என்று பார்க்க ஒரு பிரிவைத் தேர்ந்தெடுங்கள்."
        ),
        "docs.section": "<b>{title}</b>",
        "docs.pick": "இங்கே படிக்க ஒரு பக்கத்தைத் தேர்ந்தெடுங்கள்.",
        "docs.unavailable": "இப்போது வழிகாட்டிகளை அணுக முடியவில்லை, எனவே காட்ட எதுவும் இல்லை. சற்று நேரத்தில் மீண்டும் முயலுங்கள்.",
        "docs.empty": "இங்கு காட்ட இன்னும் எதுவும் இல்லை. வழிகாட்டிகள் தளத்துடன் வெளியிடப்படுகின்றன, எனவே பக்கங்கள் வெளியாகும்போது இது நிரம்பும்.",
        "docs.gone": "அந்தப் பக்கம் இனி இல்லை. என்ன உள்ளது என்று பார்க்க /docs அனுப்புங்கள்.",
        "docs.page": "{total}-இல் {count}",
        "docs.english": "<i>இந்தப் பக்கம் இன்னும் மொழிபெயர்க்கப்படவில்லை, எனவே ஆங்கிலத்தில் காட்டப்படுகிறது.</i>",
        "docs.hasTable": "<i>[இங்கே ஓர் அட்டவணை உள்ளது. அது தளத்தில் சரியாகப் படிக்கக் கிடைக்கும்.]</i>",
        "docs.hasTabs": "<i>[இங்கே சாதன வாரியான வழிமுறைகள் உள்ளன. அவை தளத்தில் சரியாகப் படிக்கக் கிடைக்கும்.]</i>",
        "docs.hasBlock": "<i>[இந்த அரட்டையால் காட்ட முடியாத ஒரு பகுதி இங்கே உள்ளது. அது தளத்தில் சரியாகப் படிக்கக் கிடைக்கும்.]</i>",
        "docs.hasImage": "<i>[இங்கே ஒரு திரைப்பிடிப்பு உள்ளது. அது தளத்தில் உள்ளது.]</i>",
        "button.docsBack": "↩️ வழிகாட்டிகளுக்குத் திரும்பு",
        "button.docsPrev": "◀️ முந்தையது",
        "button.docsNext": "அடுத்தது ▶️",
        "button.docsFirst": "⏮️ முதல்",
        "button.docsLast": "கடைசி ⏭️",
        "button.docsPage": "📄 {count}/{total}",
        "button.docsOnSite": "இதைத் தளத்தில் படி",
        "button.docs": "வழிகாட்டிகளைப் படி",
        "invites.heading": "<b>உங்கள் திறந்த அழைப்புகள்</b>",
        "invites.row": "<b>{role}</b>",
        "invites.none": "இப்போது உங்களுக்குத் திறந்த அழைப்புகள் இல்லை. விண்ணப்பங்களை ஏற்கும் ஒவ்வொரு பொறுப்பும் பலகையில் உள்ளது, அவற்றில் எதற்கும் நீங்களே விண்ணப்பிக்கலாம்.",
        "invites.record": "<i>ஒவ்வொன்றும், அனுப்பியவர் எழுதிய குறிப்புடன், உங்கள் பணிகள் பக்கத்திலும் உள்ளது.</i>",
        "tasks.none": "உங்களுக்காக எதுவும் காத்திருக்கவில்லை. அந்தப் பக்கம் இருக்க வேண்டிய நிலை இதுதான்.",
        "tasks.one": "உங்களுக்காக ஒன்று காத்திருக்கிறது.",
        "tasks.many": "உங்களுக்காக {count} காத்திருக்கின்றன.",
        "applications.heading": "<b>உங்கள் விண்ணப்பங்கள்</b>",
        "applications.row": "<b>{role}</b>\n{status}",
        "applications.none": "நீங்கள் இன்னும் எதற்கும் விண்ணப்பிக்கவில்லை. திறந்துள்ள ஒவ்வொரு பொறுப்பும் பலகையில் உள்ளது.",
        "applications.statusUnknown": "இது எந்த நிலையில் உள்ளது என்று பார்க்கத் தளத்தைத் திறங்கள்.",
        "application.status.started": "தொடங்கியது",
        "application.status.submitted": "விண்ணப்பித்தது",
        "application.status.under_review": "படிக்கப்படுகிறது",
        "application.status.shortlisted": "குறும்பட்டியலில்",
        "application.status.interview": "நேர்காணல்",
        "application.status.offered": "வாய்ப்பு வழங்கப்பட்டது",
        "application.status.accepted": "ஏற்கப்பட்டது",
        "application.status.rejected": "இந்த முறை இல்லை",
        "application.status.withdrawn": "மீட்டுக்கொள்ளப்பட்டது",
        "jobs.heading": "<b>புதிய வாய்ப்புகள்</b>",
        "jobs.row": "<b>{role}</b>",
        "jobs.department": "குழு: {department}",
        "jobs.none": "இப்போது எதுவும் பட்டியலிடப்படவில்லை. புதிய பொறுப்புகள் திறக்கும்போது பலகையில் தோன்றும்.",
        "jobs.notice": "<i>அறிவிப்பு வேறுவிதமாகச் சொன்னால் ஒழிய, GFTV-இல் பொறுப்புகள் தன்னார்வமானவை, ஊதியமில்லாதவை.</i>",
        "callback.unknown": "அந்தப் பொத்தான் செயல்படுத்த முடியாத அளவுக்குப் பழையது. கட்டளையை மீண்டும் அனுப்புங்கள்.",
        "callback.notYours": "அந்தப் பொத்தான் வேறொருவரின் உரையாடலுக்குச் சொந்தமானது.",
        "language.intro": (
            "<b>இந்த அரட்டையின் மொழி</b>\n\n"
            "இங்கு பயன்படுத்த ஒரு மொழியைத் தட்டுங்கள். இது போட் சொல்வதை மட்டுமே மாற்றும். தளத்தில் உங்கள் மொழி அப்படியே இருக்கும்."
        ),
        "language.followingAccount": "இப்போது அரட்டை உங்கள் தளக் கணக்கின் மொழியைப் பின்பற்றுகிறது, எதுவும் இணைக்கப்படாவிட்டால் உங்கள் Telegram செயலியின் மொழியை.",
        "language.chosen": "இப்போது அரட்டை {name}-இல் உள்ளது.",
        "language.follow": "என் தளக் கணக்கைப் பின்பற்று",
        "language.current": "✓ {name}",
        "language.changed": "இந்த அரட்டை இப்போது {name}-இல் உள்ளது.",
        "language.cleared": "இந்த அரட்டை மீண்டும் உங்கள் தளக் கணக்கைப் பின்பற்றுகிறது.",
        "language.name.en": "English",
        "language.name.zh": "华文",
        "language.name.ms": "Bahasa Melayu",
        "language.name.ta": "தமிழ்",
        "feature.unavailable": "கட்டம் {phase}-இல் கிடைக்கும். ஏற்பட்ட சிரமத்துக்கு வருந்துகிறோம்.",
        "feature.unavailableUnknown": "இது இன்னும் கிடைக்கவில்லை. ஏற்பட்ட சிரமத்துக்கு வருந்துகிறோம்.",
        "feature.maintenance": "ஏதோ ஒன்றைச் சரிசெய்யும்போது தற்காலிகமாகக் கிடைக்காது.",
        "unknown.command": "அது இங்குள்ள கட்டளைகளில் ஒன்றல்ல. பட்டியலுக்கு /start அனுப்புங்கள்.",
        "plain.message": "நீங்கள் கேட்கக்கூடியவற்றைப் பார்க்க /start அனுப்புங்கள்.",
        "generic.error": "எங்கள் பக்கத்தில் ஏதோ தவறு நடந்தது. சற்று நேரத்தில் மீண்டும் முயலுங்கள்.",
        "table.command": "கட்டளை",
        "table.describe": "அது என்ன செய்யும்",
        "table.role": "பொறுப்பு",
        "table.status": "நிலை",
        "table.department": "குழு",
    },
}

DEFAULT_LOCALE = "en"


def _check_keys() -> None:
    """Every locale carries every key, or the bot does not start."""
    expected = set(STRINGS[DEFAULT_LOCALE])
    for name, table in STRINGS.items():
        keys = set(table)
        missing = expected - keys
        extra = keys - expected
        if missing or extra:
            raise RuntimeError(
                f"strings.py: locale {name} does not match {DEFAULT_LOCALE}. "
                f"missing={sorted(missing)} unexpected={sorted(extra)}"
            )


_check_keys()


def text(key: str, locale: str = DEFAULT_LOCALE, **values: object) -> str:
    """One string, in one language, with `{placeholders}` filled in.

    An unknown locale falls back to English rather than failing: a language the
    site has begun shipping before this file caught up should degrade to a
    sentence somebody can read, not to a stack trace in a chat window.
    """
    table = STRINGS.get(locale) or STRINGS[DEFAULT_LOCALE]

    # Membership rather than truthiness. A string that is deliberately empty,
    # `join.sentence` in 华文 being the one that exists today, is a real answer,
    # and `or` reads it as a missing key and hands back the English one. Found
    # by the empty separator producing a space in the middle of a Chinese line.
    if key in table:
        template = table[key]
    else:
        template = STRINGS[DEFAULT_LOCALE].get(key, key)
    if not values:
        return template
    try:
        return template.format(**values)
    except (KeyError, IndexError):
        return template
