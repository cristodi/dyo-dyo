(() => {
  "use strict";

  const SIZES = [24, 36, 48, 60];
  const MIN_CARD = 44;
  const GAP = 4;

  function pickLayout(count, width, height) {
    let best;
    for (let columns = 3; columns <= 12; columns++) {
      if (count % columns !== 0) continue;
      const rows = count / columns;
      const size = Math.floor(Math.min(
        (width - GAP * (columns - 1)) / columns,
        (height - GAP * (rows - 1)) / rows,
        100
      ));
      const quality = size - Math.abs(columns - (count === 24 ? 4 : 6)) * 0.01;
      const fitsWidth = columns * MIN_CARD + GAP * (columns - 1) <= width;
      if (!best || (fitsWidth && !best.fitsWidth) || (fitsWidth === best.fitsWidth && quality > best.quality)) {
        best = { columns, rows, size, quality, fitsWidth };
      }
    }
    return best;
  }

  function shuffled(items, random) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
      const next = Math.floor(random() * (index + 1));
      [copy[index], copy[next]] = [copy[next], copy[index]];
    }
    return copy;
  }

  function makeDeck(pictures, count, random = Math.random) {
    if (!SIZES.includes(count) || pictures.length * 2 < count) throw new RangeError("Invalid deck size");
    const unique = shuffled(pictures, random).slice(0, count / 2);
    return shuffled([...unique, ...unique], random);
  }

  function createRound(deck) {
    const matched = new Set();
    let open = [];
    let moves = 0;
    let pending = null;

    function reveal(index) {
      if (index < 0 || index >= deck.length || pending || matched.has(index) || open.includes(index)) return null;
      open.push(index);
      if (open.length === 1) return { first: true };
      moves++;
      pending = { match: deck[open[0]] === deck[open[1]], indexes: [...open] };
      return pending;
    }

    function settle() {
      if (!pending) return null;
      if (pending.match) for (const index of pending.indexes) matched.add(index);
      const result = { ...pending, finished: matched.size === deck.length };
      pending = null;
      open = [];
      return result;
    }

    return { reveal, settle, matched, get moves() { return moves; } };
  }

  function isRecord(previous, moves, seconds) {
    return !previous || moves < previous.moves || (moves === previous.moves && seconds < previous.seconds);
  }

  const api = { SIZES, MIN_CARD, GAP, pickLayout, makeDeck, createRound, isRecord };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.DyoEngine = api;
})();
