# ASAP Act Daily Action Checklist

A daily checklist for advocates in the ASAP Act year-end push. An advocate opens
the page, sees how much time is left before December 11, and checks off
today's actions: call, write, post, invite friends, plus one extra. The list
starts fresh every day at the advocate's own midnight. A running tally, a streak
and badges keep count of everything they have done since they started.

The page is plain HTML, CSS and JavaScript with no build step, so GitHub Pages
can host it as is.

## Before You Share It

Nothing here has been reviewed by anyone but the builder. Check these first.

1. **Confirm the action links** in `js/config.js`. None of them could be opened
   from where this tool was built.
   - `callUrl` is `https://alz-action.quorum.us/CallASAP/`, supplied by staff.
   - `letterUrl` is `https://alzimpact.org/ASAP_Act`. This one is a best guess
     from a web search.
   - `socialUrl` is `https://alzadvocacy.github.io/ASAPsocials/`. This assumes
     the Social Post Library is published at its default GitHub Pages address.
   - `findMembersUrl` is `https://www.congress.gov/members/find-your-member`,
     used by 2 of the Extra Credit actions.
2. **Send the words for review.** Everything an advocate reads is in
   `js/content.js`. The 10 daily talking points are meant to be said to
   congressional offices, so they need the same review as any other talking
   points. Each one lists its source beside it.
3. **Turn on GitHub Pages** (next section), then open the page on a phone and a
   computer and click through one full day.

## Put It Online With GitHub Pages

1. In the repository on GitHub, open **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the **main** branch and the **/ (root)** folder, then **Save**.
4. After a minute or two the page is live at
   `https://alzadvocacy.github.io/ASAPfinalpush/`.

Every change pushed to `main` goes live on its own a minute or two later.

If the page ends up at a different address, update the `og:image` line near the
top of `index.html` so link previews in texts and social posts keep their
picture.

## What an Advocate Sees

| Part of the page | What it does |
| --- | --- |
| Countdown | Days, hours, minutes and seconds until the end of the day December 11, Eastern time. |
| Today's Checklist | The day's actions with a progress ring. Finishing one folds it up and opens the next. |
| Call Your Members of Congress | A button to the call page in Quorum, which finds the advocate's offices, connects the calls and shows the script. The advocate comes back and checks off each call. |
| Send a Letter | A button to the letter page. |
| Post on Social Media | A button to the Social Post Library. |
| Ask 3 Friends to Join You | A ready-to-send text, email and social post that link back to this page. |
| Extra Credit | One optional extra that changes every day. |
| Your Impact | The running total, a count by type, the streak, a row of the 10 days, and badges. |
| Share My Impact | A picture with the advocate's total that they can save or post. |
| Get a Daily Reminder | A calendar reminder that repeats every day through December 11. |
| Today's Talking Point | One new fact each day to mention on a call or add to a letter. |

Celebrations: every check-off gets confetti and a thank-you line. A new badge is
named in that line. Checking off the whole day opens a "You Finished Today's
Checklist!" pop-up.

After the deadline the checklist and the reminder go away. The page thanks the
advocate and keeps showing their totals.

## Limits Worth Knowing

- **The tally is self-reported.** A check mark means the advocate clicked a
  button. The page cannot tell whether a call or a letter happened. Use Quorum
  for real counts.
- **The tally lives in one browser.** It is saved on the advocate's own device.
  It does not follow them from a phone to a computer, it is lost if they clear
  their browser data, and private browsing does not keep it. Nobody at the
  Association can see it, and there is no total across advocates.
- **The page does not know who the advocate's Members of Congress are.** The
  call page and the Social Post Library do that. Here the call action shows 3
  check-offs (1 representative and 2 senators). Advocates in D.C. or a U.S.
  territory can switch to 1 with the link under the check-offs.
- **The reminder is a calendar event, not a notification from the page.** The
  advocate has to save it to their calendar. The page cannot send texts, emails
  or push notifications.
- **The brand typeface is not in the repository.** The page uses Arial until
  the Houschka Alt Pro files are added. See `assets/fonts/README.md`.

## Change the Words

Open `js/content.js`. Every heading, button label, step, thank-you line, badge
name, invitation and talking point is there, grouped by the part of the page it
appears in.

- `talkingPoints` has one entry per day. `day` is the date it shows. `say` is
  the sentence shown to the advocate. `source` is for staff and is not shown.
- `bonus` has one Extra Credit entry per day. `kind` decides which button it
  gets. The list of kinds is in the comment above it.
- In the invitations, `[LINK]` becomes the address of this page.
  `[First Name]`, `[Your Name]` and the "[Add a line...]" prompt are left for
  the advocate.

## Change the Dates and Links

Open `js/config.js`.

| Setting | What it controls |
| --- | --- |
| `deadline` | The moment the countdown reaches zero. Now the end of December 11, Eastern time. |
| `firstDay`, `lastDay` | The first and last days of the push. They set "Day 3 of 10", the row of days, and the last day of the reminder. |
| `callUrl`, `letterUrl`, `socialUrl` | Where the 3 main actions send the advocate. Set `letterUrl` or `socialUrl` to `''` to remove that action. |
| `videoUrl` | The video recording page. While it is `''`, the "Record a Short Video" extra credit is replaced by a different one. |
| `shareUrl` | The address advocates share. Leave it `''` to use the address the page is viewed at. |
| `findMembersUrl` | The lookup page linked from the 2 Extra Credit actions that send advocates to their Member's website. |
| `reminderHour`, `reminderMinute` | The time first suggested for the daily reminder. |

**If Congress moves its deadline**, change `deadline` and `lastDay`, then update
the dates written into `js/content.js` (search it for "December 11"). Talking
points and Extra Credit entries without a matching `day` are used in order, so
extra days are never empty.

## A Link for Checking a Day Ahead of Time

`?preview=2026-12-08` at the end of the page address shows that day's
checklist, talking point and Extra Credit without saving anything.

## Look at It on Your Own Computer

```bash
npm start
```

Then open http://localhost:8080.

## Tests

```bash
npm test
```

Checks the dates and countdown, the tally, streaks and badges, the calendar
reminder, and that every day of the push has a talking point and an Extra
Credit entry.

```bash
npm run test:e2e
```

Walks through the page in a real browser with the clock set to chosen days:
a first visit, a full day of check-offs, the reset at midnight, the last day,
and the minutes after the deadline. Needs [Playwright](https://playwright.dev),
which this project does not install.

## Where Things Are

```
index.html                 the page
css/app.css                layout and tool styles
css/aim-*.css, fonts.css   AIM design system (copied in)
js/config.js               dates, links and other settings
js/content.js              every word an advocate reads
js/app.js                  the page itself
js/lib/dates.js            days and the countdown
js/lib/progress.js         tally, streaks and badges
js/lib/checklist.js        the calls on the list and the invitations
js/lib/daily.js            which talking point and Extra Credit show today
js/lib/ics.js              the calendar reminder
js/lib/sharecard.js        the Share My Impact picture
scripts/serve.mjs          preview server for your own computer
tests/                     the checks described above
```
