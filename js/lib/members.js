// Turning a ZIP code into an advocate's members of Congress.
// Pure functions only (no page access), so they can be unit tested.

/** "IL3|IL5" -> [{ state: "IL", district: "3" }, { state: "IL", district: "5" }] */
export function parseDistricts(value) {
  if (!value) return [];
  return value.split('|').map((key) => ({ state: key.slice(0, 2), district: key.slice(2) }));
}

/** The delegation for one district: two senators (none for DC and territories) and one House member. */
export function delegationFor(data, state, district) {
  const st = data.states[state];
  if (!st) return null;
  const rep = st.rep[String(district)] || null;
  return {
    state,
    stateName: st.name,
    district: String(district),
    senators: st.sen,
    rep,
    vacant: !rep,
  };
}

/** "IL-05", or "At-large" wording for single-district states and territories. */
export function districtLabel(data, state, district) {
  const st = data.states[state];
  const seats = st ? Object.keys(st.rep).length : 0;
  if (String(district) === '0' || seats <= 1) return `${st ? st.name : state} (at-large)`;
  return `${st ? st.name : state}, District ${district}`;
}
