export const FIRST_DATE = "2026-12-01";
const keys = { 3: "three", 4: "four", 5: "five" };
const dayMs = 86400000;

export function score(word) {
  return [...word.toUpperCase()].reduce((total, char) => {
    const code = char.charCodeAt(0);
    return total + (code >= 65 && code <= 90 ? code - 64 : 0);
  }, 0);
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dayNumber(date) {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / dayMs;
}

export function createWords(bank, additional) {
  const seeds = {};
  const accepted = {};
  for (const length of [3, 4, 5]) {
    const list = bank[keys[length]];
    if (!Array.isArray(list) || !list.length || list.some(word => !/^[A-Z]+$/.test(word))) {
      throw new Error(`Invalid puzzle word list for ${length} letters.`);
    }
    seeds[length] = list;
    accepted[length] = [...new Set([...list, ...additional]
      .filter(word => word.length === length && /^[A-Z]+$/.test(word)))].sort();
  }
  return { seeds, accepted };
}

export function dailyPuzzle(date, words) {
  const day = Math.max(0, dayNumber(date) - dayNumber(FIRST_DATE));
  const length = day % 3 + 3;
  const seeds = words.seeds[length];
  const answer = seeds[day % seeds.length];
  return { length, answer, target: score(answer) };
}

export function freePuzzle(length, words) {
  const candidates = words.seeds[length].filter(word => word.length === length);
  if (!candidates.length) throw new Error(`No ${length}-letter puzzle words available.`);
  const answer = candidates[Math.floor(Math.random() * candidates.length)];
  return { length, answer, target: score(answer) };
}

export function newGame(puzzle, words, progress = {}) {
  const guesses = [...new Set((progress.guesses || []).map(word => word.toUpperCase()))]
    .filter(word => word.length === puzzle.length && words.accepted[puzzle.length].includes(word));
  const validWords = words.accepted[puzzle.length].filter(word => score(word) === puzzle.target);
  return { puzzle, guesses, validWords, hintsUsed: progress.hintsUsed || 0 };
}

export function submit(game, input, words) {
  const word = input.toUpperCase();
  if (game.validWords.length && game.validWords.every(item => game.guesses.includes(item))) {
    return "All words found";
  }
  if (word.length !== game.puzzle.length) return `Fill all ${game.puzzle.length} boxes first`;
  if (game.guesses.includes(word)) return "Already tried that word";
  if (!words.accepted[game.puzzle.length].includes(word)) return "Not in word list";
  game.guesses.push(word);
  return null;
}

export function hintCandidates(game, words) {
  const remaining = game.validWords.filter(word => !game.guesses.includes(word));
  const seeds = new Set(words.seeds[game.puzzle.length]);
  const shuffle = list => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  return [...shuffle(remaining.filter(word => seeds.has(word))),
    ...shuffle(remaining.filter(word => !seeds.has(word)))];
}
