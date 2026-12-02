// The page: today's checklist, the countdown, the running tally and the
// celebrations. The words live in content.js and the settings in config.js.

import { CONFIG } from './config.js';
import { CONTENT } from './content.js';
import { icon, BADGE_ICONS } from './lib/icons.js';
import { readJson, writeJson } from './lib/store.js';
import {
  dayKey, isDayKey, addDays, dayRange, longDate, shortDate, countdown, countdownWords, campaignDay, officesOpen,
} from './lib/dates.js';
import {
  sanitize, emptyState, setDone, isDone, doneOn, tally, streak, badges, newBadges, typeOf, ACTION_TYPES,
} from './lib/progress.js';
import { parseDistricts, delegationFor, districtLabel } from './lib/members.js';
import { callSlots, callScript, shortName, fullName, formatPhone, telLink, fillTemplate } from './lib/script.js';
import { pickForDay, bonusForDay, statusLine } from './lib/daily.js';
import { firstReminderDay, buildIcs, googleCalendarUrl } from './lib/ics.js';
import { drawImpactCard, canvasToBlob } from './lib/sharecard.js';

const RECORD_KEY = 'asapPush.record';
const PREFS_KEY = 'asapPush.prefs';

const $ = (selector, root = document) => root.querySelector(selector);
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ------------------------------------------------------------------ state

const params = new URLSearchParams(location.search);
// ?preview=2026-12-08 shows that day's checklist without saving anything,
// so staff can check a day's talking point and extra credit ahead of time.
const preview = isDayKey(params.get('preview')) ? params.get('preview') : null;

let record = preview ? emptyState() : sanitize(readJson(RECORD_KEY, null));
let prefs = cleanPrefs(preview ? {} : readJson(PREFS_KEY, {}));
let today = preview || dayKey();
let over = false;

let memberData = null;
let campaign = null;
let delegation = null;
const lookup = { status: 'idle', options: [], zip: '' };
const zipShards = new Map();

const ui = { open: new Set(), scriptSlot: null, shareTab: 'text' };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const deadlineMs = new Date(CONFIG.deadline).getTime();

function cleanPrefs(saved) {
  const p = saved && typeof saved === 'object' ? saved : {};
  return {
    zip: /^\d{5}$/.test(p.zip) ? p.zip : '',
    pick: /^[A-Z]{2}\d{1,2}$/.test(p.pick) ? p.pick : '',
    story: typeof p.story === 'string' ? p.story.slice(0, 300) : '',
    remindAt: /^\d{2}:\d{2}$/.test(p.remindAt) ? p.remindAt : '',
  };
}

function saveRecord() {
  if (!preview) writeJson(RECORD_KEY, record);
}
function savePrefs() {
  if (!preview) writeJson(PREFS_KEY, prefs);
}

const shareLink = () => CONFIG.shareUrl || `${location.origin}${location.pathname}`;
const socialLink = () => (CONFIG.socialUrl && prefs.zip ? `${CONFIG.socialUrl}${CONFIG.socialUrl.includes('?') ? '&' : '?'}zip=${prefs.zip}` : CONFIG.socialUrl);
const day = () => campaignDay(today, CONFIG.firstDay, CONFIG.lastDay);
const talkingPoint = () => pickForDay(CONTENT.talkingPoints, today, CONFIG.firstDay);
const bonus = () => bonusForDay(CONTENT.bonus, today, CONFIG.firstDay, { videoUrl: CONFIG.videoUrl });
const knownMembers = () => callSlots(delegation).map((slot) => slot.member).filter(Boolean);

// ------------------------------------------------------- today's checklist

/** The actions on today's list, each with the ids that get checked off. */
function actionList() {
  const list = [{ key: 'call', ids: callSlots(delegation).map((slot) => slot.id) }];
  if (CONFIG.letterUrl) list.push({ key: 'letter', ids: ['letter'] });
  if (CONFIG.socialUrl) list.push({ key: 'social', ids: ['social'] });
  list.push({ key: 'share', ids: ['share'] });
  if (bonus()) list.push({ key: 'bonus', ids: ['bonus'] });
  return list;
}
const checklistIds = () => actionList().flatMap((action) => action.ids);
const doneCount = (ids) => ids.filter((id) => isDone(record, today, id)).length;

function actionTitle(key) {
  return key === 'bonus' ? bonus().title : CONTENT.actions[key].title;
}
function actionTime(key) {
  return key === 'bonus' ? bonus().time : CONTENT.actions[key].time;
}

// ------------------------------------------------------------- rendering

function renderStatic() {
  $('#hero-project').textContent = CONTENT.heading.project;
  $('#hero-title').textContent = CONTENT.heading.title;
  $('#hero-context').textContent = CONTENT.heading.context;
  $('#clock-label').textContent = CONTENT.countdownLabel;
  $('#clock-note').textContent = CONTENT.countdownNote;
  $('#today-title').textContent = CONTENT.checklist.title;
  $('#today-resets').textContent = CONTENT.checklist.resets;
  $('#footer-text').innerHTML = [CONTENT.footer.privacy, CONTENT.footer.data, CONTENT.footer.help]
    .map((line) => `<p>${esc(line)}</p>`).join('');
}

function renderHero() {
  const { number, total, daysLeft, phase } = day();
  $('#day-label').textContent = phase === 'during' ? `Day ${number} of ${total}` : '';
  $('#hero-status').textContent = over ? '' : statusLine(CONTENT.statusLines, daysLeft);
  $('#today-date').textContent = preview ? `Preview of ${longDate(today)}. Nothing you check here is saved.` : longDate(today);
  $('#today-date').classList.toggle('is-preview', Boolean(preview));

  const clock = $('#clock');
  clock.classList.toggle('is-over', over);
  if (over) {
    clock.innerHTML = `<p class="clock__thanks-title">${esc(CONTENT.afterDeadline.title)}</p><p class="clock__thanks">${esc(CONTENT.afterDeadline.text)}</p>`;
  }
  $('#today').hidden = over;
  $('#reminder').hidden = over;
  $('#layout').classList.toggle('is-over', over);
}

function renderClock() {
  if (over) return;
  const parts = countdown(Date.now(), deadlineMs);
  const show = { days: String(parts.days), hours: pad2(parts.hours), minutes: pad2(parts.minutes), seconds: pad2(parts.seconds) };
  for (const [unit, value] of Object.entries(show)) {
    const el = $(`[data-clock="${unit}"]`);
    if (el && el.textContent !== value) el.textContent = value;
    const label = $(`[data-unit="${unit}"]`);
    const word = Number(value) === 1 ? unit.slice(0, -1) : unit;
    if (label && label.textContent !== word) label.textContent = word;
  }
  const words = `${countdownWords(parts)} left.`;
  if ($('#clock-words').textContent !== words) $('#clock-words').textContent = words;
}
const pad2 = (n) => String(n).padStart(2, '0');

function renderMeter() {
  const ids = checklistIds();
  const done = doneCount(ids);
  const total = ids.length;
  const r = 26;
  const c = 2 * Math.PI * r;
  const message = done === 0 ? CONTENT.checklist.start
    : done >= total ? CONTENT.checklist.allDone
      : `${done} down, ${total - done} to go today.`;
  $('#meter').innerHTML = `
    <svg class="meter__ring${done >= total ? ' is-full' : ''}" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <circle cx="32" cy="32" r="${r}" class="meter__track"/>
      <circle cx="32" cy="32" r="${r}" class="meter__fill" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - done / Math.max(total, 1))).toFixed(2)}" transform="rotate(-90 32 32)"/>
      <text x="32" y="38" text-anchor="middle" class="meter__text">${done}/${total}</text>
    </svg>
    <p class="meter__words"><strong>${done} of ${total} done today</strong><span>${esc(message)}</span></p>`;
}

function renderNudge() {
  const run = streak(record, today);
  const { total } = tally(record);
  // On a phone the tally sits far down the page, so a short version rides
  // along at the top of the checklist and links to the full one.
  const bar = total > 0
    ? `<a class="tallybar" href="#impact"><span><strong>${total.toLocaleString('en-US')}</strong> ${esc(CONTENT.impact.totalLabel(total))} so far</span>${run.current > 1 ? `<span class="tallybar__streak">${icon('flame', 18)}${run.current}-day streak</span>` : ''}</a>`
    : '';
  let nudge = '';
  if (!run.doneToday && run.current >= 1) {
    const yesterday = doneOn(record, addDays(today, -1)).length;
    nudge = `<p class="nudge">${icon('flame', 22)}<span>${esc(CONTENT.impact.yesterday(yesterday))} ${esc(CONTENT.impact.streakKeep(run.current))}</span></p>`;
  }
  $('#nudge').innerHTML = bar + nudge;
}

function doneControl(id, label) {
  if (isDone(record, today, id)) {
    return `<div class="donebar"><span class="donebar__ok">${icon('check', 20)}Done today</span><button type="button" class="alz-btn alz-btn--ghost alz-btn--sm" data-undo="${id}" data-fid="done-${id}">Undo</button></div>`;
  }
  return `<button type="button" class="alz-btn alz-btn--donate alz-btn--lg done-btn" data-done="${id}" data-fid="done-${id}">${icon('check', 20)}<span>${esc(label)}</span></button>`;
}

const stepsList = (steps) => `<ol class="steps">${steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>`;
const linkButton = (href, label, style = 'primary') =>
  `<a class="alz-btn alz-btn--${style} alz-btn--lg" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}${icon('external', 18)}</a>`;

// ---- call

function renderMembersBox() {
  const words = CONTENT.members;
  if (delegation) {
    const notes = [];
    if (delegation.vacant) notes.push(words.vacant);
    if (!delegation.senators.length) notes.push(words.noSenators);
    return `<div class="members is-found">
      <p class="members__found">${icon('check', 18)}<span>ZIP code ${esc(prefs.zip)}: ${esc(districtLabel(memberData, delegation.state, delegation.district))}</span></p>
      ${notes.map((note) => `<p class="members__note">${esc(note)}</p>`).join('')}
      <button type="button" class="alz-btn alz-btn--ghost alz-btn--sm" data-change-zip data-fid="zip-change">${esc(words.change)}</button>
    </div>`;
  }
  if (lookup.status === 'choose') {
    return `<div class="members">
      <p class="members__intro">${esc(words.choose)}</p>
      <div class="members__options">${lookup.options.map(({ state, district }) => {
    const d = delegationFor(memberData, state, district);
    const name = d.rep ? fullName(d.rep) : 'Vacant seat';
    return `<button type="button" class="members__option" data-pick="${state}${district}"><strong>${esc(name)}</strong><span>${esc(districtLabel(memberData, state, district))}</span></button>`;
  }).join('')}</div>
      <p class="members__note"><a href="${esc(CONFIG.findYourRepUrl)}" target="_blank" rel="noopener">${esc(words.unsure)}</a></p>
      <button type="button" class="alz-btn alz-btn--ghost alz-btn--sm" data-change-zip data-fid="zip-change">${esc(words.change)}</button>
    </div>`;
  }
  const message = lookup.status === 'notfound' ? words.notFound : lookup.status === 'error' ? words.error : '';
  return `<form class="members" id="zip-form" novalidate>
    <p class="members__title">${esc(words.title)}</p>
    <p class="members__intro">${esc(words.intro)}</p>
    <div class="members__row">
      <label class="visually-hidden" for="zip-input">${esc(words.label)}</label>
      <input class="alz-input members__input" id="zip-input" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]{5}" placeholder="ZIP code" value="${esc(lookup.zip)}" data-fid="zip-input"${message ? ' aria-describedby="zip-message"' : ''}>
      <button type="submit" class="alz-btn alz-btn--secondary alz-btn--md" data-fid="zip-submit"${lookup.status === 'loading' ? ' disabled' : ''}>${esc(words.button)}</button>
    </div>
    ${message ? `<p class="members__message" id="zip-message" role="alert">${esc(message)}</p>` : ''}
    <p class="members__privacy">${esc(words.privacy)}</p>
  </form>`;
}

function scriptSlot() {
  const slots = callSlots(delegation).filter((slot) => slot.member);
  if (!slots.length) return null;
  return slots.find((slot) => slot.id === ui.scriptSlot)
    || slots.find((slot) => !isDone(record, today, slot.id))
    || slots[0];
}

function scriptLines() {
  const slot = scriptSlot();
  return callScript({ member: slot?.member || null, campaign, talkingPoint: talkingPoint()?.say || '', story: prefs.story });
}

function renderScriptBox() {
  const words = CONTENT.actions.call;
  const slots = callSlots(delegation).filter((slot) => slot.member);
  const current = scriptSlot();
  const pills = slots.length > 1
    ? `<div class="pills" role="group" aria-label="Choose whose script to show">${slots.map((slot) =>
      `<button type="button" class="pill${slot.id === current.id ? ' is-on' : ''}" data-script-slot="${slot.id}" data-fid="pill-${slot.id}" aria-pressed="${slot.id === current.id}">${esc(shortName(slot.member))}</button>`).join('')}</div>`
    : '';
  return `<div class="script" id="script-box">
    <div class="script__head"><h4 class="script__title">${esc(words.scriptTitle)}${current ? ` for ${esc(shortName(current.member))}` : ''}</h4>${pills}</div>
    <div class="script__lines">${scriptLines().map((line) => (line.kind === 'point'
    ? `<p class="script__line script__line--point"><span class="script__tag">${esc(CONTENT.talkingPointTitle)}</span>${esc(line.text)}</p>`
    : `<p class="script__line script__line--${line.kind}">${esc(line.text)}</p>`)).join('')}</div>
    <button type="button" class="alz-btn alz-btn--secondary alz-btn--sm" data-copy="script" data-fid="copy-script">${icon('copy', 16)}<span>Copy the Script</span></button>
  </div>`;
}

function renderCallBody() {
  const words = CONTENT.actions.call;
  const slots = callSlots(delegation);
  const rows = slots.map((slot) => {
    const phone = slot.member?.phone;
    return `<li class="callrow${isDone(record, today, slot.id) ? ' is-done' : ''}">
      <div class="callrow__who"><strong>${esc(slot.label)}</strong>${phone ? `<a class="callrow__phone" href="${telLink(phone)}">${icon('call', 16)}${esc(formatPhone(phone))}</a>` : ''}</div>
      ${doneControl(slot.id, words.done)}
    </li>`;
  }).join('');
  const direct = delegation
    ? `<p class="action__hint">${esc(words.directIntro)}</p>`
    : `<p class="action__hint">${esc(words.switchboardIntro)} <a class="callrow__phone" href="${telLink(CONFIG.switchboard)}">${icon('call', 16)}${esc(formatPhone(CONFIG.switchboard))}</a></p>`;
  return `
    <p class="action__why">${esc(words.why)}</p>
    ${CONFIG.callUrl ? `${stepsList(words.steps)}<div class="action__buttons">${linkButton(CONFIG.callUrl, words.button)}</div>` : ''}
    <div id="members-box">${renderMembersBox()}</div>
    <h4 class="action__sub">${esc(CONFIG.callUrl ? words.directTitle : 'Dial Each Office')}</h4>
    ${direct}
    ${officesOpen(new Date()) ? '' : `<p class="action__hint action__hint--note">${esc(words.afterHours)}</p>`}
    <ul class="calls">${rows}</ul>
    ${renderScriptBox()}
    <div class="story">
      <label class="alz-label" for="story-input">${esc(words.storyLabel)}</label>
      <textarea class="alz-textarea" id="story-input" maxlength="300" rows="2" placeholder="${esc(words.storyPlaceholder)}" data-fid="story-input">${esc(prefs.story)}</textarea>
      <p class="alz-hint">${esc(words.storyHint)}</p>
    </div>`;
}

// ---- share

function shareMessage(tab = ui.shareTab) {
  const fill = (template) => fillTemplate(template, { link: shareLink(), story: prefs.story });
  if (tab === 'email') return { subject: CONTENT.shareMessages.emailSubject, body: fill(CONTENT.shareMessages.email) };
  return { subject: '', body: fill(CONTENT.shareMessages[tab]) };
}

function renderShareBox() {
  const tabs = [['text', 'Text'], ['email', 'Email'], ['social', 'Social']];
  const { subject, body } = shareMessage();
  let send = '';
  if (ui.shareTab === 'text') send = `<a class="alz-btn alz-btn--primary alz-btn--md" href="sms:?&body=${encodeURIComponent(body)}">Open My Text Messages</a>`;
  if (ui.shareTab === 'email') send = `<a class="alz-btn alz-btn--primary alz-btn--md" href="mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}">Open My Email</a>`;
  if (ui.shareTab === 'social' && navigator.share) send = '<button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-native-share data-fid="native-share">Share</button>';
  return `<div class="sharebox" id="share-box">
    <div class="pills" role="group" aria-label="Choose how to send your invitation">${tabs.map(([key, label]) =>
    `<button type="button" class="pill${key === ui.shareTab ? ' is-on' : ''}" data-share-tab="${key}" data-fid="tab-${key}" aria-pressed="${key === ui.shareTab}">${label}</button>`).join('')}</div>
    <div class="script__lines">${subject ? `<p class="script__line"><strong>Subject:</strong> ${esc(subject)}</p>` : ''}<p class="script__line script__line--pre">${esc(body)}</p></div>
    <div class="action__buttons">${send}<button type="button" class="alz-btn alz-btn--secondary alz-btn--md" data-copy="share" data-fid="copy-share">${icon('copy', 16)}<span>Copy the Message</span></button></div>
  </div>`;
}

// ---- extra credit

function renderBonusLinks(entry) {
  const members = knownMembers();
  const needZip = '<p class="action__hint">Enter your ZIP code in the call action above and links to your Members of Congress show up here.</p>';
  switch (entry.kind) {
    case 'reminder': return '<div class="action__buttons"><button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-jump="reminder" data-fid="jump-reminder">Set My Reminder</button></div>';
    case 'card': return '<div class="action__buttons"><button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-open-card data-fid="bonus-card">Open My Impact Card</button></div>';
    case 'invite': return '<div class="action__buttons"><button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-jump="share" data-fid="jump-share">Open the Invitation</button></div>';
    case 'story': return '<div class="action__buttons"><button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-jump="story" data-fid="jump-story">Write My Sentence</button></div>';
    case 'video': return `<div class="action__buttons">${linkButton(CONFIG.videoUrl, 'Open the Video Page')}</div>`;
    case 'website': {
      const links = members.filter((m) => m.url).map((m) => linkButton(m.url, `${m.name}’s Website`, 'secondary'));
      return links.length ? `<div class="action__buttons action__buttons--stack">${links.join('')}</div>` : needZip;
    }
    case 'x': {
      const links = members.filter((m) => m.x).map((m) => linkButton(`https://x.com/${m.x}`, `${m.name} on X`, 'secondary'));
      return links.length ? `<div class="action__buttons action__buttons--stack">${links.join('')}</div>` : needZip;
    }
    default: return '';
  }
}

// ---- the list

function renderActionBody(key) {
  if (key === 'call') return renderCallBody();
  if (key === 'bonus') {
    const entry = bonus();
    return `${stepsList(entry.steps)}${renderBonusLinks(entry)}<div class="action__done">${doneControl('bonus', CONTENT.bonusDone)}</div>`;
  }
  const words = CONTENT.actions[key];
  const middle = key === 'letter' ? `<div class="action__buttons">${linkButton(CONFIG.letterUrl, words.button)}</div>`
    : key === 'social' ? `<div class="action__buttons">${linkButton(socialLink(), words.button)}</div>`
      : renderShareBox();
  return `<p class="action__why">${esc(words.why)}</p>${stepsList(words.steps)}${middle}<div class="action__done">${doneControl(key, words.done)}</div>`;
}

function renderActions() {
  $('#actions').innerHTML = actionList().map(({ key, ids }) => {
    const done = doneCount(ids);
    const complete = done === ids.length;
    const open = ui.open.has(key);
    const state = complete ? 'Done' : ids.length > 1 && done > 0 ? `${done} of ${ids.length}` : '';
    return `<li class="action${complete ? ' is-done' : ''}${open ? ' is-open' : ''}" data-action="${key}" id="action-${key}">
      <h3 class="action__heading">
        <button type="button" class="action__toggle" data-toggle="${key}" data-fid="toggle-${key}" aria-expanded="${open}" aria-controls="body-${key}">
          <span class="action__icon">${icon(complete ? 'check' : key, 24)}</span>
          <span class="action__titles">
            ${key === 'bonus' ? `<span class="action__tag">${esc(CONTENT.bonusTitle)}</span>` : ''}
            <span class="action__title">${esc(actionTitle(key))}</span>
            <span class="action__meta">${esc(actionTime(key))}</span>
          </span>
          ${state ? `<span class="action__state">${state}</span>` : ''}
          <span class="action__chev">${icon('chevron', 22)}</span>
        </button>
      </h3>
      <div class="action__body" id="body-${key}"${open ? '' : ' hidden'}>${open ? renderActionBody(key) : ''}</div>
    </li>`;
  }).join('');
}

// ---- impact

function renderImpact() {
  const words = CONTENT.impact;
  const { total, byType } = tally(record);
  const run = streak(record, today);
  const streakText = over ? (run.best > 0 ? words.streakBest(run.best) : '')
    : run.doneToday ? words.streakOn(run.current) : run.current >= 1 ? words.streakKeep(run.current) : words.streakNone;
  const days = dayRange(CONFIG.firstDay, CONFIG.lastDay).map((key) => {
    const count = doneOn(record, key).length;
    const { weekday, day: dayNum } = shortDate(key);
    const state = key === today ? 'is-today' : key > today ? 'is-future' : 'is-past';
    const label = `${longDate(key)}: ${count} ${count === 1 ? 'action' : 'actions'}${key === today ? ' so far today' : ''}`;
    return `<li class="day ${state}${count ? ' is-done' : ''}" aria-label="${esc(label)}">
      <span class="day__wd" aria-hidden="true">${weekday.slice(0, 2)}</span>
      <span class="day__dot" aria-hidden="true">${count ? icon('check', 16) : dayNum}</span>
    </li>`;
  }).join('');
  const badgeList = badges(record, today).map((badge) => {
    const copy = CONTENT.badges[badge.id];
    const progress = !badge.earned && badge.progress && badge.progress[0] > 0 ? ` (${badge.progress[0]} of ${badge.progress[1]})` : '';
    return `<li class="badge${badge.earned ? ' is-earned' : ''}">
      <span class="badge__icon">${icon(badge.earned ? BADGE_ICONS[badge.id] : 'lock', 22)}</span>
      <span class="badge__text"><strong>${esc(copy.name)}</strong><span>${badge.earned ? 'Earned' : `${esc(copy.how)}${progress}`}</span></span>
    </li>`;
  }).join('');

  $('#impact').innerHTML = `
    <h2 class="section-title" id="impact-title">${esc(words.title)}</h2>
    <div class="impact__total"><span class="impact__num" id="impact-num">${total.toLocaleString('en-US')}</span><span class="impact__label">${esc(words.totalLabel(total))}</span></div>
    ${total === 0 ? `<p class="impact__empty">${esc(words.empty)}</p>` : `<ul class="impact__types">${ACTION_TYPES.filter((type) => byType[type] > 0).map((type) =>
    `<li><span class="impact__icon">${icon(type, 18)}</span><strong>${byType[type]}</strong> ${esc(words.types[type])}</li>`).join('')}</ul>`}
    ${streakText ? `<p class="impact__streak${run.doneToday || over ? ' is-on' : ''}">${icon('flame', 20)}<span>${esc(streakText)}</span></p>` : ''}
    <h3 class="panel__sub">${esc(words.daysTitle)}</h3>
    <ol class="days">${days}</ol>
    <h3 class="panel__sub">${esc(words.badgesTitle)}</h3>
    <ul class="badges">${badgeList}</ul>
    <button type="button" class="alz-btn alz-btn--primary alz-btn--md alz-btn--block" data-open-card data-fid="open-card">${esc(words.cardButton)}</button>
    <p class="panel__note">${esc(words.note)}</p>`;
}

function reminderTime() {
  const [hour, minute] = (prefs.remindAt || `${pad2(CONFIG.reminderHour)}:${pad2(CONFIG.reminderMinute)}`).split(':').map(Number);
  return { hour, minute };
}

function renderReminder() {
  const words = CONTENT.reminder;
  const { hour, minute } = reminderTime();
  const first = firstReminderDay({ today, lastDay: CONFIG.lastDay, hour, minute, now: new Date() });
  $('#reminder').innerHTML = `
    <h2 class="section-title" id="reminder-title">${icon('calendar', 22)}${esc(words.title)}</h2>
    ${first ? `<p>${esc(words.intro)}</p>
    <div class="reminder__time"><label class="alz-label" for="remind-at">${esc(words.timeLabel)}</label>
      <input class="alz-input" type="time" id="remind-at" value="${pad2(hour)}:${pad2(minute)}" data-fid="remind-at"></div>
    <div class="action__buttons action__buttons--stack">
      <button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-remind="ics" data-fid="remind-ics">${esc(words.apple)}</button>
      <button type="button" class="alz-btn alz-btn--secondary alz-btn--md" data-remind="google" data-fid="remind-google">${esc(words.google)}</button>
    </div>` : `<p>${esc(words.over)}</p>`}`;
}

function renderAbout() {
  const point = talkingPoint();
  $('#about').innerHTML = `
    ${point && !over ? `<h2 class="section-title" id="point-title">${esc(CONTENT.talkingPointTitle)}</h2>
    <p class="about__label">${esc(point.label)}</p>
    <p class="about__point">${esc(point.say)}</p>
    <p class="panel__note">${esc(CONTENT.talkingPointHint)}</p>` : ''}
    <h2 class="section-title${point && !over ? ' section-title--gap' : ''}" id="about-title">${esc(CONTENT.about.title)}</h2>
    <ul class="about__list">${CONTENT.about.points.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>`;
}

/** Redraw, then put the keyboard focus back where it was. */
function refresh(...parts) {
  const fid = document.activeElement?.dataset?.fid;
  for (const part of parts) part();
  if (fid) {
    const el = $(`[data-fid="${fid}"]`);
    if (el && el !== document.activeElement) el.focus({ preventScroll: true });
  }
}

function renderAll() {
  renderHero();
  renderClock();
  renderMeter();
  renderNudge();
  renderActions();
  renderImpact();
  renderReminder();
  renderAbout();
}

// ---------------------------------------------------------- celebrations

let toastTimer = null;
function toast(message, ms = 6000) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), ms);
}

function confetti(amount = 40) {
  if (reducedMotion.matches) return;
  const colors = ['#4a0d66', '#77498c', '#34d9c3', '#1fa892', '#ffa400', '#ffd180'];
  const layer = $('#confetti');
  const bits = document.createDocumentFragment();
  for (let i = 0; i < amount; i++) {
    const bit = document.createElement('span');
    const size = 6 + Math.random() * 8;
    bit.className = 'confetti__bit';
    bit.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size * (Math.random() > 0.5 ? 1 : 0.45)}px;background:${colors[i % colors.length]};` +
      `border-radius:${Math.random() > 0.7 ? '50%' : '2px'};animation-duration:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.35}s;` +
      `--drift:${(Math.random() - 0.5) * 240}px;--spin:${(Math.random() - 0.5) * 1080}deg;`;
    bits.appendChild(bit);
  }
  layer.appendChild(bits);
  setTimeout(() => { layer.innerHTML = ''; }, 4000);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function celebrate(actionId, before) {
  const earned = newBadges(before, record, today).map((id) => CONTENT.badges[id].name);
  const perfectNow = record.days[today]?.perfect && !before.days[today]?.perfect;

  if (perfectNow) {
    $('#toast').classList.remove('is-visible');
    confetti(140);
    openDayComplete(earned);
    return;
  }
  confetti(earned.length ? 90 : 45);
  const parts = [pick(CONTENT.cheers[typeOf(actionId)])];
  if (earned.length) parts.push(`${CONTENT.newBadge}${earned.join(' + ')}.`);
  const next = actionList().find(({ ids }) => doneCount(ids) < ids.length);
  if (next && !earned.length) {
    const left = next.ids.length - doneCount(next.ids);
    if (next.ids.includes(actionId)) parts.push(CONTENT.callsLeft(left));
    else parts.push(`${CONTENT.nextUp}${actionTitle(next.key)} (${actionTime(next.key)}).`);
  }
  toast(parts.join(' '));
}

function openDayComplete(earned) {
  const words = CONTENT.dayComplete;
  const { total } = tally(record);
  $('#done-frame').innerHTML = `
    <div class="cheer">
      <span class="cheer__icon">${icon('trophy', 44)}</span>
      <h2 class="cheer__title" id="done-title">${esc(words.title)}</h2>
      <p>${esc(words.text)}</p>
      <p class="cheer__total"><strong>${total.toLocaleString('en-US')}</strong> ${esc(CONTENT.impact.totalLabel(total))} so far</p>
      ${earned.length ? `<p class="cheer__badges">${esc(CONTENT.newBadge)}<strong>${esc(earned.join(' + '))}</strong></p>` : ''}
      <div class="action__buttons action__buttons--stack">
        <button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-open-card data-close-dialog>${esc(words.secondary)}</button>
        <button type="button" class="alz-btn alz-btn--secondary alz-btn--md" data-jump="reminder" data-close-dialog>${esc(words.primary)}</button>
        <button type="button" class="alz-btn alz-btn--ghost alz-btn--md" data-close-dialog>Close</button>
      </div>
    </div>`;
  showDialog($('#done-dialog'));
}

function showDialog(dialog) {
  if (dialog.open) return;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}
function closeDialog(dialog) {
  if (typeof dialog.close === 'function' && dialog.open) dialog.close();
  else dialog.removeAttribute('open');
}

// --------------------------------------------------------------- actions

function check(actionId, done) {
  const before = record;
  record = setDone(record, today, actionId, done, { checklist: checklistIds() });
  saveRecord();

  if (done) {
    // When an action is finished, fold it up and open the next one to do.
    const finished = actionList().find(({ ids }) => ids.includes(actionId));
    if (finished && doneCount(finished.ids) === finished.ids.length) {
      ui.open.delete(finished.key);
      const next = actionList().find(({ ids }) => doneCount(ids) < ids.length);
      if (next) ui.open.add(next.key);
    }
  }
  refresh(renderMeter, renderNudge, renderActions, renderImpact);
  if (done) {
    const mine = actionList().find(({ ids }) => ids.includes(actionId));
    const el = $(`[data-fid="done-${actionId}"]`) || $(`[data-fid="toggle-${mine?.key}"]`);
    if (el) el.focus({ preventScroll: true });
    if (mine && doneCount(mine.ids) === mine.ids.length) keepInView();
    celebrate(actionId, before);
  } else {
    toast(CONTENT.undone, 2500);
  }
}

/**
 * A finished action folds up, which can leave the advocate looking at an
 * empty stretch of page. Bring the next action to do (or the top of the list
 * when everything is done) back onto the screen.
 */
function keepInView() {
  const next = actionList().find(({ ids }) => doneCount(ids) < ids.length);
  const target = next ? $(`#action-${next.key}`) : $('#today');
  if (!target) return;
  const { top } = target.getBoundingClientRect();
  if (top < 0 || top > window.innerHeight * 0.55) {
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: next ? 'center' : 'start' });
  }
}

function openAction(key, focusSelector) {
  ui.open.add(key);
  refresh(renderActions);
  const el = $(`#action-${key}`);
  if (!el) return;
  el.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  const target = focusSelector ? $(focusSelector) : $(`[data-fid="toggle-${key}"]`);
  if (target) target.focus({ preventScroll: true });
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch { /* nothing more to try */ }
    area.remove();
  }
  toast(message, 3000);
}

// ---- finding the advocate's members

async function loadMembers() {
  if (memberData && campaign) return;
  const get = async (path) => {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.json();
  };
  [memberData, campaign] = await Promise.all([get('data/members.json'), get('data/campaign.json')]);
}

async function loadShard(digit) {
  if (!zipShards.has(digit)) {
    const res = await fetch(`data/zips/${digit}.json`);
    if (!res.ok) throw new Error(`ZIP file ${digit}: ${res.status}`);
    zipShards.set(digit, await res.json());
  }
  return zipShards.get(digit);
}

function redrawAfterLookup() {
  refresh(renderMeter, renderActions, renderImpact);
}

async function findMembers(zip, pickKey = '') {
  lookup.zip = zip;
  lookup.status = 'loading';
  let districts;
  try {
    await loadMembers();
    districts = parseDistricts((await loadShard(zip[0]))[zip]);
  } catch {
    lookup.status = 'error';
    redrawAfterLookup();
    return;
  }
  if (!districts.length) {
    lookup.status = 'notfound';
    redrawAfterLookup();
    return;
  }
  const chosen = districts.length === 1 ? districts[0]
    : districts.find(({ state, district }) => `${state}${district}` === pickKey);
  if (!chosen) {
    lookup.status = 'choose';
    lookup.options = districts;
    redrawAfterLookup();
    return;
  }
  delegation = delegationFor(memberData, chosen.state, chosen.district);
  lookup.status = 'found';
  prefs.zip = zip;
  prefs.pick = `${chosen.state}${chosen.district}`;
  savePrefs();
  ui.scriptSlot = null;
  redrawAfterLookup();
}

function forgetMembers() {
  delegation = null;
  lookup.status = 'idle';
  lookup.options = [];
  lookup.zip = '';
  prefs.zip = '';
  prefs.pick = '';
  savePrefs();
  redrawAfterLookup();
  const input = $('#zip-input');
  if (input) input.focus({ preventScroll: true });
}

// ---- reminder

function reminderDetails() {
  const { hour, minute } = reminderTime();
  const firstDay = firstReminderDay({ today, lastDay: CONFIG.lastDay, hour, minute, now: new Date() });
  if (!firstDay) return null;
  return {
    firstDay, lastDay: CONFIG.lastDay, hour, minute,
    title: CONTENT.reminder.eventTitle, description: CONTENT.reminder.eventDescription, url: shareLink(),
  };
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---- impact card

let cardBlob = null;
async function openCard() {
  const words = CONTENT.card;
  const { total } = tally(record);
  const link = shareLink();
  $('#card-frame').innerHTML = `
    <header class="modal__head"><h2 class="modal__title" id="card-title">${esc(words.title)}</h2>
      <button type="button" class="alz-iconbtn alz-iconbtn--md" data-close-dialog aria-label="Close">${icon('close', 22)}</button></header>
    <div class="modal__body">
      <p>${esc(words.intro)}</p>
      <div class="card__preview" id="card-preview"><p class="card__loading">Drawing your card...</p></div>
      <div class="action__buttons action__buttons--stack" id="card-buttons"></div>
    </div>`;
  showDialog($('#card-dialog'));

  const canvas = await drawImpactCard({ total, words, link, logoSrc: 'assets/logos/aim-white.png' });
  cardBlob = await canvasToBlob(canvas);
  const image = new Image();
  image.alt = words.alt(total);
  image.src = canvas.toDataURL('image/png');
  $('#card-preview').replaceChildren(image);

  let canShareFile = false;
  try {
    const file = new File([cardBlob], 'asap-act-impact.png', { type: 'image/png' });
    canShareFile = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
  } catch { /* sharing files is not available here */ }
  $('#card-buttons').innerHTML = `
    ${canShareFile ? `<button type="button" class="alz-btn alz-btn--primary alz-btn--md" data-card="share">${esc(words.share)}</button>` : ''}
    <button type="button" class="alz-btn alz-btn--${canShareFile ? 'secondary' : 'primary'} alz-btn--md" data-card="save">${icon('download', 18)}<span>${esc(words.save)}</span></button>
    <button type="button" class="alz-btn alz-btn--secondary alz-btn--md" data-card="copy">${icon('copy', 16)}<span>${esc(words.copy)}</span></button>`;
}

// ------------------------------------------------------------ listening

document.addEventListener('click', async (event) => {
  const el = event.target.closest('button, a');
  if (!el) return;
  const data = el.dataset;

  if ('closeDialog' in data) closeDialog(el.closest('dialog'));

  if (data.toggle) {
    if (ui.open.has(data.toggle)) ui.open.delete(data.toggle);
    else ui.open.add(data.toggle);
    refresh(renderActions);
  } else if (data.done) {
    check(data.done, true);
  } else if (data.undo) {
    check(data.undo, false);
  } else if (data.scriptSlot) {
    ui.scriptSlot = data.scriptSlot;
    refresh(() => { $('#script-box').outerHTML = renderScriptBox(); });
  } else if (data.shareTab) {
    ui.shareTab = data.shareTab;
    refresh(() => { $('#share-box').outerHTML = renderShareBox(); });
  } else if (data.copy === 'script') {
    copyText(scriptLines().map((line) => line.text).join('\n\n'), 'Script copied.');
  } else if (data.copy === 'share') {
    const { subject, body } = shareMessage();
    copyText(subject ? `${subject}\n\n${body}` : body, 'Message copied. Paste it wherever you like.');
  } else if ('nativeShare' in data) {
    try { await navigator.share({ text: shareMessage('social').body }); } catch { /* the advocate closed the share sheet */ }
  } else if (data.pick) {
    findMembers(lookup.zip, data.pick);
  } else if ('changeZip' in data) {
    forgetMembers();
  } else if (data.jump === 'reminder') {
    const panel = $('#reminder');
    panel.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    ($('#remind-at') || panel).focus({ preventScroll: true });
  } else if (data.jump === 'share') {
    openAction('share');
  } else if (data.jump === 'story') {
    openAction('call', '#story-input');
  } else if ('openCard' in data) {
    openCard();
  } else if (data.remind) {
    const details = reminderDetails();
    if (!details) return;
    if (data.remind === 'google') window.open(googleCalendarUrl(details), '_blank', 'noopener');
    else download(new Blob([buildIcs(details)], { type: 'text/calendar;charset=utf-8' }), 'asap-act-daily-reminder.ics');
    toast('Reminder ready. Save it in your calendar and we’ll see you tomorrow!', 5000);
  } else if (data.card === 'save' && cardBlob) {
    download(cardBlob, 'asap-act-impact.png');
  } else if (data.card === 'share' && cardBlob) {
    try {
      await navigator.share({
        files: [new File([cardBlob], 'asap-act-impact.png', { type: 'image/png' })],
        text: CONTENT.card.message(tally(record).total, shareLink()),
      });
    } catch { /* the advocate closed the share sheet */ }
  } else if (data.card === 'copy') {
    copyText(CONTENT.card.message(tally(record).total, shareLink()), 'Message copied.');
  }
});

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'zip-form') return;
  event.preventDefault();
  const zip = $('#zip-input').value.trim();
  if (!/^\d{5}$/.test(zip)) {
    lookup.zip = zip;
    lookup.status = 'notfound';
    refresh(renderActions);
    return;
  }
  findMembers(zip);
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'story-input') {
    prefs.story = event.target.value.slice(0, 300);
    savePrefs();
    $('#script-box').outerHTML = renderScriptBox();
  } else if (event.target.id === 'zip-input') {
    event.target.value = event.target.value.replace(/\D/g, '').slice(0, 5);
  } else if (event.target.id === 'remind-at' && /^\d{2}:\d{2}$/.test(event.target.value)) {
    prefs.remindAt = event.target.value;
    savePrefs();
  }
});

// Clicking the dimmed area around a pop-up closes it.
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
}

// ----------------------------------------------------------------- start

function tick() {
  const nowOver = countdown(Date.now(), deadlineMs).done || day().phase === 'after';
  const nowDay = preview || dayKey();
  if (nowDay !== today || nowOver !== over) {
    const newDay = nowDay !== today;
    today = nowDay;
    over = nowOver;
    if (newDay) {
      ui.open.clear();
      ui.scriptSlot = null;
      const first = actionList().find(({ ids }) => doneCount(ids) < ids.length);
      if (first) ui.open.add(first.key);
    }
    refresh(renderAll);
    if (newDay && !over) toast(CONTENT.newDay);
  }
  renderClock();
}

function start() {
  over = countdown(Date.now(), deadlineMs).done || day().phase === 'after';
  const first = actionList().find(({ ids }) => doneCount(ids) < ids.length);
  if (first) ui.open.add(first.key);
  renderStatic();
  renderAll();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  // A ZIP code in the link (?zip=60614) fills it in, so an email can skip that step.
  const linkedZip = params.get('zip');
  if (/^\d{5}$/.test(linkedZip || '')) findMembers(linkedZip, linkedZip === prefs.zip ? prefs.pick : '');
  else if (prefs.zip) findMembers(prefs.zip, prefs.pick);
  else loadMembers().catch(() => { /* loaded again when a ZIP code is entered */ });
}

start();
