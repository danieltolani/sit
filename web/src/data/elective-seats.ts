// Every elective seat on the ballot in Nigeria's 2027 general election, one entry per seat, each tied to its state.
// Feeds the stats page (pages/stats.astro): one chair per seat, standing on the map of Nigeria. Later each seat
// gets more properties (party holding it, colour, LGA, candidates…) and the chairs can be coloured or filtered by them.
//
// Counts (checked Nov 2026):
//   - President: 1 (shown in the FCT).
//   - Governors: 28. Anambra, Bayelsa, Edo, Ekiti, Imo, Kogi, Ondo and Osun vote off-cycle
//     (INEC press conference, 13 Feb 2026).
//   - Senate: 109 (3 per state + 1 for the FCT). House of Representatives: 360 (per-state split in ng-map.ts).
//   - State Houses of Assembly: per-state counts in ng-map.ts. TODO(verify): they add up to 991, not the
//     constitutional 993, and INEC restored 27 suppressed constituencies + created 2 in 2026; confirm with INEC.
// Dates: Presidential + National Assembly on 16 Jan 2027; Governorship + State Assembly on 6 Feb 2027.
import { ASSEMBLY_PER_STATE, OFF_CYCLE_CODES, REPS_PER_STATE, STATE_NAMES, type StateCode } from './ng-map';

export type SeatKind = 'presidential' | 'gov' | 'senate' | 'reps' | 'assembly';

export const OFF_CYCLE = OFF_CYCLE_CODES.map((c) => STATE_NAMES[c]);

const codes = Object.keys(STATE_NAMES) as StateCode[];
const sum = (r: Partial<Record<StateCode, number>>) => Object.values(r).reduce<number>((a, b) => a + (b ?? 0), 0);

export const seatKinds: { id: SeatKind; label: string; count: number; election: string }[] = [
  { id: 'presidential', label: 'President', count: 1, election: '2027-01-16' },
  { id: 'gov', label: 'Governor', count: codes.filter((c) => c !== 'FC' && !OFF_CYCLE_CODES.includes(c)).length, election: '2027-02-06' },
  { id: 'senate', label: 'Senate', count: 109, election: '2027-01-16' },
  { id: 'reps', label: 'House of Representatives', count: sum(REPS_PER_STATE), election: '2027-01-16' },
  { id: 'assembly', label: 'State House of Assembly', count: sum(ASSEMBLY_PER_STATE), election: '2027-02-06' },
];

export type ElectiveSeat = {
  id: string;
  kind: SeatKind;
  /** State (or FCT) the seat belongs to, and its code (ng-map.ts). */
  state: string;
  code: StateCode;
  /** n-th seat of its kind within the state (0-based): picks its spot on the map. */
  n: number;
  /** Filled later: party holding the seat, and the colour the chair is drawn in. */
  party?: string;
  colour?: string;
};

export function electiveSeats(): ElectiveSeat[] {
  const out: ElectiveSeat[] = [{ id: 'president', kind: 'presidential', state: 'FCT', code: 'FC', n: 0 }];
  const add = (kind: SeatKind, code: StateCode, k: number) => {
    for (let n = 0; n < k; n++) out.push({ id: `${kind}-${code.toLowerCase()}-${n + 1}`, kind, state: STATE_NAMES[code], code, n });
  };
  for (const c of codes) if (c !== 'FC' && !OFF_CYCLE_CODES.includes(c)) add('gov', c, 1);
  for (const c of codes) add('senate', c, c === 'FC' ? 1 : 3);
  for (const c of codes) add('reps', c, REPS_PER_STATE[c]);
  for (const c of codes) add('assembly', c, ASSEMBLY_PER_STATE[c] ?? 0);
  return out;
}
