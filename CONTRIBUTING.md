# Working on ChatGPT Bulk Delete

The extension runs from source. Load the project root as an unpacked extension, or open `demo/index.html` for a local history that resets each time you reload. Prefer sample data for reproductions.

## Run checks

Use Node.js 22 or newer. The unit tests have no external dependencies.

```sh
npm test
```

For end-to-end checks of the offline demo, install Playwright locally. The extension itself has no npm dependencies.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
npm run test:browser
```

You can set `CHROME_PATH` to an installed Chrome executable instead of downloading Chromium. Set `CAPTURE=demo/preview.png` in your environment to regenerate the README screenshot using the test fixture.

## Code map

- `background.js` opens the manager on demand.
- `core.js` validates responses and sends individual chat requests.
- `history.js` holds selection, filtering, pagination and batch state.
- `view.js` contains the static template, icons and styles. `panel.js` wires it to the active page or the offline fixture.
- `tests/` covers transport, selection rules and the browser flow.

For a behavior change, include a reproduction and a test. Use synthetic titles in screenshots. Verify that protected chats stay excluded, review includes hidden selections, and failed writes stop the batch. Keep permissions minimal and render every title as text.
