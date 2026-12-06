import { createWords, dailyPuzzle, freePuzzle, hintCandidates, newGame, score, submit } from "./game.js";

const result = document.querySelector("#result");
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const [bank, additional] = await Promise.all([
    fetch("./data/WordBank.json").then(response => response.json()),
    fetch("./data/AcceptedWords.txt").then(response => response.text()),
  ]);
  const words = createWords(bank, additional.split(/\r?\n/));
  const fixtures = [
    ["2026-11-30", 3, "ACE", 9],
    ["2026-12-01", 3, "ACE", 9],
    ["2026-12-02", 4, "ACID", 17],
    ["2026-12-03", 5, "ABYSS", 66],
    ["2026-12-31", 3, "CAP", 20],
    ["2027-01-01", 4, "BANK", 28],
    ["2027-03-14", 4, "CHEF", 22],
    ["2027-11-07", 5, "HATCH", 40],
    ["2028-02-29", 5, "NERVE", 64],
    ["2030-01-01", 5, "EXTRA", 68],
    ["2040-12-01", 5, "SWEAR", 66],
  ];
  for (const [date, length, answer, target] of fixtures) {
    const puzzle = dailyPuzzle(date, words);
    assert(puzzle.length === length && puzzle.answer === answer && puzzle.target === target, `Daily parity failed for ${date}`);
  }
  assert(score("add") === 9, "Letter scoring failed");
  const game = newGame(dailyPuzzle("2026-12-01", words), words, { guesses: ["ACE"], hintsUsed: 2 });
  assert(game.guesses[0] === "ACE" && game.hintsUsed === 2, "Progress restore failed");
  assert(submit(game, "add", words) === null && game.guesses.includes("ADD"), "Valid guess failed");
  assert(submit(game, "ADD", words) === "Already tried that word", "Duplicate guess accepted");
  assert(submit(game, "ZZZ", words) === "Not in word list", "Invalid word accepted");
  const hints = hintCandidates(game, words);
  assert(!hints.includes("ACE") && !hints.includes("ADD") && hints.every(word => score(word) === 9), "Hint candidates incorrect");
  for (const length of [3, 4, 5]) {
    for (let i = 0; i < 50; i++) assert(freePuzzle(length, words).answer.length === length, "Free-play word length incorrect");
  }
  result.textContent = `PASS: ${fixtures.length} daily fixtures and game behavior`;
} catch (error) {
  console.error(error);
  result.textContent = `FAIL: ${error.message}`;
}
