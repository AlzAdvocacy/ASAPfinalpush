// The words advocates read. Edit them here; no other code needs to change.
//
// Rules of thumb for edits:
//   - Lines marked "said to an office" end up in the call script, so every
//     fact in them needs a source. The source is noted beside each one.
//   - [LINK] in a share message becomes the address of this page.
//   - [First Name] and [Your Name] are left for the advocate to fill in.

export const CONTENT = {
  // ------------------------------------------------------------- top of page
  heading: {
    project: 'ASAP Act Year-End Push',
    title: 'Your Daily Action Checklist',
    context: 'For advocates, every day through Friday, December 11',
  },

  // The line under the heading. The first entry whose daysLeft is at or above
  // the days left after today is used; "after" shows once the deadline passes.
  statusLines: [
    { daysLeft: 2, text: 'Congress has until December 11 to pass a funding bill, and the year-end package that comes with it is our best chance to get the ASAP Act signed into law this year.' },
    { daysLeft: 1, text: 'Tomorrow is the last day. The year-end package is our best chance to get the ASAP Act signed into law this year.' },
    { daysLeft: 0, text: 'Today is the last day. Make your calls as early in the day as you can.' },
  ],
  afterDeadline: {
    title: 'Thank You for Every Call, Letter + Post',
    text: 'The December 11 deadline has passed. Your advocacy staff partner will share what comes next for the ASAP Act.',
  },
  countdownLabel: 'Time left to get the ASAP Act into the year-end package',
  countdownNote: 'Friday, December 11 is when Congress needs to pass its funding bill. The clock counts down to the end of that day, Eastern time.',

  // ------------------------------------------------------------- checklist
  checklist: {
    title: 'Today’s Checklist',
    start: 'Pick any action to start. Each one takes a few minutes.',
    allDone: 'Everything is checked off for today. Come back tomorrow for a fresh list!',
    resets: 'Your checklist starts fresh every day at midnight. Your tally keeps counting.',
  },

  // The four actions on every day's list. "time" shows beside the title.
  actions: {
    call: {
      title: 'Call Your Members of Congress',
      time: '~2 minutes per call',
      why: 'A phone call is the most direct way to reach your Member’s office, and staff keep track of how many constituents call about each issue.',
      steps: [
        'Open the call page and enter your home address.',
        'The call page calls your phone and connects you to each office, with a script on screen.',
        'Share your name + town, then make the ask.',
      ],
      button: 'Open the Call Page',
      directTitle: 'Or Dial Each Office Yourself',
      directIntro: 'Tap a number to call, then read the script below.',
      switchboardIntro: 'Call the U.S. Capitol switchboard and ask for your Member’s office, then read the script below.',
      afterHours: 'Offices are closed right now. Leave the same message as a voicemail with your name + ZIP code.',
      scriptTitle: 'Call Script',
      storyLabel: 'Why this matters to you (1 sentence)',
      storyHint: 'Saved on this device only. It is added to your script and your invitations.',
      storyPlaceholder: 'My mom was diagnosed years after her first symptoms.',
      done: 'I Made This Call',
    },
    letter: {
      title: 'Send a Letter',
      time: '~1 minute',
      why: 'Even if you have sent one before, sending one today will help us get Congress’s attention.',
      steps: [
        'Open the letter page and fill in your details.',
        'Add a sentence or two about why this matters to you (Optional, and it makes your letter stand out).',
        'Click send.',
      ],
      button: 'Open the Letter Page',
      done: 'I Sent My Letter',
    },
    social: {
      title: 'Post on Social Media',
      time: '~3 minutes',
      why: 'Members of Congress and their staff watch what constituents post and tag them in.',
      steps: [
        'Open the Social Post Library and pick a post.',
        'Choose X, Facebook, LinkedIn, Instagram or Bluesky and follow the steps. Your Member of Congress is tagged for you.',
        'Pick a different post each day.',
      ],
      button: 'Open the Social Post Library',
      done: 'I Posted Today',
    },
    share: {
      title: 'Ask 3 Friends to Join You',
      time: '~3 minutes',
      why: 'Think friends, family, neighbors and coworkers. Send it one-on-one so it reads as a personal ask.',
      steps: [
        'Choose text, email or social below.',
        'Add a line about why this matters to you.',
        'Send it to 3 or more folks you know.',
      ],
      done: 'I Invited My Friends',
    },
  },

  // Ready-to-send invitations. Adapted from the approved call sprint copy.
  shareMessages: {
    text: 'Hi [First Name], I’m taking action every day to help get the ASAP Act into Congress’s year-end package, and I’m asking a few people I trust to do the same. [Add a line about why this matters to you.] This page walks you through it in a few minutes a day: [LINK] Will you join me?',
    emailSubject: 'A few minutes a day for families facing Alzheimer’s',
    email: 'Hi [First Name],\n\nI’ve been asking my Members of Congress to include the ASAP Act in the year-end package, and I’m hoping you’ll join me. [Add a line or two about why this matters to you.]\n\nThe ASAP Act would provide a pathway for Medicare to cover blood-based screening tests for Alzheimer’s. Congress is assembling its year-end legislative package right now, and this is our moment to make sure early detection is part of it.\n\nThis page has a short daily checklist with everything you need: [LINK]\n\nThank you,\n[Your Name]',
    social: 'I’m taking action every day to help get the ASAP Act into Congress’s year-end package. It would provide a pathway for Medicare to cover blood-based screening tests for Alzheimer’s. Will you join me? [LINK]',
  },

  // --------------------------------------------------------- talking points
  // One per day, said to an office as part of the call script. "day" is the
  // calendar day it shows; on any other day the list is used in order.
  talkingPoints: [
    { day: '2026-12-02', label: 'Voters are behind it', say: 'In a new bipartisan poll, 89% of midterm voters support the ASAP Act.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-03', label: 'A unanimous committee vote', say: 'In September, the House Ways and Means Committee approved the ASAP Act by a vote of 40 to 0.',
      source: 'Congress.gov, H.R. 6130, action of September 16, 2026' },
    { day: '2026-12-04', label: 'The gap in current law', say: 'Under current law, Medicare cannot cover any screening test for diseases that cause dementia. Only Congress can fix that.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-05', label: 'Support from both parties', say: 'More than half of the House and more than half of the Senate have signed on to the ASAP Act, from both parties.',
      source: 'Congress.gov on December 2, 2026: 246 of 435 in the House, 60 of 100 in the Senate, sponsors included. Recheck if members withdraw.' },
    { day: '2026-12-06', label: 'Voters want it done this year', say: 'In a new bipartisan poll, 70% of midterm voters say Congress should make passing the ASAP Act a priority before the year ends.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-07', label: 'Caregivers need time to plan', say: 'Nearly 13 million Americans provide unpaid care for people living with dementia. Early detection gives families time to plan together.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-08', label: 'Earlier is better', say: 'Blood tests can now detect Alzheimer’s before symptoms appear, and today’s treatments work best when started early.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-09', label: 'A mammogram moment', say: 'When Congress enabled Medicare coverage of routine mammograms, screening rates soared and breast cancer deaths dropped significantly. Alzheimer’s deserves that same moment.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-10', label: 'Most voters do not know', say: 'In a new poll, 85% of midterm voters did not know that Medicare cannot cover Alzheimer’s blood tests before symptoms appear.',
      source: 'ASAP Act social media post draft, November 2026' },
    { day: '2026-12-11', label: 'The clock runs out', say: 'If the ASAP Act is not in the year-end package, the bill expires when this Congress ends and the work starts over in January.',
      source: 'EoY Digital Outreach email copy, November 23, 2026' },
  ],
  talkingPointTitle: 'Today’s Talking Point',
  talkingPointHint: 'A new one every day, already added to your call script.',

  // ---------------------------------------------------------- extra credit
  // One optional extra per day. "kind" decides which button it shows:
  //   reminder  jumps to the daily reminder        card   opens the impact card
  //   invite    opens the invitation messages      video  opens CONFIG.videoUrl
  //   website   links to each member's website     x      links to each member on X
  //   story     jumps to the "why this matters" box
  // A "video" entry is skipped while CONFIG.videoUrl is empty, and the
  // fallback entry takes its place.
  bonusTitle: 'Extra Credit',
  bonusDone: 'I Did This',
  bonus: [
    { day: '2026-12-02', kind: 'reminder', title: 'Add a Daily Reminder', time: '~1 minute',
      steps: ['Add a reminder to your calendar so this checklist finds you every day through December 11.'] },
    { day: '2026-12-03', kind: 'video', title: 'Record a Short Video', time: '~5 minutes',
      steps: ['Start with your name + town.', 'Share why the ASAP Act matters to you.', 'Close by making the ask! (Exact language is in the script on the video page)'],
      fallback: { kind: 'x', title: 'Comment on Your Member’s Latest Post', time: '~2 minutes',
        steps: ['Find your Member of Congress on social media.', 'Reply to their most recent post and ask them to include the ASAP Act in the year-end package.'] } },
    { day: '2026-12-04', kind: 'card', title: 'Share Your Impact Card', time: '~2 minutes',
      steps: ['Save the card that shows how many actions you’ve taken.', 'Post it or text it to a friend with a link to this page.'] },
    { day: '2026-12-05', kind: 'invite', title: 'Post This Page in a Group Chat', time: '~2 minutes',
      steps: ['Pick a group that knows you: family, your Walk team, a book club or a faith group.', 'Send the invitation with a line about why this matters to you.'] },
    { day: '2026-12-06', kind: 'story', title: 'Write Down Your Story', time: '~3 minutes',
      steps: ['Write 1 sentence about why the ASAP Act matters to you.', 'Save it in the call action so it is in your script for tomorrow’s calls.'] },
    { day: '2026-12-07', kind: 'website', title: 'Call Your Member’s Local Office', time: '~3 minutes',
      steps: ['Find the local office number on your Member’s website.', 'Call and read the same script you use for the Washington office.'] },
    { day: '2026-12-08', kind: 'x', title: 'Comment on Your Member’s Latest Post', time: '~2 minutes',
      steps: ['Find your Member of Congress on social media.', 'Reply to their most recent post and ask them to include the ASAP Act in the year-end package.'] },
    { day: '2026-12-09', kind: 'invite', title: 'Ask Someone in Another State', time: '~2 minutes',
      steps: ['Think of a friend or relative who lives in a different state.', 'Send them the invitation. Their Members of Congress hear from them, not from you.'] },
    { day: '2026-12-10', kind: 'website', title: 'Send a Note Through Your Member’s Website', time: '~4 minutes',
      steps: ['Open the contact form on your Member’s website.', 'Paste your call script and add your own story.'] },
    { day: '2026-12-11', kind: 'invite', title: 'Send 1 Last Round of Invitations', time: '~3 minutes',
      steps: ['Text the invitation to 3 more folks before the day ends.'] },
  ],

  // ------------------------------------------------------------ celebrations
  // Shown for a few seconds after an action is checked off.
  cheers: {
    call: ['Call made. Thank you for picking up the phone!', 'That’s another call on the count for the ASAP Act.', 'Call made. That office heard from a constituent today.'],
    letter: ['Letter sent. Thank you!', 'Your letter is on its way to Congress.'],
    social: ['Posted. Thank you for speaking up!', 'Your post is out there for your Member of Congress to see.'],
    share: ['Invitations sent. Thank you for bringing folks along!', 'More voices are on the way because of you.'],
    bonus: ['Extra credit earned. Thank you!', 'Above and beyond. Thank you!'],
  },
  nextUp: 'Next: ',
  callsLeft: (n) => (n === 1 ? '1 more call to go.' : `${n} more calls to go.`),
  undone: 'Check removed.',
  dayComplete: {
    title: 'You Finished Today’s Checklist!',
    text: 'That is every action on today’s list. Come back tomorrow for a fresh one.',
    primary: 'Add a Daily Reminder',
    secondary: 'Share My Impact',
  },
  newBadge: 'New badge: ',
  newDay: 'It’s a new day. Your checklist is fresh and ready.',

  // ---------------------------------------------------------------- impact
  impact: {
    title: 'Your Impact',
    totalLabel: (n) => (n === 1 ? 'action taken' : 'actions taken'),
    empty: 'Your tally starts with your first action.',
    types: { call: 'Calls', letter: 'Letters', social: 'Posts', share: 'Invitations', bonus: 'Extra credit' },
    daysTitle: 'Your Days',
    streakNone: 'Take 1 action today to start a streak.',
    streakKeep: (n) => `You’re on a ${n}-day streak. Take 1 action today to keep it going.`,
    streakBest: (n) => (n === 1 ? 'You took action on 1 day.' : `Your longest streak: ${n} days in a row.`),
    streakOn: (n) => (n === 1 ? 'Day 1 of your streak. Come back tomorrow to make it 2.' : `${n} days in a row.`),
    yesterday: (n) => `Yesterday you took ${n} ${n === 1 ? 'action' : 'actions'}.`,
    badgesTitle: 'Badges',
    cardButton: 'Share My Impact',
    note: 'Your tally is your own record of what you checked off. It is saved on this device only.',
  },

  badges: {
    'first-step': { name: 'First Step', how: 'Take your first action.' },
    'triple-play': { name: 'Triple Play', how: 'Call, write + post in 1 day.' },
    'perfect-day': { name: 'Perfect Day', how: 'Check off every action in 1 day.' },
    'streak-3': { name: '3 Days Running', how: 'Take action 3 days in a row.' },
    'streak-5': { name: '5 Days Running', how: 'Take action 5 days in a row.' },
    'streak-7': { name: '7 Days Running', how: 'Take action 7 days in a row.' },
    'calls-10': { name: '10 Calls', how: 'Make 10 calls.' },
    recruiter: { name: 'Recruiter', how: 'Send invitations on 3 different days.' },
    'total-10': { name: '10 Actions', how: 'Take 10 actions.' },
    'total-25': { name: '25 Actions', how: 'Take 25 actions.' },
    'total-50': { name: '50 Actions', how: 'Take 50 actions.' },
  },

  // The picture an advocate can save and post.
  card: {
    title: 'Share My Impact',
    intro: 'Save this card and post it, or text it to a friend with a link to this page.',
    lineBefore: 'I’ve taken',
    lineAfter: (n) => (n === 1 ? 'action' : 'actions'),
    lineEnd: 'to get the ASAP Act into Congress’s year-end package.',
    lineZero: 'I’m taking action every day to get the ASAP Act into Congress’s year-end package.',
    callToAction: 'Join me.',
    save: 'Save the Card',
    share: 'Share the Card',
    copy: 'Copy a Message to Go With It',
    message: (n, link) => (n > 0
      ? `I’ve taken ${n} ${n === 1 ? 'action' : 'actions'} to help get the ASAP Act into Congress’s year-end package. Join me: ${link}`
      : `I’m taking action every day to help get the ASAP Act into Congress’s year-end package. Join me: ${link}`),
    alt: (n) => (n > 0
      ? `Purple card that reads: I’ve taken ${n} ${n === 1 ? 'action' : 'actions'} to get the ASAP Act into Congress’s year-end package. Join me.`
      : 'Purple card that reads: I’m taking action every day to get the ASAP Act into Congress’s year-end package. Join me.'),
  },

  // ------------------------------------------------------------- your members
  members: {
    title: 'Find Your Members of Congress',
    intro: 'Enter your ZIP code to see who you’re calling, with their office numbers and a script written for each one.',
    label: 'Your ZIP code',
    button: 'Find My Members',
    change: 'Change ZIP Code',
    notFound: 'We couldn’t find that ZIP code. You can still make your calls: the call page finds your Members of Congress from your home address.',
    choose: 'This ZIP code covers more than 1 congressional district. Choose your representative:',
    unsure: 'Not sure? Look it up at house.gov',
    vacant: 'Your House seat is vacant right now, so your calls go to your senators.',
    noSenators: 'Your area has no senators, so you have 1 call to make.',
    error: 'We couldn’t load the list of Members of Congress. You can still use the call page.',
    privacy: 'Your ZIP code is matched on your own device and is never sent to us.',
  },

  // ---------------------------------------------------------------- reminder
  reminder: {
    title: 'Get a Daily Reminder',
    intro: 'Add a reminder to your calendar and this checklist will find you every day through December 11.',
    timeLabel: 'Remind me at',
    apple: 'Add to Apple Calendar or Outlook',
    google: 'Add to Google Calendar',
    eventTitle: 'Take action for the ASAP Act',
    eventDescription: 'Open your daily checklist and take today’s actions to help get the ASAP Act into the year-end package.',
    over: 'The push ends December 11, so there are no more days to remind you about.',
  },

  // ------------------------------------------------------------- why it matters
  about: {
    title: 'What the ASAP Act Does',
    points: [
      'A simple blood test can now detect Alzheimer’s before symptoms appear.',
      'Under current law, Medicare can’t cover any screening test for diseases that cause dementia.',
      'The ASAP Act would create a path for Medicare to cover these tests, so families get more time to plan.',
      'If it isn’t in the year-end package, the bill expires when this Congress ends and we start over in January.',
    ],
  },

  footer: {
    privacy: 'Your checklist, tally, story and ZIP code are saved only on this device. Nothing you enter here is sent to us.',
    data: 'Office phone numbers come from public records of the U.S. Congress and can change.',
    help: 'For help with what to say, reach out to your advocacy staff partner.',
  },
};
