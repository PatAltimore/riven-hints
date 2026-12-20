# Riven hint companion: plan and features

Dec 20, 2026 · @Pat

## Core idea

A free, phone-first web page that gets you unstuck in the original Riven (1997, iPhone port) without spoiling anything you didn’t ask for. You pick where you are, and the app gives you the smallest nudge first. Each extra tap reveals a bit more, up to the full answer.

- **Free:** static site on GitHub Pages, no server, no paid AI, no accounts.
- **Spoiler-safe by default:** puzzles, hints and even some puzzle names stay hidden until you open them.
- **Your progress stays on your phone:** saved in the browser, with an export button for backup.
- **Works offline:** add it to your iPhone Home Screen and it opens without a signal.
- **Not covered:** the 2024 remake, whose puzzles differ in places.

## First version features

Version 1 is four things: a hint ladder, a progress tracker, a clue notebook and offline use on iPhone. Everything else waits.

| Feature | What it does | Why it’s in v1 |
| --- | --- | --- |
| Island and puzzle picker | Pick an island, then a sticking point named by where you are (“the rotating room”), not by its answer | Gets you to the right hint in two taps |
| Hint ladder | 3 to 5 hints per sticking point, from a gentle nudge to the full answer, one tap each | The core of the app |
| Progress tracker | Mark sticking points as not started, stuck or solved; shows a count per island | Tells you where you left off between sessions |
| Clue notebook | Notes, symbol sketches and photos from your camera roll, tagged by island | Riven’s clues are spread across islands, so you need one place to keep them |
| Spoiler guard | Later hints blurred until tapped; a “hide solved islands” switch | Stops your eye from catching the answer |
| Offline on iPhone | Add to Home Screen, works with no signal, data saved in the browser | You play on the same phone |
| Backup | Export and import your progress and notes as one file | Safari can clear site data, so a backup protects your notes |

## How hints work

Hints are grouped by island, then by sticking point, and each sticking point has the same five-step ladder. This doc names the islands but no puzzles past the opening area, so it is safe to read.

**The map.** The original Riven has five main islands plus a few side Ages reached by linking books. Name sticking points by where you stand, the way fan hint guides do (“the rotating room”, “the strange device near the cage”), so a name never gives away what to do.

| Group | Roughly how many sticking points |
| --- | --- |
| Temple Island (start) | 8 to 9 |
| Jungle Island | 9 to 10 |
| Boiler Island | 3 to 4 |
| Survey Island | 4 to 5 |
| Prison Island and side Ages | 3 to 5 |
| Endgame | 1 to 2 |

Counts come from the island breakdown in [Myst Journey’s Riven hints](https://mystjourney.com/riven/hints); your own list can differ.

**The ladder.** Every sticking point uses the same steps, so you always know how much you’re about to see:

1. **Are you ready?** Says whether you can solve this now, or need something from elsewhere first. Riven often hides the answer on another island, so this one hint saves hours.
2. **Where to look:** points you to the right spot, nothing more.
3. **What to notice:** names the detail that matters.
4. **How it connects:** links that detail to the puzzle.
5. **Full answer:** the exact steps, behind an extra “Are you sure?” tap.

**Spoiler rules.**

- Islands you haven’t reached stay hidden until you tap “I’ve reached this island”.
- Sticking point names on later islands stay vague.
- Each hint opens only after the one before it.
- Hint text is written fresh in your own words, never copied from a walkthrough.

## Progress tracker and clue notebook

The tracker shows where you are; the notebook holds what you’ve found. Both live only on your phone.

**Progress tracker**

- Each sticking point has a status: not started, stuck or solved.
- The app also records how far up the ladder you went (“solved with hint 2”).
- The home screen shows each reached island with a count, such as “Jungle Island: 4 of 9 solved”.
- A “Pick up where I left off” button opens your last stuck point.

**Clue notebook**

- Free-text notes, tagged by island and optionally linked to a sticking point.
- Photos from your camera roll (a screenshot of a symbol, a colour pattern or a map), shrunk before saving so storage stays small.
- A simple sketch pad for copying symbols with your finger.
- A symbol sheet: a grid of blank tiles you fill in as you learn what each symbol means.
- Search across all notes.

## Free stack and hosting

Host a static site on GitHub Pages, like the pentomino game. It costs nothing and needs no server, database or AI service.

| Part | Choice | Cost |
| --- | --- | --- |
| Hosting | GitHub Pages from a public repo, deployed by a GitHub Actions workflow | Free |
| Build | Vite with plain TypeScript (no framework needed for this size) | Free |
| Hint content | One JSON file per island in the repo, loaded at start | Free |
| Progress | `localStorage` (small, simple) | Free |
| Notes and photos | IndexedDB through the small `idb-keyval` library | Free |
| Offline and Home Screen | Web app manifest plus a service worker (`vite-plugin-pwa`) | Free |

Two things to know:

- **Pages needs a public repo** on a free GitHub plan. That’s fine here: the repo holds only hint text, never your notes, which stay on your phone.
- **Safari can clear website data** for a site you haven’t opened in a while. Adding the app to your Home Screen and asking the browser to keep storage (`navigator.storage.persist()`) both help, and the export button covers the rest.

## Data model

Hint content ships with the app as JSON. Your progress and notes are separate and stay on your phone, so changing a hint never touches your saves.

**Hint content** (`/data/temple.json`, one file per island)

```json
{
  "id": "temple",
  "name": "Temple Island",
  "order": 1,
  "hiddenUntilReached": false,
  "stops": [
    {
      "id": "temple-rotating-room",
      "title": "The rotating room",
      "vagueTitle": "A room that moves",
      "needsFirst": [],
      "hints": [
        { "level": 1, "kind": "ready",   "text": "..." },
        { "level": 2, "kind": "where",   "text": "..." },
        { "level": 3, "kind": "notice",  "text": "..." },
        { "level": 4, "kind": "connect", "text": "..." },
        { "level": 5, "kind": "answer",  "text": "..." }
      ]
    }
  ]
}
```

- `needsFirst` lists other stops to solve before this one, which feeds the “Are you ready?” hint.
- `vagueTitle` is shown until you open the stop, for later islands.

**Your progress** (`localStorage`, key `riven.progress`)

```json
{
  "reachedIslands": ["temple", "jungle"],
  "stops": { "temple-rotating-room": { "status": "solved", "hintsSeen": 2 } },
  "lastStop": "jungle-school"
}
```

**Your notes** (IndexedDB, one record per note)

```json
{ "id": "n_172", "island": "jungle", "stop": null, "text": "...", "photo": "<Blob>", "created": "2026-12-20" }
```

The export button bundles progress and notes (photos as base64) into one `.json` file.

## Trade-off: no automatic screenshot reading

Without a paid AI model, the app can’t look at a screenshot and work out where you are. You pick the island and sticking point yourself, which takes two taps.

When the ladder doesn’t cover your spot, paste the screenshot into a Claude chat and ask for a nudge without spoilers. A “Copy a prompt for Claude” button can make that quicker by copying text like “I’m playing the original 1997 Riven on Jungle Island and I’m stuck at this spot. Give me the smallest hint first.”

## Later ideas

All of these are free and can be added once version 1 works.

- **Symbol decoder:** a tap-to-build tool for working out the game’s number symbols, and checking your guess without giving away the answer.
- **Island map:** a simple drawn map of each island with tappable sticking points.
- **“What did I miss?” checklist:** for each island, a list of things worth looking at, written as questions.
- **Story recap:** a short, spoiler-safe summary of what you’ve learned so far, unlocked by your progress.
- **Journal search:** pages you’ve read in the in-game journals, kept as notes you can search.
- **Dark mode tuned for night play:** low brightness so the phone doesn’t glare beside the game.
- **Remake pack:** a second set of JSON files for the 2024 remake, if you ever play it.
- **Share a hint:** a link that opens one hint at one level, for a friend who’s stuck.

## Build order for Claude Code

Build in six steps, each small enough for one Claude Code session and testable on your iPhone before the next. Hand each step over as written.

1. **Scaffold and deploy.** “Create a Vite + TypeScript static site called riven-hints, with a GitHub Actions workflow that deploys it to GitHub Pages. Mobile-first layout for iPhone Safari, with a dark theme.”
2. **Hint data and ladder.** “Load island JSON files from /data using this schema \[paste the Data model section\]. Show islands, then sticking points, then a hint ladder that reveals one level per tap, with a confirm step before the last level. Add a sample Temple Island file with placeholder hints.”
3. **Progress tracker.** “Save each sticking point’s status and hints seen in localStorage. Show solved counts per island, a ‘Pick up where I left off’ button, and hide islands until I mark them reached.”
4. **Clue notebook.** “Add a notebook stored in IndexedDB with idb-keyval: text notes tagged by island, photos from the camera roll resized to 1200px wide, a finger sketch pad and search.”
5. **Offline and backup.** “Make it an installable web app with vite-plugin-pwa so it works offline from the Home Screen, call navigator.storage.persist(), and add export and import of progress and notes as one JSON file.”
6. **Write the hints.** Fill in one island at a time as you play. You can write them yourself, or ask Claude to draft fresh five-step hints for one sticking point in its own words and check them against what you see in the game.

**Sources:** [Myst Journey: Riven hints](https://mystjourney.com/riven/hints) for how fans group the 1997 puzzles by island; [Wikipedia: Riven](https://en.wikipedia.org/wiki/Riven) for editions and the five-island setting.
