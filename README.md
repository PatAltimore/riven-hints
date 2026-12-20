# Riven hint companion

A phone-first, offline hint page for the original Riven (1997). See [plan.md](plan.md).

## Run it

    npm install
    npm run dev      # local dev server
    npm test
    npm run build    # output in dist/

Offline use only works in a built copy: `npm run build`, then `npm run preview`.

## Deploy

1. Push this folder to a public GitHub repo on the `main` branch.
2. In the repo, set Settings → Pages → Source to **GitHub Actions**.
3. Open the Pages address in Safari on your iPhone, then Share → Add to Home Screen.

Add to Home Screen first and use the app from there: Safari and the Home Screen app keep separate data.

## Write hints

Each island is one file in `data/`. Temple, Jungle, Boiler and Survey Islands are drafted from online guides; check them against your game.
The other islands still say "Placeholder". For each sticking point, set
`title` (where you are, not what to do), `vagueTitle` (shown on later islands until opened), `needsFirst`
(ids of stops to solve first) and the hint texts. Keep `id` values unchanged once you have progress saved.
The stop counts are starting guesses: add or remove stops to match your game.
