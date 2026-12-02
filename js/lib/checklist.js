// The calls on today's list, and filling in a ready-to-send invitation.
// Pure functions only (no page access), so they can be unit tested.

/**
 * The calls to check off. Most advocates have 3 offices to call: 2 senators
 * and 1 representative. Advocates in D.C. or a U.S. territory have 1.
 */
export function callSlots(oneCall = false) {
  if (oneCall) return [{ id: 'call-rep', label: 'Your Member of Congress' }];
  return [
    { id: 'call-rep', label: 'Your representative' },
    { id: 'call-sen1', label: 'Your first senator' },
    { id: 'call-sen2', label: 'Your second senator' },
  ];
}

/** Put the address of this page into a ready-to-send message. */
export function fillTemplate(template, { link = '' } = {}) {
  return template.replaceAll('[LINK]', link);
}
