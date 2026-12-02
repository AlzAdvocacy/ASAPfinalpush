// Settings for the tool. Edit these values; no other code needs to change.
// The words advocates read live in js/content.js.

export const CONFIG = {
  // ---------------------------------------------------------------- dates
  // The moment the countdown reaches zero: the end of the day on Friday,
  // December 11, in Washington (Eastern time). If Congress moves its deadline,
  // change this line and lastDay below, and the whole page follows.
  deadline: '2026-12-12T00:00:00-05:00',

  // The first and last days of the push, as YYYY-MM-DD. They set the row of
  // days in "Your Impact" and the "Day 3 of 10" label.
  firstDay: '2026-12-02',
  lastDay: '2026-12-11',

  // ---------------------------------------------------------------- links
  // Where each action sends the advocate. Leave letterUrl or socialUrl as ''
  // to take that action off the list.

  // The Association's call page in Quorum: it looks up the advocate's Members
  // of Congress, connects them to each office and shows the script.
  callUrl: 'https://alz-action.quorum.us/CallASAP/',

  // The Association's letter page for the ASAP Act.
  letterUrl: 'https://alzimpact.org/ASAP_Act',

  // The AIM Social Post Library.
  socialUrl: 'https://alzadvocacy.github.io/ASAPsocials/',

  // The page where advocates record a short video for their Member of
  // Congress. While this is '', the video action is not offered.
  videoUrl: '',

  // The address advocates share with friends. Leave as '' to use the address
  // the page is being viewed at.
  shareUrl: '',

  // A page where advocates can look up their Members of Congress and their
  // websites. Used by two of the Extra Credit actions. Leave as '' for no button.
  findMembersUrl: 'https://www.congress.gov/members/find-your-member',

  // ------------------------------------------------------------- reminder
  // The time of day suggested for the daily calendar reminder (24-hour clock).
  reminderHour: 9,
  reminderMinute: 0,
};
