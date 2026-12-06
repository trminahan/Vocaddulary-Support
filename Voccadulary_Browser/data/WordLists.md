# Word lists

`WordBank.json` is the original puzzle-seed list. Its contents and order
determine daily puzzles; do not reorder or expand it without a migration.

`AcceptedWords.txt` contains the 3-, 4-, and 5-letter ASCII words from the
public-domain ENABLE word list, created by M. Cooper and contributors. Source:
https://github.com/dolph/dictionary/blob/233d25a56b9ac8bef906916ccf091a976995cce0/enable1.txt.
The source is filtered by length, uppercased, deduplicated and sorted. Its
original SHA-256 is `3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89`.

The app also accepts correctly sized words from the original seed list. This
broader list includes uncommon words and inflections, but no finite word list
includes every valid English word. Definitions are still fetched separately
and may not be available for every accepted word. Hints try other unfound,
matching words when the dictionary API has no definition for a candidate.
An internet connection is required for hints.

The hint service uses Free Dictionary API (https://dictionaryapi.dev/).
Sample responses identify Wiktionary as a source and CC BY-SA 3.0 as their
license. The app currently displays definitions without their source or
license information. Before release, review the license and attribution
requirements for each definition, and confirm the API provider's terms and
data-handling practices; these have not been verified.
