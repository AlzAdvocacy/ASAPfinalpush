// Who an advocate calls and what the call script says.
// Pure functions only (no page access), so they can be unit tested.

/** "Senator Murray", "Representative DelBene". Titles are spelled out because the script is read aloud. */
export function shortName(member) {
  return `${member.title} ${member.last}`;
}

/** "Senator Patty Murray" */
export function fullName(member) {
  return `${member.title} ${member.name}`;
}

/** Does this member sponsor or cosponsor the ASAP Act in their own chamber? */
export function isSupporter(member, campaign) {
  return Boolean(campaign?.supporters?.[member.chamber]?.includes(member.id));
}

/** The leader entry for a member who helps decide what goes into the package, or null. */
export function leaderRole(member, campaign) {
  return campaign?.leaders?.find((leader) => leader.id === member.id) || null;
}

/**
 * The calls on today's list.
 * With a delegation: the House member (when the seat is filled) and each
 * senator. Without one: three unnamed calls, because most advocates have
 * 2 senators + 1 representative.
 */
export function callSlots(delegation) {
  if (!delegation) {
    return [
      { id: 'call-rep', member: null, label: 'Your representative' },
      { id: 'call-sen1', member: null, label: 'Your first senator' },
      { id: 'call-sen2', member: null, label: 'Your second senator' },
    ];
  }
  const slots = [];
  if (delegation.rep) slots.push({ id: 'call-rep', member: delegation.rep, label: fullName(delegation.rep) });
  (delegation.senators || []).slice(0, 2).forEach((senator, i) => {
    slots.push({ id: `call-sen${i + 1}`, member: senator, label: fullName(senator) });
  });
  return slots;
}

/**
 * The call script, as a list of lines.
 * Each line is { text, kind } where kind is "say" (read it as written),
 * "fill" (the advocate puts in their own words) or "point" (today's talking point).
 *
 * member:  the member being called, or null when no ZIP code has been entered.
 * story:   the advocate's own sentence about why this matters, if they saved one.
 */
export function callScript({ member = null, campaign = null, talkingPoint = '', story = '' } = {}) {
  const lines = [];
  const who = member ? shortName(member) : null;
  const bill = member && campaign?.bills?.[member.chamber] ? `the ASAP Act, ${campaign.bills[member.chamber]},` : 'the ASAP Act';
  const leader = member ? leaderRole(member, campaign) : null;

  lines.push({ kind: 'say', text: 'Hello, my name is [your name] and I am a constituent from [your town].' });
  if (!who) {
    lines.push({ kind: 'say', text: `I am calling to ask my Member of Congress to encourage leadership to include ${bill} in the year-end package.` });
  } else if (leader) {
    lines.push({ kind: 'say', text: `I am calling to ask ${who} to include ${bill} in the year-end package.` });
  } else {
    lines.push({ kind: 'say', text: `I am calling to ask ${who} to encourage leadership to include ${bill} in the year-end package.` });
  }
  if (who && isSupporter(member, campaign)) {
    lines.push({ kind: 'say', text: `Please thank ${who} for supporting the bill.` });
  }
  lines.push({ kind: 'say', text: 'The ASAP Act would create a path for Medicare to cover blood tests that can detect Alzheimer\u2019s before symptoms appear.' });
  if (talkingPoint) lines.push({ kind: 'point', text: talkingPoint });
  if (story.trim()) lines.push({ kind: 'say', text: story.trim() });
  else lines.push({ kind: 'fill', text: '[Add one sentence about why this matters to you.]' });
  lines.push({ kind: 'say', text: 'Thank you for your time.' });
  return lines;
}

/** "202-224-3121" -> "(202) 224-3121" */
export function formatPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length !== 10) return String(phone || '');
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** A tel: link for a 10-digit U.S. number. */
export function telLink(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length === 10 ? `tel:+1${digits}` : '';
}

/** Put the advocate's link and story into a ready-to-send message. */
export function fillTemplate(template, { link = '', story = '' } = {}) {
  let text = template.replaceAll('[LINK]', link);
  if (story.trim()) text = text.replace(/\[Add a line[^\]]*\]/g, story.trim());
  return text;
}
