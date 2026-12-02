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

1. **Confirm the 3 action links** in `js/config.js`. They could not be opened
   from where this tool was built, so they are best guesses:
   - `callUrl` is set to `https://alzimpact.org/ASAP`
   - `letterUrl` is set to `https://alzimpact.org/ASAP_Act`
   - `socialUrl` is set to `https://alzadvocacy.github.io/ASAPsocials/`
2. **Send the words for review.** Everything an advocate reads is in
   `js/content.js`. The call script and the 10 daily talking points are said to
   congressional offices, so they need the same review as any other script.
   Each talking point lists its source beside it.
3. **Confirm the Senate leaders** in `data/campaign.json`. The 6 House leaders
   come from the November post draft. The 4 Senate entries (Majority Leader,
   Democratic Leader, Finance Committee Chair and Ranking Member) were added
   when the tool was built and are not from a campaign document.
4. **Turn on GitHub Pages** (next section), then open the page on a phone and a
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
| Call Your Members of Congress | A button to the call page, plus each office's Washington number, a script written for that office, and one check-off per call. |
| Send a Letter | A button to the letter page. |
| Post on Social Media | A button to the Social Post Library, with the advocate's ZIP code passed along. |
| Ask 3 Friends to Join You | A ready-to-send text, email and social post that link back to this page. |
| Extra Credit | One optional extra that changes every day. |
| Your Impact | The running total, a count by type, the streak, a row of the 10 days, and badges. |
| Share My Impact | A picture with the advocate's total that they can save or post. |
| Get a Daily Reminder | A calendar reminder that repeats every day through December 11. |
| Today's Talking Point | One new fact each day, also placed in the call script. |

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
- **Calls dialed from the office numbers are not counted in Quorum.** Only calls
  made through the call page are. The call page button is first and larger for
  that reason. To show the call page only, remove the office numbers from the
  call action in `js/app.js`, or ask for that change.
- **"Offices are closed right now" is a rule of thumb.** The note shows outside
  9 a.m. to 6 p.m. Eastern on weekdays. It does not know about holidays or an
  office that keeps other hours.
- **ZIP codes are not exact.** About 1 in 5 ZIP codes cover more than one
  congressional district, and those advocates choose their representative from
  a short list. PO box ZIP codes may not be found. The call page looks members
  up by street address, so it is right even when this page is unsure.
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
  the sentence added to the call script. `source` is for staff and is not shown.
- `bonus` has one Extra Credit entry per day. `kind` decides which button it
  gets. The list of kinds is in the comment above it.
- In the invitations, `[LINK]` becomes the address of this page.
  `[First Name]` and `[Your Name]` are left for the advocate.
- The call script itself is assembled in `js/lib/script.js`, because it changes
  with who is being called.

## Change the Dates and Links

Open `js/config.js`.

| Setting | What it controls |
| --- | --- |
| `deadline` | The moment the countdown reaches zero. Now the end of December 11, Eastern time. |
| `firstDay`, `lastDay` | The first and last days of the push. They set "Day 3 of 10", the row of days, and the last day of the reminder. |
| `callUrl`, `letterUrl`, `socialUrl` | Where the 3 main actions send the advocate. Set one to `''` to remove that action. With no `callUrl`, the call action shows office numbers only. |
| `videoUrl` | The video recording page. While it is `''`, the "Record a Short Video" extra credit is replaced by a different one. |
| `shareUrl` | The address advocates share. Leave it `''` to use the address the page is viewed at. |
| `switchboard` | The U.S. Capitol switchboard number shown before a ZIP code is entered. |
| `reminderHour`, `reminderMinute` | The time first suggested for the daily reminder. |

**If Congress moves its deadline**, change `deadline` and `lastDay`, then update
the dates written into `js/content.js` (search it for "December 11"). Talking
points and Extra Credit entries without a matching `day` are used in order, so
extra days are never empty.

## How the Call Script Is Written

The script changes with the member being called. The rules are in
`data/campaign.json`.

| The member is | The script says |
| --- | --- |
| One of the leaders listed under `leaders` | "I am calling to ask [title and last name] to include the ASAP Act in the year-end package." |
| Anyone else | "I am calling to ask [title and last name] to encourage leadership to include the ASAP Act in the year-end package." |
| On the `supporters` list for their chamber | Adds "Please thank [title and last name] for supporting the bill." |
| Not known yet (no ZIP code) | "I am calling to ask my Member of Congress to encourage leadership to include the ASAP Act in the year-end package." |

The script names H.R. 6130 for House members and S. 3267 for senators, adds the
day's talking point, and ends with the advocate's own sentence if they saved one.

**Update `supporters` when a member signs on**, and change `asOf`. The lists
were taken from Congress.gov on December 2, 2026: the sponsor and 245
cosponsors of H.R. 6130, and the sponsor and 59 cosponsors of S. 3267.

## Links You Can Use in Emails and Texts

- `?zip=60614` fills in the ZIP code, so a mail-merge field can skip that step.
- `?preview=2026-12-08` shows that day's checklist, talking point and Extra
  Credit without saving anything. Use it to check a day before it arrives. It
  can be combined with a ZIP code: `?preview=2026-12-08&zip=60614`.

## Member and ZIP Code Data

| File | What it holds | Source |
| --- | --- | --- |
| `data/members.json` | Current members with their Washington office phone, website and X handle | [unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators), a volunteer-maintained public domain dataset |
| `data/zips/0.json` to `9.json` | ZIP code to congressional district | [us-zipcodes-congress](https://github.com/OpenSourceActivismTech/us-zipcodes-congress) `zccd.csv`, built from U.S. Census files for the 119th Congress |
| `data/handle-overrides.json` | Staff corrections to names and X handles | You |
| `data/campaign.json` | ASAP Act sponsors and cosponsors in each chamber, and the leaders | Congress.gov and the November 2026 post draft, kept up to date by you |

The member data was built on December 2, 2026. Things to know about it:

- **All 539 members have a phone number on file.** Nobody has called each
  number to confirm it.
- **One name was corrected by hand.** The public file lists the new member for
  Oklahoma's 1st District (sworn in November 30, 2026) with the first and last
  name Mark Tedford but the display name of the previous holder. The correction
  is in `data/handle-overrides.json`. Confirm it, and remove it once the public
  file is fixed.
- **2 House seats were vacant** (FL-20 and TX-23). Advocates there see their
  senators only.
- **A new Congress starts in January 2027.** This tool is built for the push
  that ends December 11 and would need new data after that.

Refresh the data (needs [Node.js](https://nodejs.org) 20 or newer):

```bash
npm run build:data
```

## Look at It on Your Own Computer

```bash
npm start
```

Then open http://localhost:8080.

## Tests

```bash
npm test
```

Checks the dates and countdown, the tally, streaks and badges, the call script
for each kind of member, the calendar reminder, and that every day of the push
has a talking point and an Extra Credit entry.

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
js/lib/script.js           who to call and the call script
js/lib/daily.js            which talking point and Extra Credit show today
js/lib/ics.js              the calendar reminder
js/lib/sharecard.js        the Share My Impact picture
js/lib/members.js          ZIP code to Members of Congress
data/                      members, ZIP codes and campaign lists
scripts/build-data.mjs     rebuilds the member and ZIP code data
scripts/serve.mjs          preview server for your own computer
tests/                     the checks described above
```
