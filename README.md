# learning-game-for-baby

Little Sky is a collection of static educational games for young children. Built for my nephew.

## Architecture

- `public/index.html`, `home.css`, `home.mjs`: the main game selection page.
- `public/games/catalogue.mjs`: the list of released games.
- `public/games/<game-name>/`: each game's own HTML, CSS, JavaScript and assets.
- `public/shared/`: neutral CSS, input protection, optional speech and fullscreen helpers. Games own their visual themes and interactions.
- `tests/`: dependency-free tests using Node.js.

There is no backend, build pipeline, account, analytics integration or third-party dependency.

## Night Sky Surprise

Open `/games/night-sky/` for silent keyboard and touch play. Letters choose different matching objects. Numbers, punctuation, Space, arrows and other keys create surprises too. Tap the sky to add an object, tap an object to replay it, or use **Show keys** for the touch keyboard.

Objects appear around the sky, animate for a few seconds, and disappear. At most ten stay active, held keys are throttled, and reduced-motion preferences are respected. Ordinary keys still create surprises while the shared input guard cancels their browser defaults.

## Rainbow Painter

Open `/games/rainbow-painter/` and move the mouse to paint a colourful trail without holding a button. Click to reveal an animated flower, butterfly or star. On touchscreens, slide a finger to paint and tap for a surprise. The playground also accepts Enter or Space when focused.

Paint and surprises gently disappear after a few seconds. The game is silent, limits active paint and objects, respects reduced-motion preferences, and pauses its drawing loop when idle or hidden.

## Little Catch

Open `/games/little-catch/` to catch one slowly falling item at a time. Move the mouse without holding a button, hold the left or right arrow key, or slide a finger to move the bucket along the bottom. Each picture has a visible name, and a successful catch briefly keeps the picture and name above the bucket. Misses gently disappear and play continues. There is no colour matching, score, timer, or sound.

The collection contains 215 distinct labelled objects and shapes. Each play session shuffles the whole collection, shows every item once before reshuffling, and avoids an immediate repeat between cycles. The bucket and pictures stay within the play area on resize. Movement and falling pause when the page loses focus or becomes hidden; reduced-motion preferences disable decorative catch animations.

## Input protection

The homepage and every game use `protectPlay` from `/shared/input-guard.mjs`. It blocks ordinary right-click menus, auxiliary mouse buttons, modified clicks, dragging, text selection, and browser shortcut defaults when the browser delivers cancelable events to the page. Mouse movement, plain left clicks, touch, typing, and keyboard activation of page controls remain usable. Tab cycles within the page instead of moving focus into the browser toolbar.

Escape retains the browser's fullscreen exit. Outside fullscreen, a fresh Escape press returns from a game to the homepage; holding Escape does not repeatedly navigate. On the homepage, another fresh Escape press releases the protection so normal keyboard and mouse actions are available again. Opening a game enables protection again. Use the fullscreen button to keep browser controls out of the play area.

This prevents accidental actions, not access to browser tools or other applications. [Browser and operating-system shortcuts](https://developer.chrome.com/docs/capabilities/web-apis/keyboard-lock) can bypass the page, browser menus remain available, and [Firefox's Shift + right-click](https://developer.mozilla.org/en-US/docs/Web/API/Element/contextmenu_event) can bypass context-menu cancellation. A device kiosk mode is needed for stronger restrictions. No keyboard lock, permission prompt, or attempt to trap the user in fullscreen is used.

## Add a game

1. Create `public/games/<game-name>/index.html` with its own CSS and JavaScript. Use `/shared/base.css` for basic resets if helpful.
2. Add a clear home link (`href="/"`) and call `protectPlay` from `/shared/input-guard.mjs`. Add optional sound/fullscreen controls: import `speak` and `stopSpeech` from `/shared/audio.mjs` and `toggleFullscreen` from `/shared/fullscreen.mjs` if needed. Call browser controls from user interactions; hide fullscreen when unsupported. Keep mute state local to each game.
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
