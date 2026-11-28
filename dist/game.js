(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const app = $("app"), frame = $("board-frame"), board = $("board");
  const roundDialog = $("round-dialog");
  const { SIZES, MIN_CARD, pickLayout, makeDeck, createRound, isRecord } = DyoEngine;
  const sets = DyoCards;
  const setNames = Object.keys(sets);
  const copy = {
    el: {
      title: "Δυο-Δυο!", lead: "Γύρνα δύο κάρτες. Βρες τα ζευγάρια!",
      choose: "Πόσες κάρτες;", chooseSet: "Σετ καρτών", settings: "Ρυθμίσεις",
      yard: "Η αυλή", animals: "Ζώα", space: "Διάστημα", shapes: "Σχήματα", pop: "Pop Art",
      menuTheme: "Αρχική οθόνη", boardTheme: "Οθόνη παρτίδας", sounds: "Ηχητικά εφέ", music: "Μουσική",
      extraNote: "Σε ψηλότερη ή φαρδύτερη οθόνη εμφανίζεται και η επιλογή 60 καρτών.",
      pairs: "Ζευγάρια", moves: "Κινήσεις", time: "Χρόνος", pause: "Παύση",
      paused: "Η παρτίδα σταμάτησε", resume: "Συνέχεια", home: "Αρχική",
      done: "Έτοιμο", close: "Κλείσιμο", cards: "κάρτες", playAgain: "Ξανά",
      won: "Τα βρήκες όλα!", record: "Νέο προσωπικό ρεκόρ!", best: "Ρεκόρ",
      found: "Βρήκες ζευγάρι!", miss: "Διαφορετικές κάρτες.", hiddenCard: "Κλειστή κάρτα",
      openCard: "Ανοιχτή κάρτα", board: "Ταμπλό ζευγαριών", lang: "Switch language to English",
      summary: (moves, time) => moves + " κινήσεις · " + time,
    },
    en: {
      title: "Two by Two!", lead: "Flip two cards. Find the matching pairs!",
      choose: "How many cards?", chooseSet: "Card sets", settings: "Settings",
      yard: "The courtyard", animals: "Animals", space: "Space", shapes: "Shapes", pop: "Pop Art",
      menuTheme: "Home screen", boardTheme: "Game screen", sounds: "Sound effects", music: "Music",
      extraNote: "The 60-card option appears on taller or wider screens.",
      pairs: "Pairs", moves: "Moves", time: "Time", pause: "Pause",
      paused: "Game paused", resume: "Resume", home: "Home",
      done: "Done", close: "Close", cards: "cards", playAgain: "Play again",
      won: "You found them all!", record: "New personal best!", best: "Personal best",
      found: "You found a pair!", miss: "Different cards.", hiddenCard: "Face-down card",
      openCard: "Face-up card", board: "Pair-matching board", lang: "Αλλαγή γλώσσας στα Ελληνικά",
      summary: (moves, time) => moves + " moves · " + time,
    },
  };
  const defaults = { language: "el", set: "yard", menu: "yard", board: "pop", sounds: true, music: false };
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem("dyo-dyo." + key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem("dyo-dyo." + key, JSON.stringify(value)); } catch {}
  }
  const preferences = { ...defaults, ...read("preferences", {}) };
  for (const key of ["menu", "board"]) if (!["yard", "pop"].includes(preferences[key])) preferences[key] = defaults[key];
  if (!Object.hasOwn(copy, preferences.language)) preferences.language = "el";
  if (!Object.hasOwn(sets, preferences.set)) preferences.set = "yard";
  const t = (key) => copy[preferences.language][key];
  let record = read("records", {});
  let game = null, clock = 0, resizeFrame = 0;
  let displayedSizes = "";
  const timer = $("time");

  function formatTime(seconds) {
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  }

  function picture(value) {
    const symbol = document.createElement("span");
    symbol.className = "picture";
    if (typeof value === "string") {
      symbol.textContent = value;
    } else {
      symbol.classList.add("shape-symbol");
      symbol.style.color = value.color;
      symbol.textContent = value.glyph;
      const mark = document.createElement("small");
      mark.textContent = value.mark;
      symbol.append(mark);
    }
    return symbol;
  }

  function setIcon(key) {
    return picture(sets[key][0]);
  }

  function settingsChanged() {
    write("preferences", preferences);
    renderPreferences();
  }

  function renderPreferences() {
    app.dataset.menu = preferences.menu;
    app.dataset.board = preferences.board;
    document.documentElement.lang = preferences.language;
    document.title = t("title");
    for (const node of document.querySelectorAll("[data-text]")) node.textContent = t(node.dataset.text);
    for (const node of document.querySelectorAll("[data-label]")) node.setAttribute("aria-label", t(node.dataset.label));
    $("language").textContent = preferences.language === "el" ? "EN" : "ΕΛ";
    $("language").setAttribute("aria-label", t("lang"));
    $("home-link").setAttribute("aria-label", "Baz-Bara-Bazo — " + t("home"));
    $("menu-theme").value = preferences.menu;
    $("board-theme").value = preferences.board;
    $("sounds").checked = preferences.sounds;
    $("music").checked = preferences.music;
    $("current-set-name").textContent = t(preferences.set);
    $("current-set-icon").replaceChildren(setIcon(preferences.set));
    for (const node of document.querySelectorAll("[data-hero-picture]")) node.replaceChildren(setIcon(preferences.set));
    board.setAttribute("aria-label", t("board"));
    displayedSizes = "";
    renderSizes();
    renderSets();
  }

  function renderSets() {
    $("set-grid").replaceChildren(...setNames.map((key) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "set-option " + key;
      button.setAttribute("aria-pressed", String(key === preferences.set));
      const name = document.createElement("strong");
      name.textContent = t(key);
      button.append(setIcon(key), name);
      button.addEventListener("click", () => {
        preferences.set = key;
        settingsChanged();
        $("sets").close();
        $("sets-toggle").focus();
      });
      return button;
    }));
  }

  function availableSizes() {
    const width = Math.min(920, document.documentElement.clientWidth - 32);
    const height = window.innerHeight - (width < 480 ? 157 : 178);
    return SIZES.filter((size) => size !== 60 || pickLayout(size, width, height).size >= MIN_CARD);
  }

  function renderSizes() {
    const sizes = availableSizes();
    if (displayedSizes === sizes.join()) return;
    displayedSizes = sizes.join();
    $("extra-note").hidden = sizes.includes(60);
    $("sizes").replaceChildren(...sizes.map((size) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "size-button";
      button.dataset.size = size;
      const label = document.createElement("strong");
      label.textContent = size + " " + t("cards");
      const arrow = document.createElement("span");
      arrow.textContent = "›";
      arrow.setAttribute("aria-hidden", "true");
      button.append(label, arrow);
      button.addEventListener("click", () => start(size));
      return button;
    }));
    const best = record[36];
    $("home-record").textContent = best ? t("best") + " · 36 " + t("cards") + " · " +
      t("summary")(best.moves, formatTime(best.seconds)) : "";
  }

  function resizeBoard() {
    if (!game) return;
    const availableWidth = Math.floor(frame.clientWidth);
    const top = frame.getBoundingClientRect().top + window.scrollY;
    const availableHeight = Math.floor(window.innerHeight - top - 14);
    const layout = pickLayout(game.deck.length, availableWidth, availableHeight);
    board.style.setProperty("--card", Math.max(MIN_CARD, layout.size) + "px");
    board.style.setProperty("--columns", layout.columns);
  }

  function resized() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { renderSizes(); resizeBoard(); });
  }

  function labelCard(card, open, value) {
    const n = card.dataset.index;
    const name = typeof value === "string" ? value : value.glyph + " " + value.mark;
    card.setAttribute("aria-label", open ? t("openCard") + " " + n + ", " + name : t("hiddenCard") + " " + n);
  }

  function makeCard(value, index) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.dataset.index = index + 1;
    const back = document.createElement("span");
    back.className = "back";
    back.setAttribute("aria-hidden", "true");
    const face = document.createElement("span");
    face.className = "face";
    face.setAttribute("aria-hidden", "true");
    face.append(picture(value));
    card.append(back, face);
    labelCard(card, false, value);
    card.addEventListener("click", () => flip(index));
    return card;
  }

  function secondsNow() {
    return Math.floor((game.elapsed + (game.runningSince === null ? 0 : performance.now() - game.runningSince)) / 1000);
  }
  function updateCounters() {
    $("moves").textContent = game.round.moves;
    $("pairs").textContent = game.round.matched.size / 2 + "/" + game.deck.length / 2;
    timer.textContent = formatTime(secondsNow());
  }
  function runClock() {
    if (game.runningSince !== null) return;
    game.runningSince = performance.now();
    clock = setInterval(() => { timer.textContent = formatTime(secondsNow()); }, 200);
  }
  function stopClock() {
    if (!game || game.runningSince === null) return;
    game.elapsed += performance.now() - game.runningSince;
    game.runningSince = null;
    clearInterval(clock);
  }
  function sound(kind) {
    if (preferences.sounds) DyoAudio.effect(kind);
  }
  function start(count) {
    leaveRound();
    if (roundDialog.open) roundDialog.close();
    const deck = makeDeck(sets[preferences.set], count);
    game = { deck, round: createRound(deck), elapsed: 0, runningSince: null, pending: null, done: false, paused: false };
    $("home").hidden = true;
    $("play").hidden = false;
    app.dataset.screen = "play";
    $("settings-toggle").hidden = true;
    $("language").hidden = true;
    $("status").textContent = "";
    game.cards = deck.map(makeCard);
    board.replaceChildren(...game.cards);
    updateCounters();
    window.scrollTo(0, 0);
    $("play-title").focus({ preventScroll: true });
    resizeBoard();
    DyoAudio.music(preferences.music);
  }
  function flip(index) {
    if (!game || game.paused || game.done) return;
    const result = game.round.reveal(index);
    if (!result) return;
    runClock();
    const card = game.cards[index];
    card.classList.add("flipped");
    labelCard(card, true, game.deck[index]);
    sound("flip");
    if (result.first) return;
    updateCounters();
    game.pending = { remaining: result.match ? 410 : 920 };
    scheduleCheck();
  }
  function scheduleCheck() {
    const pending = game.pending;
    pending.deadline = performance.now() + pending.remaining;
    pending.id = setTimeout(resolvePair, pending.remaining);
  }
  function resolvePair() {
    game.pending = null;
    const result = game.round.settle();
    if (!result) return;
    for (const index of result.indexes) {
      const card = game.cards[index];
      if (result.match) {
        card.classList.add("matched");
        card.disabled = true;
        card.setAttribute("aria-hidden", "true");
      } else {
        card.classList.remove("flipped");
        labelCard(card, false, game.deck[index]);
      }
    }
    $("status").textContent = t(result.match ? "found" : "miss");
    if (result.match) sound(result.finished ? "finish" : "match");
    updateCounters();
    if (result.finished) finish();
    else if (document.activeElement === document.body) {
      game.cards.find((card) => !card.disabled)?.focus({ preventScroll: true });
    }
  }
  function finish() {
    stopClock();
    game.done = true;
    DyoAudio.music(false);
    const { moves } = game.round;
    const seconds = secondsNow();
    const count = game.deck.length;
    const best = isRecord(record[count], moves, seconds);
    if (best) {
      record = { ...record, [count]: { moves, seconds } };
      write("records", record);
    }
    $("round-title").textContent = t("won");
    $("round-summary").textContent = t("summary")(moves, formatTime(seconds));
    $("round-record").textContent = best ? t("record") : t("best") + " · " +
      t("summary")(record[count].moves, formatTime(record[count].seconds));
    $("round-primary").textContent = t("playAgain");
    roundDialog.showModal();
  }
  function pause() {
    if (!game || game.paused || game.done) return;
    game.paused = true;
    app.dataset.paused = "";
    stopClock();
    DyoAudio.music(false);
    if (game.pending) {
      clearTimeout(game.pending.id);
      game.pending.remaining = Math.max(0, game.pending.deadline - performance.now());
    }
    $("round-title").textContent = t("paused");
    $("round-summary").textContent = "";
    $("round-record").textContent = "";
    $("round-primary").textContent = t("resume");
    roundDialog.showModal();
  }
  function resume() {
    game.paused = false;
    delete app.dataset.paused;
    roundDialog.close();
    if (game.round.moves || game.cards.some((card) => card.classList.contains("flipped"))) runClock();
    if (game.pending) scheduleCheck();
    DyoAudio.music(preferences.music);
  }
  function leaveRound() {
    stopClock();
    clearTimeout(game?.pending?.id);
    DyoAudio.music(false);
    game = null;
    delete app.dataset.paused;
  }
  function home() {
    leaveRound();
    if (roundDialog.open) roundDialog.close();
    $("home").hidden = false;
    $("play").hidden = true;
    app.dataset.screen = "home";
    $("settings-toggle").hidden = false;
    $("language").hidden = false;
    board.replaceChildren();
    displayedSizes = "";
    renderSizes();
    window.scrollTo(0, 0);
    $("title").focus({ preventScroll: true });
  }

  for (const [id, key] of [["menu-theme", "menu"], ["board-theme", "board"], ["sounds", "sounds"], ["music", "music"]]) {
    $(id).addEventListener("change", (event) => {
      const input = event.currentTarget;
      preferences[key] = input.type === "checkbox" ? input.checked : input.value;
      settingsChanged();
    });
  }
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
  $("language").addEventListener("click", () => {
    preferences.language = preferences.language === "el" ? "en" : "el";
    settingsChanged();
  });
  $("home-link").addEventListener("click", (event) => {
    event.preventDefault();
    if (game && !game.done) pause();
    else home();
  });
  $("round-home").addEventListener("click", home);
  $("settings-toggle").addEventListener("click", () => $("settings").showModal());
  $("sets-toggle").addEventListener("click", () => $("sets").showModal());
  $("round-primary").addEventListener("click", () => game.done ? start(game.deck.length) : resume());
  $("pause").addEventListener("click", pause);
  roundDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (!game.done && !document.hidden) resume();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("resize", resized);
  renderPreferences();
})();
