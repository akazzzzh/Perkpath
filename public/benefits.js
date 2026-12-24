// Monetary calculations use integer paise. Points never enter the cash balance.
// Rates are explicit: a number in issuer prose may be a cap, multiplier or fee.
export const rules = {
  dinner: { kind: "discount", rate: 15, min: 50001 },
  tiffin: { kind: "discount", rate: 10 },
  health: { kind: "discount", rate: 10 },
  books: { kind: "points", rate: 5 },
  movies: { kind: "pair" },
  rewards: { kind: "points" },
  fuel: { kind: "waiver" },
  sbifuel: { kind: "waiver" },
  petrol: { kind: "waiver", rate: 1 },
  ixfuel: { kind: "waiver", rate: 1, min: 40000, max: 500000, cap: 25000 },
  live: { kind: "cashback", rate: 10, cap: 120000 },
  market: { kind: "cashback", rate: 10, cap: 120000 },
  cash5: { kind: "cashback", rate: 5 },
  pay: { kind: "cashback", rate: 5 },
  ola: { kind: "cashback", rate: 4 },
  flip: { kind: "cashback", rate: 5, cap: 400000 },
  myntra: { kind: "cashback", rate: 7.5, cap: 400000 },
  amazon: { kind: "credit", rate: 5 },
  neofood: { kind: "discount", fixed: 12000, min: 49900 },
  ix: { kind: "discount", rate: 10, cap: 30000 },
  bpcl13: { kind: "multiplier", factor: 13 },
  wpoints: { kind: "multiplier", factor: 4 },
  click10: { kind: "multiplier", factor: 10 },
  save10: { kind: "multiplier", factor: 10 },
};
export const ruleFor = (id) =>
  Object.hasOwn(rules, id) ? rules[id] : { kind: "other" };
export function estimate(id, bill, second = null) {
  const {
    kind,
    rate,
    fixed,
    cap = Infinity,
    min = 1,
    max = Infinity,
    factor,
  } = ruleFor(id);
  const valid = Number.isSafeInteger(bill) && bill > 0;
  const qualified = valid && bill >= min && bill <= max;
  const instant = kind === "discount" || kind === "pair";
  const isPoints = kind === "points" || kind === "multiplier";
  const invalidExtra =
    second !== null &&
    (!Number.isSafeInteger(second) ||
      second < 0 ||
      (kind === "pair" && (!second || second * 2 > bill)));
  let value = null;
  if (valid && !invalidExtra) {
    if (kind === "pair") value = second ?? Math.floor(bill / 2);
    else if (kind === "multiplier" && second !== null) value = second * factor;
    else if (kind === "points" && rate)
      value = Math.floor((bill * rate) / 10000);
    else if (rate || fixed)
      value = qualified
        ? Math.min(cap, fixed ?? Math.round((bill * rate) / 100))
        : 0;
  }
  const discount = instant ? (value ?? 0) : 0;
  return {
    valid,
    qualified,
    invalidExtra,
    value,
    discount,
    due: valid && !invalidExtra ? bill - discount : null,
    instant,
    isPoints,
  };
}
