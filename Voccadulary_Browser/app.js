import { FIRST_DATE, createWords, dailyPuzzle, freePuzzle, hintCandidates, localDate, newGame, score, submit } from "./game.js";

const app = document.querySelector("#app");
const defaultSettings = { showKeyboardValues: false, showInputTotal: false, alphabeticalKeyboard: false };
const state = {
  screen: "home", previous: "home", words: null, game: null, date: null, letters: [],
  selected: 0, length: 5, month: localDate().slice(0, 7), settings: { ...defaultSettings },
  error: "", notice: "", dialog: null, hintLoading: false, hintController: null,
};

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const correctWords = game => game.guesses.filter(word => score(word) === game.puzzle.target);
const exhausted = game => game.validWords.length > 0 && correctWords(game).length === game.validWords.length;
const progressKey = date => `vocaddulary.daily.${date}`;

function readStorage(key) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? null : JSON.parse(value);
  } catch (error) {
    console.error("Could not read saved data", error);
    state.notice = "Saved data could not be read. Browser storage may be unavailable.";
    return null;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Could not save data", error);
    state.notice = "Could not save progress or settings. Check your browser's storage settings.";
  }
}

function saveProgress() {
  if (state.date) saveStorage(progressKey(state.date), {
    guesses: state.game.guesses, hintsUsed: state.game.hintsUsed,
  });
}

function cancelHint() {
  state.hintController?.abort();
  state.hintController = null;
  state.hintLoading = false;
  state.dialog = null;
}

function startGame(puzzle, date = null) {
  cancelHint();
  state.date = date;
  const saved = date ? readStorage(progressKey(date)) : null;
  state.game = newGame(puzzle, state.words, saved || {});
  state.letters = Array(puzzle.length).fill("");
  state.selected = 0;
  state.error = "";
  state.screen = "game";
  render();
}

function back() {
  cancelHint();
  if (state.screen === "settings") state.screen = state.previous;
  else if (state.screen === "game") state.screen = state.date ? "home" : "picker";
  else state.screen = "home";
  render();
}

function header(title, extra = "") {
  return `<header class="header"><button class="icon" data-action="back" aria-label="Back">←</button>
    <h1>${title}</h1><div class="header-actions">${extra}</div></header>`;
}

function home() {
  return `<div class="home"><div class="brand"><h1>VOCADDULARY</h1>
    <p>Add the letters to find the word</p><strong>A + D + D = 9</strong></div>
    <nav class="menu" aria-label="Game modes">
      <button class="menu-card primary" data-action="daily"><b>Daily Puzzle</b><span>One puzzle a day, same for everyone</span></button>
      <button class="menu-card" data-action="picker"><b>Free Play</b><span>Choose your word length and play endlessly</span></button>
      <button class="menu-card" data-action="history"><b>History</b><span>View your past daily puzzle results</span></button>
    </nav></div>`;
}

function picker() {
  return `${header("FREE PLAY")}<section class="picker"><p>Choose your word length</p>
    <div class="lengths">${[3, 4, 5].map(length => `<button data-action="length" data-value="${length}"
      class="${state.length === length ? "selected" : ""}" aria-pressed="${state.length === length}">${length}</button>`).join("")}</div>
    <button class="pill" data-action="play">Play</button></section>`;
}

function gameView() {
  const game = state.game;
  const found = correctWords(game).length;
  const done = exhausted(game);
  const actions = `${state.date && found ? '<button class="icon" data-action="share" aria-label="Share">↗</button>' : ""}
    ${state.date ? '<button class="icon" data-action="history" aria-label="History">▦</button>' : ""}
    <button class="icon" data-action="settings" aria-label="Settings">⚙</button>`;
  const rows = state.settings.alphabeticalKeyboard
    ? ["ABCDEFGHI", "JKLMNOPQR", "STUVWXYZ⌫"] : ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM⌫"];
  return `${header("VOCADDULARY", actions)}
    <div class="game">
      <div class="toolbar"><button class="pill" data-action="hint" ${state.hintLoading || done ? "disabled" : ""}>${state.hintLoading ? "Loading…" : "Hint"}</button></div>
      <div class="scorecard">
        <div><span>TARGET SCORE</span><strong>${game.puzzle.target}</strong></div>
        <div><span>WORD LENGTH</span><strong>${game.puzzle.length}</strong></div>
        <div><span>FOUND</span><strong>${found}/${game.validWords.length}</strong></div>
      </div>
      <p class="score-help">A=1 &nbsp; B=2 &nbsp; C=3 … Z=26</p>
      <div class="guesses">${game.guesses.length ? game.guesses.map(word =>
        `<div class="guess ${score(word) === game.puzzle.target ? "correct" : ""}"><b>${escapeHtml(word)}</b><span>= ${score(word)} ${score(word) === game.puzzle.target ? "✓" : "×"}</span></div>`
      ).join("") : '<p class="muted">Your guesses will appear here</p>'}</div>
      ${done ? '<p class="success">All words found!</p>' : ""}
      <p class="error" role="status">${escapeHtml(state.error)}</p>
      <div class="entry">${state.letters.map((letter, index) =>
        `<button class="box ${index === state.selected ? "active" : ""}" data-action="box" data-value="${index}"
          aria-label="Letter ${index + 1}${letter ? `: ${letter}` : ": empty"}" draggable="${Boolean(letter)}"
          data-letter="${letter}" data-source="${index}">${letter}</button>`).join("")}
        <button class="submit" data-action="submit" aria-label="Submit word" ${done ? "disabled" : ""}>✓</button>
      </div>
      ${state.settings.showInputTotal ? `<p class="score-help">Current total: ${score(state.letters.join(""))}</p>` : ""}
      <div class="keyboard">${rows.map(row => `<div class="key-row">${[...row].map(char =>
        `<button class="key" data-action="key" data-value="${char}" ${char !== "⌫" ? `draggable="true" data-letter="${char}"` : ""}
          aria-label="${char === "⌫" ? "Delete" : char}">${char}${state.settings.showKeyboardValues && char !== "⌫" ? `<small>${score(char)}</small>` : ""}</button>`
      ).join("")}</div>`).join("")}</div>
    </div>`;
}

function history() {
  const today = localDate();
  const [year, month] = state.month.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const title = new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  let cells = "<span></span>".repeat(firstDay);
  for (let day = 1; day <= days; day++) {
    const date = `${state.month}-${String(day).padStart(2, "0")}`;
    const eligible = date >= FIRST_DATE && date <= today;
    const progress = eligible ? readStorage(progressKey(date)) : null;
    const won = progress?.guesses?.some(word => score(word) === dailyPuzzle(date, state.words).target);
    const color = won ? (progress.hintsUsed ? "hinted" : "won") : "";
    cells += `<button class="day ${color}" data-action="date" data-value="${date}" ${eligible ? "" : "disabled"}
      aria-label="${date}${won ? ", solved" : ""}">${day}</button>`;
  }
  return `${header("HISTORY")}<section class="history">
    <div class="month"><button data-action="month" data-value="-1" aria-label="Previous month" ${state.month <= FIRST_DATE.slice(0, 7) ? "disabled" : ""}>‹</button>
      <h2>${escapeHtml(title)}</h2><button data-action="month" data-value="1" aria-label="Next month" ${state.month >= today.slice(0, 7) ? "disabled" : ""}>›</button></div>
    <div class="calendar">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => `<span>${day}</span>`).join("")}${cells}</div>
    <p class="score-help">Green: won &nbsp; Orange: won with hint &nbsp; Gray: not won</p></section>`;
}

function settings() {
  const options = [
    ["showKeyboardValues", "Show point values on keyboard", "Displays each letter's value beneath the key"],
    ["showInputTotal", "Show running point total", "Shows the sum as you build your word"],
    ["alphabeticalKeyboard", "Alphabetical keyboard", "Arranges keys A–Z instead of QWERTY"],
  ];
  return `${header("Settings")}<section class="settings">${options.map(([key, title, description]) =>
    `<label><span><b>${title}</b><small>${description}</small></span><input type="checkbox" data-setting="${key}" ${state.settings[key] ? "checked" : ""}></label>`
  ).join("")}</section>`;
}

function render() {
  const screens = { home, picker, game: gameView, history, settings };
  app.innerHTML = `${state.notice ? `<div class="notice" role="alert">${escapeHtml(state.notice)}</div>` : ""}
    ${screens[state.screen]()}${state.dialog || ""}`;
}

function place(letter) {
  if (exhausted(state.game)) return;
  state.letters[state.selected] = letter;
  const next = state.letters.findIndex((value, index) => index > state.selected && !value);
  if (next !== -1) state.selected = next;
  state.error = "";
  render();
}

function removeLetter() {
  if (exhausted(state.game)) return;
  if (!state.letters[state.selected] && state.selected > 0) state.selected--;
  state.letters[state.selected] = "";
  state.error = "";
  render();
}

function submitWord() {
  state.error = submit(state.game, state.letters.join(""), state.words) || "";
  if (!state.error) {
    saveProgress();
    state.letters.fill("");
    state.selected = 0;
  }
  render();
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? escapeHtml(url.href) : null;
  } catch {
    return null;
  }
}

function hintDialog(definition) {
  const license = definition.license?.name;
  const licenseUrl = safeUrl(definition.license?.url);
  const sources = (definition.sourceUrls || []).map(safeUrl).filter(Boolean);
  return `<div class="overlay"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <h2 id="dialog-title">Hint</h2><p>${escapeHtml(definition.text)}</p>
    ${license ? `<p class="muted">License: ${escapeHtml(license)}</p>` : ""}
    ${licenseUrl ? `<p><a href="${licenseUrl}" target="_blank" rel="noopener noreferrer">View license</a></p>` : ""}
    ${sources.map(url => `<p><a href="${url}" target="_blank" rel="noopener noreferrer">View source (may reveal the word)</a></p>`).join("")}
    ${!license && !sources.length ? '<p class="muted">Source and license information was not provided.</p>' : ""}
    <button class="pill" data-action="close">Close</button></div></div>`;
}

async function hint() {
  if (state.hintLoading || exhausted(state.game)) return;
  const game = state.game;
  const controller = new AbortController();
  state.hintController = controller;
  state.hintLoading = true;
  state.error = "";
  render();
  let timeout;
  try {
    for (const word of hintCandidates(game, state.words)) {
      timeout = setTimeout(() => controller.abort("timeout"), 10000);
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`, { signal: controller.signal });
      clearTimeout(timeout);
      if (response.status === 404) continue;
      if (!response.ok) throw new Error(`Dictionary service returned HTTP ${response.status}`);
      const entries = await response.json();
      if (!Array.isArray(entries)) throw new Error("The dictionary returned an invalid response.");
      for (const entry of entries) {
        for (const meaning of entry.meanings || []) {
          for (const item of meaning.definitions || []) {
            if (typeof item.definition === "string" && item.definition.trim() && !game.guesses.includes(word)) {
              game.hintsUsed++;
              saveProgress();
              state.dialog = hintDialog({ text: item.definition.trim(), license: entry.license, sourceUrls: entry.sourceUrls });
              return;
            }
          }
        }
      }
    }
    state.error = "No definitions are available for the remaining words.";
  } catch (error) {
    if (controller.signal.aborted && controller.signal.reason !== "timeout") return;
    console.error("Hint lookup failed", error);
    state.error = "Couldn't load a definition. Check your connection and try again.";
  } finally {
    clearTimeout(timeout);
    if (state.hintController === controller) {
      state.hintController = null;
      state.hintLoading = false;
      render();
    }
  }
}

function share() {
  const game = state.game;
  const found = correctWords(game).length;
  const text = `Check out today's Vocaddulary!\n${state.date} • ${game.puzzle.length} letters • ${game.puzzle.target} points\n\n${found} ${found === 1 ? "word" : "words"} found\n${game.hintsUsed ? `${game.hintsUsed} hint${game.hintsUsed === 1 ? "" : "s"} used` : "No hints used"}\n\nCan you beat it?`;
  state.dialog = `<div class="overlay"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <h2 id="dialog-title">Share daily puzzle</h2><p>Select and copy your result:</p><textarea readonly aria-label="Share text">${escapeHtml(text)}</textarea>
    <button class="pill" data-action="close">Close</button></div></div>`;
  render();
}

app.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  const { action, value } = button.dataset;
  switch (action) {
    case "back": back(); return;
    case "daily": {
      const today = localDate();
      startGame(dailyPuzzle(today, state.words), today);
      return;
    }
    case "picker": state.screen = "picker"; break;
    case "history": cancelHint(); state.month = localDate().slice(0, 7); state.screen = "history"; break;
    case "settings": state.previous = state.screen; state.screen = "settings"; break;
    case "length": state.length = Number(value); break;
    case "play": startGame(freePuzzle(state.length, state.words)); return;
    case "date": startGame(dailyPuzzle(value, state.words), value); return;
    case "month": {
      const [year, month] = state.month.split("-").map(Number);
      state.month = localDate(new Date(year, month - 1 + Number(value), 1)).slice(0, 7);
      break;
    }
    case "box": state.selected = Number(value); break;
    case "key": if (value === "⌫") removeLetter(); else place(value); return;
    case "submit": submitWord(); return;
    case "hint": hint(); return;
    case "share": share(); return;
    case "close": state.dialog = null; break;
  }
  render();
});

app.addEventListener("change", event => {
  const key = event.target.dataset.setting;
  if (key && key in defaultSettings) {
    state.settings[key] = event.target.checked;
    saveStorage("vocaddulary.settings", state.settings);
    render();
  }
});

document.addEventListener("keydown", event => {
  if (state.screen !== "game" || state.dialog || event.ctrlKey || event.altKey || event.metaKey ||
      event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  if (/^[a-z]$/i.test(event.key)) { event.preventDefault(); place(event.key.toUpperCase()); }
  else if (event.key === "Backspace") { event.preventDefault(); removeLetter(); }
  else if (event.key === "Enter" && event.target.tagName !== "BUTTON") { event.preventDefault(); submitWord(); }
});

app.addEventListener("dragstart", event => {
  const element = event.target.closest("[data-letter]");
  if (element?.dataset.letter) {
    event.dataTransfer.setData("text/plain", JSON.stringify({ letter: element.dataset.letter, source: element.dataset.source }));
  }
});
app.addEventListener("dragover", event => {
  if (event.target.closest(".box")) event.preventDefault();
});
app.addEventListener("drop", event => {
  const box = event.target.closest(".box");
  if (!box || state.screen !== "game" || exhausted(state.game)) return;
  event.preventDefault();
  try {
    const { letter, source } = JSON.parse(event.dataTransfer.getData("text/plain"));
    const target = Number(box.dataset.value);
    if (!/^[A-Z]$/.test(letter) || !Number.isInteger(target) || target < 0 || target >= state.letters.length) return;
    if (source !== undefined) {
      const sourceIndex = Number(source);
      if (!Number.isInteger(sourceIndex) || sourceIndex < 0 || sourceIndex >= state.letters.length ||
          state.letters[sourceIndex] !== letter) return;
      if (sourceIndex !== target) state.letters[sourceIndex] = "";
    }
    state.letters[target] = letter;
    state.selected = target;
    state.error = "";
    render();
  } catch (error) {
    console.error("Could not move letter", error);
    state.error = "Could not move that letter.";
    render();
  }
});

async function initialize() {
  try {
    const responses = await Promise.all([fetch("./data/WordBank.json"), fetch("./data/AcceptedWords.txt")]);
    if (responses.some(response => !response.ok)) throw new Error("Could not load the word lists.");
    const [bank, additional] = await Promise.all([responses[0].json(), responses[1].text()]);
    state.words = createWords(bank, additional.split(/\r?\n/));
    const saved = readStorage("vocaddulary.settings");
    if (saved && typeof saved === "object") {
      for (const key of Object.keys(defaultSettings)) {
        if (typeof saved[key] === "boolean") state.settings[key] = saved[key];
      }
    }
    render();
  } catch (error) {
    console.error("Could not start Vocaddulary", error);
    app.innerHTML = `<p role="alert">Could not load Vocaddulary. Check that the word lists are available and reload the page.</p>`;
  }
}

initialize();
