(() => {
  "use strict";
  // One icon per pair. Identical cards carry the same source and art.
  const yard = "🪁 🪀 ⚽ 🏀 🚲 🛴 🛼 🧸 🎈 🥁 🎨 🎯 🏓 🪣 🧢 🕶️ 🪇 🪭 🧃 🍉 🍋 🥨 🍦 🎒 🏰 🪴 🌻 🍓 🧩 🎲".split(" ");
  const animals = "🐱 🐶 🦊 🐼 🐸 🐵 🦁 🐯 🐨 🐭 🐹 🐰 🐻 🐷 🐮 🦓 🦒 🐘 🦏 🐙 🐢 🦉 🦜 🦋 🐝 🐞 🐧 🦆 🦔 🐋".split(" ");
  const space = "🚀 🛸 🪐 🌕 🌛 ☀️ 🌟 ☄️ 🌍 🌌 🔭 🛰️ 👩‍🚀 👽 🤖 🧲 📡 🌠 ⚡ 💎 🧪 🔬 🧭 🪨 🛡️ 💫 🌀 ⏳ 🌑 🎇".split(" ");
  const shapes = ["●", "■", "▲", "◆", "★", "✚", "⬢", "♥", "⬟", "☾"].flatMap((glyph, index) =>
    ["•", "×", "＋"].map((mark, variant) => ({
      glyph, mark,
      color: ["#f34f66", "#2787da", "#52b971", "#9852e8", "#f6be34"][(index + variant * 2) % 5],
    }))
  );
  globalThis.DyoCards = { yard, animals, space, shapes };
})();
