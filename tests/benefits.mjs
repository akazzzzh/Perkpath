import assert from "node:assert/strict";
import { estimate, rules } from "../public/benefits.js";
import { core } from "../public/catalog.js";
import { benefitReply } from "../public/conversation.js";
for (const id of Object.keys(rules)) {
  assert(
    core.some((b) => b.id === id),
    id,
  );
  for (const bill of [1, 30000, 50000, 80000, 120000, 10000000]) {
    const r = estimate(id, bill);
    assert.equal(r.due + r.discount, bill);
    if (!r.instant) assert.equal(r.due, bill);
    assert(r.due >= 0);
  }
  assert(!estimate(id, NaN).valid);
}
assert.equal(estimate("books", 120000).value, 60);
assert.equal(estimate("books", 1999).value, 0);
assert.equal(estimate("tiffin", 96550).due, 86895);
assert.equal(estimate("dinner", 50000).discount, 0);
assert.equal(estimate("dinner", 80000).due, 68000);
assert.equal(estimate("movies", 80000, 30000).due, 50000);
assert(estimate("movies", 80000, 50000).invalidExtra);
assert.equal(estimate("live", 2000000).value, 120000);
assert.equal(estimate("ixfuel", 500001).value, 0);
assert.equal(estimate("neofood", 49900).due, 37900);
assert.equal(estimate("bpcl13", 50000, 10).value, 130);
assert.equal(estimate("unknown", 50000).value, null);
assert.match(
  benefitReply(
    "books",
    1200,
    (n) => "₹" + n,
    (en) => en,
  ),
  /60 points.*₹1200/,
);
console.log("Benefit calculations passed");
