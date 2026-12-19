// Every order of three writes, and the states a sale passes through. State = [seat, paid, order].
const IX = { s: 0, p: 1, o: 2 };
export const orders = () => { const r = []; for (const a of 'spo') for (const b of 'spo') for (const c of 'spo') if (new Set([a, b, c]).size === 3) r.push(a + b + c); return r; };
export const stops = (o) => { const st = [0, 0, 0], r = []; for (const c of o.slice(0, 2)) { st[IX[c]] = 1; r.push([...st]); } return r; };
if (process.argv[1]?.endsWith('states.mjs')) for (const o of orders()) console.log(o, JSON.stringify(stops(o)), 'stops where charged but incomplete:', stops(o).filter((v) => v[1] && !(v[0] && v[2])).length);
