// Checks for the parts of the tool that work things out: days, the tally,
// streaks, badges, the call script and the calendar reminder.
// Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  dayKey, isDayKey, addDays, daysBetween, dayRange, countdown, countdownWords, campaignDay, officesOpen,
} from '../js/lib/dates.js';
import {
  emptyState, sanitize, setDone, isDone, doneOn, tally, streak, badges, newBadges, typeOf,
} from '../js/lib/progress.js';
import { callSlots, callScript, isSupporter, leaderRole, formatPhone, telLink, fillTemplate, shortName } from '../js/lib/script.js';
import { pickForDay, bonusForDay, statusLine } from '../js/lib/daily.js';
import { firstReminderDay, buildIcs, googleCalendarUrl } from '../js/lib/ics.js';
import { parseDistricts, delegationFor } from '../js/lib/members.js';
import { CONFIG } from '../js/config.js';
import { CONTENT } from '../js/content.js';

const json = async (file) => JSON.parse(await readFile(new URL(`../${file}`, import.meta.url), 'utf8'));
const members = await json('data/members.json');
const campaign = await json('data/campaign.json');

const CHECKLIST = ['call-rep', 'call-sen1', 'call-sen2', 'letter', 'social', 'share', 'bonus'];
const checkAll = (state, day, ids) => ids.reduce((s, id) => setDone(s, day, id, true, { now: 1, checklist: CHECKLIST }), state);

// ------------------------------------------------------------------ days

test('a day key is the local calendar day', () => {
  assert.equal(dayKey(new Date(2026, 11, 2, 23, 59)), '2026-12-02');
  assert.equal(dayKey(new Date(2026, 11, 3, 0, 0)), '2026-12-03');
  assert.ok(isDayKey('2026-12-11'));
  assert.ok(!isDayKey('2026-13-01'));
  assert.ok(!isDayKey('2026-02-30'));
  assert.ok(!isDayKey('tomorrow'));
});

test('days add and subtract across months and years', () => {
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
  assert.equal(daysBetween('2026-12-02', '2026-12-11'), 9);
  assert.equal(daysBetween('2026-12-11', '2026-12-02'), -9);
  assert.equal(dayRange(CONFIG.firstDay, CONFIG.lastDay).length, 10);
});

test('the countdown splits the time left and stops at zero', () => {
  const deadline = new Date(CONFIG.deadline).getTime();
  const parts = countdown(deadline - ((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000), deadline);
  assert.deepEqual([parts.days, parts.hours, parts.minutes, parts.seconds, parts.done], [2, 3, 4, 5, false]);
  assert.equal(countdownWords(parts), '2 days, 3 hours and 4 minutes');
  const late = countdown(deadline + 5000, deadline);
  assert.deepEqual([late.days, late.hours, late.minutes, late.seconds, late.done], [0, 0, 0, 0, true]);
  assert.equal(countdownWords({ days: 0, hours: 0, minutes: 1 }), '1 minute');
});

test('the deadline is the end of December 11 in Washington', () => {
  assert.equal(new Date(CONFIG.deadline).toISOString(), '2026-12-12T05:00:00.000Z');
  assert.equal(CONFIG.lastDay, '2026-12-11');
});

test('the push is numbered from its first day to its last', () => {
  assert.deepEqual(campaignDay('2026-12-02', CONFIG.firstDay, CONFIG.lastDay), { number: 1, total: 10, daysLeft: 9, phase: 'during' });
  assert.deepEqual(campaignDay('2026-12-11', CONFIG.firstDay, CONFIG.lastDay), { number: 10, total: 10, daysLeft: 0, phase: 'during' });
  assert.equal(campaignDay('2026-12-12', CONFIG.firstDay, CONFIG.lastDay).phase, 'after');
  assert.equal(campaignDay('2026-12-01', CONFIG.firstDay, CONFIG.lastDay).phase, 'before');
});

test('offices count as open on weekdays from 9 to 6 Eastern', () => {
  assert.equal(officesOpen(new Date('2026-12-07T14:00:00-05:00')), true);
  assert.equal(officesOpen(new Date('2026-12-07T08:59:00-05:00')), false);
  assert.equal(officesOpen(new Date('2026-12-07T18:00:00-05:00')), false);
  assert.equal(officesOpen(new Date('2026-12-05T12:00:00-05:00')), false); // Saturday
});

// ------------------------------------------------------- tally and streaks

test('checking an action off counts once and can be undone', () => {
  let state = setDone(emptyState(), '2026-12-02', 'letter', true, { now: 5, checklist: CHECKLIST });
  state = setDone(state, '2026-12-02', 'letter', true, { now: 9, checklist: CHECKLIST });
  assert.ok(isDone(state, '2026-12-02', 'letter'));
  assert.equal(tally(state).total, 1);
  assert.equal(state.days['2026-12-02'].done.letter, 5);
  state = setDone(state, '2026-12-02', 'letter', false, { checklist: CHECKLIST });
  assert.equal(tally(state).total, 0);
  assert.deepEqual(state.days, {});
});

test('each day has its own checklist and the tally keeps running', () => {
  let state = checkAll(emptyState(), '2026-12-02', ['call-rep', 'call-sen1', 'letter']);
  assert.deepEqual(doneOn(state, '2026-12-03'), []);
  state = checkAll(state, '2026-12-03', ['call-rep', 'social', 'share', 'bonus']);
  const { total, byType, activeDays } = tally(state);
  assert.equal(total, 7);
  assert.deepEqual(byType, { call: 3, letter: 1, social: 1, share: 1, bonus: 1 });
  assert.equal(activeDays, 2);
  assert.equal(typeOf('call-sen2'), 'call');
});

test('a streak counts days in a row and can still be kept going today', () => {
  let state = checkAll(emptyState(), '2026-12-02', ['letter']);
  state = checkAll(state, '2026-12-03', ['letter']);
  state = checkAll(state, '2026-12-04', ['letter']);
  assert.deepEqual(streak(state, '2026-12-04'), { current: 3, best: 3, doneToday: true });
  assert.deepEqual(streak(state, '2026-12-05'), { current: 3, best: 3, doneToday: false });
  assert.deepEqual(streak(state, '2026-12-06'), { current: 0, best: 3, doneToday: false });
  state = checkAll(state, '2026-12-06', ['letter']);
  assert.deepEqual(streak(state, '2026-12-06'), { current: 1, best: 3, doneToday: true });
  assert.deepEqual(streak(emptyState(), '2026-12-06'), { current: 0, best: 0, doneToday: false });
});

test('a perfect day needs every action on that day\'s list', () => {
  let state = checkAll(emptyState(), '2026-12-02', CHECKLIST.slice(0, 6));
  assert.equal(state.days['2026-12-02'].perfect, false);
  state = setDone(state, '2026-12-02', 'bonus', true, { checklist: CHECKLIST });
  assert.equal(state.days['2026-12-02'].perfect, true);
  state = setDone(state, '2026-12-02', 'bonus', false, { checklist: CHECKLIST });
  assert.equal(state.days['2026-12-02'].perfect, false);
});

test('badges are earned from the record', () => {
  const earned = (state, day) => badges(state, day).filter((b) => b.earned).map((b) => b.id);
  assert.deepEqual(earned(emptyState(), '2026-12-02'), []);
  let state = checkAll(emptyState(), '2026-12-02', ['call-rep']);
  assert.deepEqual(earned(state, '2026-12-02'), ['first-step']);
  const before = state;
  state = checkAll(state, '2026-12-02', ['letter', 'social']);
  assert.deepEqual(newBadges(before, state, '2026-12-02'), ['triple-play']);
  state = checkAll(state, '2026-12-02', CHECKLIST);
  assert.ok(earned(state, '2026-12-02').includes('perfect-day'));
  for (const day of ['2026-12-03', '2026-12-04']) state = checkAll(state, day, CHECKLIST);
  const all = earned(state, '2026-12-04');
  for (const id of ['streak-3', 'recruiter', 'total-10']) assert.ok(all.includes(id), id);
  assert.ok(!all.includes('streak-5'));
  assert.ok(!all.includes('calls-10'));
  state = checkAll(state, '2026-12-05', ['call-rep']);
  assert.ok(earned(state, '2026-12-05').includes('calls-10'));
  // Every badge has a name and directions in the content file.
  for (const badge of badges(state, '2026-12-05')) assert.ok(CONTENT.badges[badge.id]?.name, badge.id);
});

test('a damaged saved record is cleaned up, not trusted', () => {
  assert.deepEqual(sanitize(null), emptyState());
  assert.deepEqual(sanitize('nonsense'), emptyState());
  const cleaned = sanitize({ days: {
    '2026-12-02': { done: { letter: 12, '<script>': 1, mystery: 3, 'call-rep': 'yes' }, perfect: 'true' },
    'not-a-day': { done: { letter: 1 } },
    '2026-12-03': { done: {} },
  } });
  assert.deepEqual(cleaned, { v: 1, days: { '2026-12-02': { done: { letter: 12 }, perfect: false } } });
});

// ------------------------------------------------------------ call script

const il5 = delegationFor(members, 'IL', '5');
const text = (lines) => lines.map((line) => line.text).join(' ');

test('without a ZIP code there are 3 unnamed calls', () => {
  assert.deepEqual(callSlots(null).map((slot) => slot.id), ['call-rep', 'call-sen1', 'call-sen2']);
  const script = text(callScript({ campaign, talkingPoint: 'A point.' }));
  assert.match(script, /ask my Member of Congress to encourage leadership to include the ASAP Act in the year-end package/);
  assert.match(script, /A point\./);
  assert.match(script, /\[Add one sentence about why this matters to you\.\]/);
});

test('with a ZIP code the calls are named and the script names the bill for that chamber', () => {
  const slots = callSlots(il5);
  assert.equal(slots.length, 3);
  assert.equal(slots[0].member.chamber, 'house');
  const house = text(callScript({ member: slots[0].member, campaign }));
  assert.match(house, new RegExp(`ask ${shortName(slots[0].member)} to encourage leadership to include the ASAP Act, H\\.R\\. 6130, in the year-end package`));
  const senate = text(callScript({ member: slots[1].member, campaign }));
  assert.match(senate, /the ASAP Act, S\. 3267,/);
  assert.ok(!/Rep\./.test(house + senate), 'titles are spelled out');
});

test('supporters are thanked and leaders are asked directly', () => {
  const find = (id) => Object.values(members.states).flatMap((st) => [...st.sen, ...Object.values(st.rep)]).find((m) => m.id === id);
  const sponsor = find('B001260'); // sponsor of H.R. 6130
  assert.ok(isSupporter(sponsor, campaign));
  assert.match(text(callScript({ member: sponsor, campaign })), /Please thank Representative Buchanan for supporting the bill\./);

  const speaker = find('J000299');
  assert.equal(leaderRole(speaker, campaign).role, 'Speaker of the House');
  const direct = text(callScript({ member: speaker, campaign }));
  assert.match(direct, /ask Representative Johnson to include the ASAP Act, H\.R\. 6130, in the year-end package/);
  assert.ok(!/encourage leadership/.test(direct));

  // A House cosponsor who has since moved to the Senate is judged by the Senate list.
  const moved = find('H001082');
  assert.equal(moved.chamber, 'senate');
  assert.equal(isSupporter(moved, campaign), campaign.supporters.senate.includes('H001082'));
});

test('the advocate\'s own sentence replaces the placeholder', () => {
  const script = text(callScript({ member: il5.rep, campaign, story: '  My mom was diagnosed late. ' }));
  assert.match(script, /My mom was diagnosed late\./);
  assert.ok(!script.includes('[Add one sentence'));
  const message = fillTemplate(CONTENT.shareMessages.text, { link: 'https://example.org/', story: 'My mom was diagnosed late.' });
  assert.ok(message.includes('https://example.org/'));
  assert.ok(message.includes('My mom was diagnosed late.'));
  assert.ok(!message.includes('[LINK]') && !message.includes('[Add a line'));
  assert.ok(fillTemplate(CONTENT.shareMessages.email, { link: 'x' }).includes('[Add a line or two about why this matters to you.]'));
});

test('phone numbers are shown and dialed in the usual U.S. way', () => {
  assert.equal(formatPhone('202-224-3121'), '(202) 224-3121');
  assert.equal(telLink('202-224-3121'), 'tel:+12022243121');
  assert.equal(telLink('nope'), '');
  assert.equal(telLink(CONFIG.switchboard), 'tel:+12022243121');
});

test('areas with no senators or a vacant House seat get a shorter list', () => {
  const dc = delegationFor(members, 'DC', '0');
  assert.deepEqual(callSlots(dc).map((slot) => slot.id), ['call-rep']);
  assert.equal(callSlots(dc)[0].member.title, 'Delegate');
  const [state, district] = [members.vacant[0].slice(0, 2), members.vacant[0].slice(2)];
  const vacant = delegationFor(members, state, district);
  assert.deepEqual(callSlots(vacant).map((slot) => slot.id), ['call-sen1', 'call-sen2']);
});

// ----------------------------------------------------------------- data

test('every member has a chamber, a spelled-out title and a usable phone number', () => {
  const all = Object.values(members.states).flatMap((st) => [...st.sen, ...Object.values(st.rep)]);
  assert.ok(all.length > 520);
  for (const m of all) {
    assert.ok(['house', 'senate'].includes(m.chamber), m.id);
    assert.ok(['Senator', 'Representative', 'Delegate', 'Resident Commissioner'].includes(m.title), m.id);
    assert.ok(telLink(m.phone), `${m.id} phone`);
    if (m.url) assert.match(m.url, /^https:\/\/[a-z0-9.-]+\.(house|senate)\.gov/);
    if (m.x) assert.match(m.x, /^[A-Za-z0-9_]{1,15}$/);
  }
});

test('the campaign lists point at real members', () => {
  const ids = new Set(Object.values(members.states).flatMap((st) => [...st.sen, ...Object.values(st.rep)]).map((m) => m.id));
  for (const leader of campaign.leaders) assert.ok(ids.has(leader.id), `${leader.name} is a current member`);
  assert.ok(campaign.supporters.house.length > 200);
  assert.ok(campaign.supporters.senate.length > 50);
  assert.equal(new Set(campaign.supporters.house).size, campaign.supporters.house.length);
});

test('a ZIP code leads to its districts', async () => {
  const alaska = await json('data/zips/9.json');
  assert.deepEqual(parseDistricts(alaska['99501']), [{ state: 'AK', district: '0' }]);
  // Some ZIP codes cover more than one district, and the advocate chooses.
  const chicago = parseDistricts((await json('data/zips/6.json'))['60614']);
  assert.ok(chicago.length > 1);
  assert.ok(chicago.some(({ state, district }) => state === 'IL' && district === '5'));
  assert.deepEqual(parseDistricts(undefined), []);
});

// ------------------------------------------------------ daily content

test('every day of the push has its own talking point and extra credit', () => {
  const days = dayRange(CONFIG.firstDay, CONFIG.lastDay);
  const points = days.map((day) => pickForDay(CONTENT.talkingPoints, day, CONFIG.firstDay));
  assert.equal(new Set(points.map((p) => p.say)).size, days.length);
  for (const [i, day] of days.entries()) {
    assert.equal(points[i].day, day);
    assert.ok(points[i].source, `talking point for ${day} names its source`);
    const extra = bonusForDay(CONTENT.bonus, day, CONFIG.firstDay, { videoUrl: '' });
    assert.ok(extra && extra.title && extra.steps.length, `extra credit for ${day}`);
    assert.notEqual(extra.kind, 'video');
  }
  // Outside the dated days the lists repeat in order instead of running out.
  assert.equal(pickForDay(CONTENT.talkingPoints, '2026-12-12', CONFIG.firstDay), CONTENT.talkingPoints[0]);
  assert.equal(pickForDay(CONTENT.talkingPoints, '2026-12-01', CONFIG.firstDay), CONTENT.talkingPoints[9]);
});

test('the video extra credit shows only when there is a video page', () => {
  const day = CONTENT.bonus.find((entry) => entry.kind === 'video').day;
  assert.equal(bonusForDay(CONTENT.bonus, day, CONFIG.firstDay, { videoUrl: 'https://example.org/video' }).kind, 'video');
  assert.notEqual(bonusForDay(CONTENT.bonus, day, CONFIG.firstDay, { videoUrl: '' }).kind, 'video');
});

test('the line under the heading changes as the deadline nears', () => {
  const lines = CONTENT.statusLines;
  assert.match(statusLine(lines, 9), /Congress has until December 11/);
  assert.match(statusLine(lines, 2), /Congress has until December 11/);
  assert.match(statusLine(lines, 1), /^Tomorrow is the last day/);
  assert.match(statusLine(lines, 0), /^Today is the last day/);
});

test('the words follow the house rules: no em dashes, no emoji, no "Rep."', async () => {
  const files = ['js/content.js', 'js/lib/script.js', 'index.html', 'README.md'];
  for (const file of files) {
    const body = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.ok(!/[\u2013\u2014]/.test(body), `${file} has an en or em dash`);
    assert.ok(!/\p{Extended_Pictographic}/u.test(body.replace(/[\u00a9\u00ae\u2122]/g, '')), `${file} has an emoji`);
  }
  const words = await readFile(new URL('../js/content.js', import.meta.url), 'utf8');
  assert.ok(!/\bRep\./.test(words));
});

// ------------------------------------------------------------- reminder

test('the reminder starts today if the time is still ahead, tomorrow if not', () => {
  const at = (h, m) => new Date(2026, 11, 5, h, m);
  const base = { today: '2026-12-05', lastDay: '2026-12-11', hour: 9, minute: 0 };
  assert.equal(firstReminderDay({ ...base, now: at(8, 30) }), '2026-12-05');
  assert.equal(firstReminderDay({ ...base, now: at(9, 0) }), '2026-12-06');
  assert.equal(firstReminderDay({ ...base, today: '2026-12-11', now: new Date(2026, 11, 11, 8, 0) }), '2026-12-11');
  assert.equal(firstReminderDay({ ...base, today: '2026-12-11', now: new Date(2026, 11, 11, 10, 0) }), null);
});

test('the calendar file repeats daily through the last day', () => {
  const details = {
    firstDay: '2026-12-05', lastDay: '2026-12-11', hour: 9, minute: 50,
    title: 'Take action, today', description: 'Line one\nLine two; with a very long sentence that goes past the seventy-five byte limit for calendar files.',
    url: 'https://example.org/push/',
  };
  const ics = buildIcs(details);
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nEND:VCALENDAR\r\n$/);
  assert.match(ics, /DTSTART:20261205T095000\r\n/);
  assert.match(ics, /DTEND:20261205T100500\r\n/);
  assert.match(ics, /RRULE:FREQ=DAILY;UNTIL=20261211T235900\r\n/);
  assert.match(ics, /SUMMARY:Take action\\, today\r\n/);
  assert.ok(ics.includes('BEGIN:VALARM'));
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, `line too long: ${line}`);
  const unfolded = ics.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('Line one\\nLine two\; with'));

  const google = new URL(googleCalendarUrl(details));
  assert.equal(google.hostname, 'calendar.google.com');
  assert.equal(google.searchParams.get('dates'), '20261205T095000/20261205T100500');
  assert.equal(google.searchParams.get('recur'), 'RRULE:FREQ=DAILY;UNTIL=20261211T235900');
  assert.ok(google.searchParams.get('details').endsWith('https://example.org/push/'));
});
