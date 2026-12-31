# Hint Bank

A hint-giving party game for **2–8 players**, played on one shared screen - or in an online multiplayer room, everyone on their own device.

Hint Bank is a **general party game that ships as editions.** You pick an edition from the main menu, then play. Three editions are live today: **Pokémon**, covering the full National Dex and other assorted categories, **Geography**, covering the real world from countries to mountain ranges, and **Books**, covering titles, authors, characters, and places from fairy tales to current fantasy. More are on the way behind the same engine.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="screenshots/menu-dark.png">
  <img src="screenshots/menu-light.png" alt="The main menu: tiles for the Pokémon, Geography, and Books editions, Marvel marked as coming soon, and a box to join a room by its code.">
</picture>

## The idea

One player is the **hinter** and holds a set of secret answers (5 to 10, your call), revealed to them one at a time. They have to get everyone else to guess each answer, but they can only give hints using words from a **Hint Bank** capped at **40 words** for their whole turn. Words in the **Hint Bank** can be used as many times as the **Hinter** would like, even reusing the same hint to get the other players to try again.

However you play, the app is the board, the rulekeeper, and the scoreboard. Hints and guesses happen out loud - unless a multiplayer room switches guesses to typed picks - and the app tracks the Hint Bank, the score, and whose turn it is.

Here is one moment of a typed multiplayer game, first on the hinter's screen, with the secret answer on it:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="screenshots/hinter-dark.png">
  <img src="screenshots/hinter-light.png" alt="The hinter's board: the secret answer, the current three-word hint, a partly filled Hint Bank shading from green to orange, the answers landed so far, the guesses, and the scores.">
</picture>

And on a guesser's screen, where the secret answer never appears:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="screenshots/guesser-dark.png">
  <img src="screenshots/guesser-light.png" alt="A guesser's board at the same moment: the same hint, Hint Bank, landed answers, guesses, and scores, with a box to type a guess and no secret answer.">
</picture>

## Editions

The app opens on a main menu where you pick an edition. An edition is a self-contained bundle - its categories and answers, its display name and accent color, its avatar picks, and its own credits and disclaimers. Every edition has its own address (`/<edition>-edition/`), with its randomizer nested underneath, so you can link straight to the one you play. The engine underneath stays the same; only the content changes.

- **Pokémon** - live, the original edition.
- **Geography** - live, the first from-scratch edition: the real world, filtered by continent.
- **Books** - live: famous books and the people and places in them, filtered by shelf.
- **Marvel** - listed as a "soon" placeholder for now.

## Ways to play

Pick a mode at setup. It locks for the session.

- **In Person: One Device** - the group is in the same room and the hinter holds the phone or tablet. They see the secret answer right on screen.
- **Online: One Device** - built for simple, all included Discord screen-share. The app still deals the answers on the main screen, but the secret one stays covered until the hinter presses and holds to peek.
- **Online: One Device + Randomizer** - the best for streaming. The shared screen is a fully public board (Hint Bank, results, scores), the hinter pulls answers from somewhere private, and types each one in once it's guessed. Nothing secret ever touches the broadcast. Each edition has a built-in randomizer (like the [Pokémon one](https://wrbr0wn.github.io/hintbank/pokemon-edition/randomizer/)), with its own category picker, that can draw answers for the hinter in a separate tab or different device.
- **Online: Multiplayer** - everyone on their own device, no passing. Create a room, share the code or the link (a code typed on the main menu finds the right edition on its own), and every screen stays in sync: the hinter runs the board, everyone else follows a live board that never receives the secret answer, so any guesser's screen is safe to stream. The room picks how guesses happen - out loud on a call, with the hinter marking who got it, or typed, where guessers pick from the pool on their own screen and the game scores it, first correct pick landing the answer. A watch-only board view can sit in a stream capture or on the living room TV. No accounts: a name, an avatar, and a room code.

## Categories

Within an edition, pick one or more answer categories at setup. They mix into a single pool, so a turn can pull from any of them. When the categories you pick carry a tag, a filter appears to narrow the pool - by Generation in Pokémon, by Continent in Geography, by Shelf in Books.

- **Pokémon edition** - Pokémon (the full National Dex), Gym Leaders (every leader and kahuna), Towns & Cities (every mainline settlement), Games, Items (the recognizable picks), Items: Deep Cuts (everything else, for completionists), Badges, and Professors.
- **Geography edition** - Countries and Capitals (the whole map, all the way down to the capitals nobody remembers), plus Landmarks, Rivers & Lakes, and Mountains & Ranges (kept to the recognizable side).
- **Books edition** - Titles, Authors, Characters, and Places. The seven shelves are Classics, Fantasy, Kids, Modern Fiction, Mystery & Horror, Sci-Fi & Dystopian, and Young Adult, so a group can stick to what it has read.

In Randomizer mode, categories are picked on the randomizer page instead of at setup.

## Difficulty & turn length

Two more dials at setup, both optional - the defaults are the original game.

- **Difficulty** picks the hinter's starting cutoff for a full turn: **Easy (30)**, **Regular (25)**, or **Hard (20)**. The lower the cutoff, the sooner the score drains toward zero, so a sharper bank matters more.
- **Answers per turn** sets how many answers a hinter holds, from **5 to 10**, for shorter or longer turns.

The cutoff scales with turn length: the difficulty is the cutoff for a full 10-answer turn, and a shorter turn scales it down in proportion, so a 5-answer turn isn't secretly easier than a 10-answer one. The Hint Bank stays a hard 40 words either way - the cutoff is the lever, not the bank. The Hint Bank's color bands scale to your chosen cutoff, so the gauge always reads true.

## How a game flows

1. Pick an edition from the main menu, then set up the game (players, mode, categories, difficulty, turn length).
2. The hinter knows the current secret answer (1 of however many you set) — shown on screen, or held privately, depending on the mode.
3. They give a **hint**: any selection of one or more words from the Hint Bank, adding any number of new words first if there's room.
4. Every other player gets **one guess**, out loud.
5. Someone's right → the answer is tagged with that player and the next one comes up. Nobody's right → the hinter gives another hint.
6. After every answer is resolved, the finished board stays up to review, then the turn passes to the next hinter.

**Stuck on an answer?** The hinter can **reroll** it for a fresh random one, but each reroll permanently burns one of the 40 Hint Bank slots. Once the bank is full, the hinter can **end the turn**, forfeiting the rest. A full bank already scores `cutoff − 40` (on Regular, `25 − 40 = −15`), so a stalled turn is its own penalty.

## Scoring

- **Hinter:** `cutoff − (Hint Bank entries)`, where the cutoff comes from your difficulty (Regular is `25`). The less hint words and rerolls you have to use the more points you earn. Scores can go negative.
- **Guessers:** `+1` for every answer you personally land. Guessing more than once on a single hint costs `−1` per extra guess.

The hinter rotates so everyone hints once per **session**, and totals carry across the session. Highest score takes the crown!

## Tech

- **React + Vite + TypeScript**, plain CSS Modules. The shared-screen modes need no backend at all.
- **Multiplayer is server-authoritative, in three layers with one source of truth.** A shared protocol module (`src/protocol/`) is imported by both the client and the server - message types, the room state machine, and the role-filtered view each seat may see - so the two can't disagree about the rules of the wire. A Cloudflare Worker (`server/`, one Durable Object per room) runs the same engine the client does, validates every action, and sends each screen only its own view: guesser screens never receive the secret answer, which is what makes any of them safe to stream. The client's network layer (`src/net/`) holds no game state of its own - every screen is a projection of the latest server snapshot, which is also why reconnecting just works.
- **Rooms are anonymous and disposable.** A name, an avatar, a room code, and a reconnect token per device - no accounts, no database. A room lives in its Durable Object, idles for free, and deletes everything it knows when it expires.
- Light and dark themes, following your system setting by default and remembering your choice after that. The toggle works on every screen, including the randomizer.
- The rules live in a small, self-contained engine (`src/engine/`) that's edition-agnostic; it knows nothing about Pokémon or any other content.
- Editions are self-contained bundles: each declares its own categories, identity, avatars, and credits in `src/editions/`, with assets under `public/editions/<id>/`. Adding an edition is a drop-in, the same way adding a category is.
- Every page is its own entry: the menu, each edition's game, and each edition's randomizer.
- Pokémon names and sprites are bundled locally under `public/editions/pokemon/`; Geography, Books, and the non-Dex categories are hand-curated bundled data.
- Static build, deployed via GitHub Pages.

## Running it

Run `npm install` first on a fresh checkout, then:

- `npm run dev` — play locally.
- `npm test` — run the client and engine test suite.
- `npm run test:worker` — run the multiplayer worker's suite, in a real workerd runtime.
- `npm run build` — produce the static build.
- `npm run check` — run everything that has to pass before shipping: lint, type checks, both test suites, the build, and a browser test that plays a two-player game. Pull requests and the site's deploy run the same command.
- `npm run test:browser` — run the browser test alone. It starts its own room server on port 8787, so stop yours first.
- `npm run screenshots` — retake the pictures in this README and replace the old ones. It uses the browser test's setup, so port 8787 has to be free here too.
- `npm run deploy:server` — run the full check, then deploy the room server only if it passed.

The browser test and the screenshots need a one-time `npx playwright install chromium`, and again after a Playwright update.

Multiplayer in dev needs the room server running too: `npx wrangler dev` from `server/`, and the Vite dev server proxies to it, so both halves run locally with no config. A production build points at a deployed worker via `VITE_ROOMS_URL`.

## Roadmap

Three editions are fully playable across all four modes (In Person, Online: One Device, Online + Randomizer, and Online: Multiplayer): Pokémon with eight categories, Geography with five, and Books with four. The editions architecture is proven, with Marvel listed as "soon." Still ahead: building out that edition.

## Credit

Credits are per-edition. The Pokémon edition is an unofficial, fan-made adaptation, not affiliated with Nintendo, Game Freak, or The Pokémon Company; its names and sprites belong to their respective owners, with data and sprites via PokéAPI. It began from a one-off video, "Guess The Pokemon But Use The FEWEST Hints!", which invited anyone to build a web version. The Books edition is also an unofficial fan project; its titles, characters, and places belong to their respective owners. Editions built from scratch, like Geography, carry their own credits, or none.
