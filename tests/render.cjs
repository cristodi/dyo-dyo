const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const browser = [
  process.env.CHROME_PATH,
  join(process.env["ProgramFiles(x86)"] || "", "Microsoft", "Edge", "Application", "msedge.exe"),
  join(process.env.ProgramFiles || "", "Google", "Chrome", "Application", "chrome.exe"),
  "/usr/bin/chromium", "/usr/bin/google-chrome",
].find((file) => file && existsSync(file));
if (!browser) throw Error("Set CHROME_PATH to a Chromium browser executable.");

async function checkGame() {
  const $ = (id) => document.getElementById(id);
  const check = (value, message) => { if (!value) throw Error(message); };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const cards = () => [...document.querySelectorAll(".card")];
  const sizeButton = (count) => document.querySelector('[data-size="' + count + '"]');
  const tiles = () => document.querySelectorAll(".set-option");
  const text = (card) => card.querySelector(".face").textContent;
  function change(id, value) {
    const input = $(id);
    if (input.type === "checkbox") input.checked = value;
    else input.value = value;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function hit(card) {
    const box = card.getBoundingClientRect();
    const target = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    check(target?.closest(".card") === card, "Card cannot be hit");
    target.click();
  }
  function fitted(count) {
    check(cards().length === count, "Incorrect number of cards");
    check(document.documentElement.scrollWidth <= innerWidth, "Horizontal page overflow");
    const box = $("board").getBoundingClientRect();
    check(box.left >= 0 && box.right <= document.documentElement.clientWidth && box.bottom <= innerHeight,
      "The full board must be visible at " + innerWidth + "×" + innerHeight +
        " (board " + box.left + "–" + box.right + "×" + box.bottom + ", content " + document.documentElement.clientWidth + ")");
    for (const card of cards()) {
      const r = card.getBoundingClientRect();
      check(r.width >= 44 && r.height >= 44, "Small touch target");
      check(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(".card") === card,
        "Card center is obstructed");
    }
  }
  async function setViewport(width, height) {
    frameElement.width = width;
    frameElement.height = height;
    for (let i = 0; i < 40; i++) {
      if (innerWidth === width && innerHeight === height) break;
      await sleep(20);
    }
    check(innerWidth === width && innerHeight === height, "Viewport change failed");
    window.dispatchEvent(new Event("resize"));
    await sleep(80);
  }

  check(innerWidth === 320 && innerHeight === 568, "Unexpected test viewport");
  check(!sizeButton(60), "60 cards do not fit on a short phone");
  $("settings-toggle").click();
  change("menu-theme", "pop");
  change("board-theme", "yard");
  change("sounds", false);
  change("music", true);
  change("music", false);
  check($("app").dataset.menu === "pop" && $("app").dataset.board === "yard", "Themes did not change independently");
  check(!$("sounds").checked && !$("music").checked, "Audio toggles are not independent");
  $("settings").close();
  $("language").click();
  check(document.documentElement.lang === "en" && $("title").textContent === "Two by Two!", "English translation");
  $("sets-toggle").click();
  check(tiles().length === 4, "Expected four sets");
  document.querySelector(".set-option.animals").click();
  check($("current-set-name").textContent === "Animals", "Set selection");
  check(JSON.parse(localStorage.getItem("dyo-dyo.preferences")).set === "animals", "Settings not persisted");

  sizeButton(48).click();
  fitted(48);
  const all = cards();
  const different = all.find((card) => text(card) !== text(all[0]));
  const mate = all.find((card) => card !== all[0] && text(card) === text(all[0]));
  hit(all[0]); hit(different); hit(mate);
  check(document.querySelectorAll(".card.flipped").length === 2, "Two-card limit failed");
  check($("moves").textContent === "1", "Move count incorrect");
  $("pause").click();
  await sleep(1350);
  check($("time").textContent === "00:00" && document.querySelectorAll(".card.flipped").length === 2, "Paused timer or pair changed");
  $("round-primary").click();
  await sleep(960);
  check(!document.querySelector(".card.flipped"), "Mismatch did not turn face down");
  $("pause").click();
  $("round-primary").click();
  const resumed = $("time").textContent;
  await sleep(1150);
  check($("time").textContent !== resumed, "Timer did not resume with every card face down");
  const before = all[0].getBoundingClientRect();
  for (const card of all) {
    if (card.disabled) continue;
    const other = all.find((item) => item !== card && text(item) === text(card));
    hit(card); hit(other);
    await sleep(445);
    check(card.disabled && other.disabled && getComputedStyle(card).visibility === "hidden", "Matching pair is still visible");
  }
  const after = all[0].getBoundingClientRect();
  check(before.x === after.x && before.y === after.y, "The grid rearranged after a match");
  check($("round-dialog").open && $("round-title").textContent === "You found them all!", "Completion screen");
  check(JSON.parse(localStorage.getItem("dyo-dyo.records"))[48].moves === 25, "Record not saved");
  $("round-home").click();

  for (const [width, height] of [[390, 844], [768, 1024], [1024, 768], [1280, 800]]) {
    await setViewport(width, height);
    check(sizeButton(60), "60-card option missing at " + width);
    sizeButton(60).click();
    fitted(60);
    $("pause").click();
    $("round-home").click();
  }
}

const root = join(__dirname, "../dist");
const workspace = mkdtempSync(join(tmpdir(), "dyo-dyo-qa-"));
try {
  const inlineImage = (file) => "data:image/" + (file.endsWith(".jpg") ? "jpeg" : "png") + ";base64," +
    readFileSync(join(root, file)).toString("base64");
  const html = readFileSync(join(root, "index.html"), "utf8")
    .replace(/src="(art\/[^"]+)"/g, (_, file) => 'src="' + inlineImage(file) + '"')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => "<style>" +
      readFileSync(join(root, file), "utf8").replace(/url\("(art\/[^"]+)"\)/g,
        (_, name) => 'url("' + inlineImage(name) + '")') + "</style>");
  const scripts = [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)]
    .map(([, script]) => "<script>" + readFileSync(join(root, script), "utf8") + "</script>").join("");
  const testApp = html.replace(/<script defer src="[^"]+"><\/script>/g, "").replace("</body>",
    '<script>requestAnimationFrame=(fn)=>setTimeout(fn,16);cancelAnimationFrame=clearTimeout;</script>' +
    scripts + "<script>(" + checkGame.toString() + ")().then(() => parent.document.getElementById('result').textContent = 'PASS', " +
    "err => parent.document.getElementById('result').textContent = 'FAIL: ' + err.message);</script></body>");
  const escape = (input) => input.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  const file = join(workspace, "check.html");
  writeFileSync(file, '<!doctype html><meta charset="utf-8"><pre id="result">START</pre>' +
    '<iframe title="Game" width="320" height="568" style="border:0" srcdoc="' + escape(testApp) + '"></iframe>');
  const result = spawnSync(browser, [
    "--headless=new", "--dump-dom", "--virtual-time-budget=28000", "--disable-gpu",
    "--no-first-run", "--mute-audio", "--user-data-dir=" + join(workspace, "profile"), pathToFileURL(file).href,
  ], { encoding: "utf8", windowsHide: true, timeout: 35000, maxBuffer: 4 * 1024 * 1024 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr?.slice(-2000));
  const outcome = result.stdout?.match(/<pre id="result">([^<]+)/)?.[1];
  assert.equal(outcome, "PASS");
  console.log("PASS: settings, 48 cards at 320×568, game completion, and 60 cards on larger displays.");
} finally {
  try { rmSync(workspace, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 }); } catch {}
}
