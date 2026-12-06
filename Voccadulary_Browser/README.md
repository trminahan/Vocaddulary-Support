# Vocaddulary for the browser

This is a standalone static website. It uses the same puzzle seed order and
local-date calculation as the iOS and Android apps. Daily progress and
settings are stored in the browser on the current device; they do not sync
between devices or apps. Hints require an internet connection.

## Run locally

From this directory, run:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Use a web server rather than opening `index.html`
directly so that the browser can load the word lists.

To run the game-logic checks, visit http://localhost:8000/tests.html while
the server is running.

## Publish with GitHub Pages

Create a GitHub repository for this directory, upload its contents, then in
repository **Settings > Pages**, choose **Deploy from a branch**, select the
default branch and `/ (root)`, and save. GitHub provides the published URL.
All asset paths are relative, so the site also works under a repository path.

Keep `data/WordBank.json` unchanged: its order determines the daily puzzles.
Before publishing, review the word-list provenance and the dictionary
provider's terms, definition licensing, attribution, and privacy practices.
The links shown with hints do not by themselves guarantee compliance. See
`data/WordLists.md` for existing provenance notes; its statement that the app
does not display definition metadata predates this browser version.
