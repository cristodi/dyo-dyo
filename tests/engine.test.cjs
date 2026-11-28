const assert = require("node:assert/strict");
const test = require("node:test");
const { SIZES, MIN_CARD, GAP, pickLayout, makeDeck, createRound, isRecord } = require("../dist/engine.js");
require("../dist/cards.js");

test("Every set contains 30 distinct pictures and each shuffled deck has exact pairs", () => {
  for (const set of Object.values(globalThis.DyoCards)) {
    assert.equal(set.length, 30);
    assert.equal(new Set(set.map((item) => JSON.stringify(item))).size, 30);
    for (const size of SIZES) {
      const deck = makeDeck(set, size);
      const counts = new Map();
      for (const picture of deck) counts.set(picture, (counts.get(picture) || 0) + 1);
      assert.equal(deck.length, size);
      assert.equal(counts.size, size / 2);
      assert.ok([...counts.values()].every((count) => count === 2));
    }
  }
});

test("Only two different cards can be turned per move and matched cards stay removed", () => {
  const round = createRound(["a", "b", "a", "b"]);
  assert.deepEqual(round.reveal(0), { first: true });
  assert.equal(round.reveal(0), null);
  assert.equal(round.moves, 0);
  assert.equal(round.reveal(1).match, false);
  assert.equal(round.reveal(2), null);
  assert.equal(round.settle().finished, false);
  assert.equal(round.matched.size, 0);
  round.reveal(0);
  round.reveal(2);
  assert.equal(round.settle().match, true);
  assert.equal(round.reveal(0), null);
  round.reveal(1);
  round.reveal(3);
  assert.equal(round.settle().finished, true);
  assert.equal(round.moves, 3);
});

test("Layout fits 48 cards on a narrow phone, 60 on a tall phone, and favors vertical overflow", () => {
  const compact = pickLayout(48, 298, 414);
  assert.equal(compact.columns, 6);
  assert.equal(compact.rows, 8);
  assert.ok(compact.size >= MIN_CARD);
  assert.ok(pickLayout(60, 358, 688).size >= MIN_CARD);
  assert.ok(pickLayout(60, 288, 410).size < MIN_CARD);
  const landscape = pickLayout(48, 535, 151);
  assert.ok(landscape.columns * (MIN_CARD + GAP) - GAP <= 535);
});

test("Records rank moves first and time second", () => {
  assert.equal(isRecord(undefined, 20, 80), true);
  const best = { moves: 20, seconds: 80 };
  assert.equal(isRecord(best, 21, 30), false);
  assert.equal(isRecord(best, 19, 90), true);
  assert.equal(isRecord(best, 20, 79), true);
  assert.equal(isRecord(best, 20, 80), false);
});
