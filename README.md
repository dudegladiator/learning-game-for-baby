# learning-game-for-baby

Little Sky is a collection of static educational games for young children. Built for my nephew.

## Architecture

- `public/index.html`, `home.css`, `home.mjs`: the main game selection page.
- `public/games/catalogue.mjs`: the list of released games.
- `public/games/<game-name>/`: each game's own HTML, CSS, JavaScript and assets.
- `public/shared/`: neutral CSS, optional speech and fullscreen helpers. Games own their visual themes and interactions.
- `tests/`: dependency-free tests using Node.js.

There is no backend, build pipeline, account, analytics integration or third-party dependency.

## Add a game

1. Create `public/games/<game-name>/index.html` with its own CSS and JavaScript. Use `/shared/base.css` for basic resets if helpful.
2. Add a clear home link (`href="/"`) and optional sound/fullscreen controls. Import `speak` and `stopSpeech` from `/shared/audio.mjs` and `toggleFullscreen` from `/shared/fullscreen.mjs` if needed. Call browser controls from user interactions; hide fullscreen when unsupported. Keep mute state local to each game.
3. When the game is playable, add an entry to `public/games/catalogue.mjs`, for example:

   ```js
   { name: 'Alphabet', icon: 'ABC', color: '#dceeff', url: '/games/alphabet/' }
   ```

4. Run the tests and check keyboard, touch and responsive behavior. Prefer large buttons, clear instructions, gentle motion, and no time pressure.

## Local development

Use Node.js 22 (or another version supporting `node --test`) and Python 3.

```sh
node --test
python3 -m http.server 8000 --directory public
```

Open `http://localhost:8000`. Use a static server instead of opening the HTML file directly, because the site uses ES modules and root-relative URLs.

## Cloudflare Pages

Import the GitHub repository in Workers & Pages, then configure:

- Production branch: `main`
- Framework preset: None
- Root directory: repository root
- Build command: `exit 0` (no build needed)
- Build output directory: `public`

Cloudflare deploys the static files. Future games become available after their PRs merge and a deployment completes.
