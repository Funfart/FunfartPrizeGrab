# Funfart Arcade — modular game and NFT reward development kit

> Current release: [Player Progression & Arcade Services](PROGRESSION-ARCADE-SERVICES-RELEASE.md). The original scope below records the earlier modular milestone; use the current release for room layout, profile progression, and deployment.

## Development scope

Baseline: checksum-verified
FunfartPrizeGrab_Claw_Grab_NFT_Reward_Integration_Development.zip.
The previous build and all historical files are preserved. This release
replaces the single-game reward handoff with a reusable game registry and
host. Claw Grab is still the active game; Combo Challenge remains a
coming-soon cabinet in the default configuration. A working optional
Combo Challenge starter game is provided for integration tests and learning.

The existing contract address/ABI, wallet connections, network, live mint fee,
mint selection and receipt/event verification, ticket redemption, recycle,
inventory reads and metadata logic are unchanged. The standalone Prize Grab,
Redeem, Recycle and Collection stations remain available. All prior sprite
and pixel-art assets remain byte-identical. No smart contract deployment,
upgrade, NFT issuance, wallet signature or live transaction was performed.

## Architecture

    arcade-registry.js (trusted local manifest)
      -> shop-engine.js (cabinet geometry & interaction)
      -> shop-render.js / shop-ui.js (artwork, movement, controls)
      -> arcade-game-host.js (one shared game modal and session lifecycle)
         -> claw-ui.js (Claw Grab adapter)
         -> games/combo-demo.js (optional sample; loaded on demand)
      -> shared victory choices (Random NFT / Redeem NFT)
      -> existing index.html transaction-review overlay
      -> original contract calls, wallet consent, confirmed reward and refresh

A module only creates and updates its own local game state. The host owns
the modal, animation loop, keyboard, pointer and standard gamepad input,
restart, exit, victory gating and reward choice. A winning round is frozen
until the player explicitly selects a review option. Only the currently
active local round can hand off a reference to the review bridge. A stale
click, loading error, disabled cabinet, canceled load, or previous round
cannot open review. Returning from a review before attempting a transaction
restores the same win. After an enabled transaction action, closing review
returns to the arcade. Wallet, fees, supply and ticket rules are never
overridden by game code.

Important: **"unlock" means local UI access to the normal paid mint or
ticket redemption, not a free NFT, ticket or enforceable claim.** The
game result is a local simulation, not a trusted on-chain win proof.
The host does not give its modules a signer, Web3 contract instance or
payment callbacks. However, trusted local game scripts run in the same
browser JavaScript environment, not a security sandbox. Do not install
untrusted game files. Any future economically valuable free-reward
mechanism needs an independently designed authoritative reward system.

## Quick start: enable the example cabinet (current layout)

1. Extract the release and open the inner FunfartPrizeGrab-main folder in VS Code.
2. Open arcade-registry.js. Replace the disabled expansion-1 record with:

```js
{
 id:'expansion-1',gameId:'combo-demo',enabled:true,
 title:'Combo Challenge',label:'COMBO',sub:'Play the combo challenge',
 color:'#edb762',x:83,y:105,w:142,h:144,
 artFile:null,placeholderArt:'cabinet-expansion.png',script:'games/combo-demo.js'
},
```

3. Save, restart the Node server so its registry recognizes the new game ID, then
   hard-refresh the app. Visit the first reserved cabinet; move left/right and
   hit three targets. Its win automatically contributes XP and its own badges,
   and offers the original paid mint / eligible redemption reviews.
4. For production, keep established game IDs stable: changing an ID changes
   attribution. To temporarily disable a game, keep its identity and set
   enabled to false. The server accepts sync for currently enabled games;
   already-synced victories stay in the profile while offline unsynced wins for
   retired games are not accepted by the existing service.

The example uses the renderer fallback when active. Supply an original cabinet
image under assets/arcade/ and set artFile to its filename. The disabled
version uses placeholderArt. No signer or contract code changes are needed.

## Adding your own game

### 1. Give it a unique ID and local JavaScript file

Copy games/combo-demo.js to games/my-game.js. Change the registration
identifier from combo-demo to my-game and adapt the game state and rendering.
The game registers via:

```js
window.FunfartArcadeRegistry.register('my-game', () => ({
  width: 800,
  height: 600,
  controls: 'horizontal', // or '2d'
  create: () => ({ x: 400, won: false }),
  step: (state, dt, input) => {
    state.x = Math.max(30, Math.min(770, state.x + 250 * input.x * dt));
  },
  action: state => {
    if (Math.abs(state.x - 600) < 25) state.won = true;
    return true;
  },
  isWon: state => state.won === true,
  hud: state => ({
    status: 'Move to the target and press ACTION.',
    metricLabel: 'Position',
    metricValue: Math.round(state.x),
    actionLabel: 'ACTION',
    canMove: !state.won,
    canAct: !state.won
  }),
  draw: (ctx, state) => {
    ctx.fillStyle = '#20182f';
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#edb762';
    ctx.fillRect(575, 270, 50, 60);
    ctx.fillStyle = '#c6ff92';
    ctx.fillRect(state.x - 5, 250, 10, 100);
  }
}));
```

### 2. Configure a cabinet

To repurpose the second reserved expansion cabinet, edit its existing entry (the
following is a complete example of the entry; replace it, do not add a
second entry at the same position):

```js
{
  id: 'expansion-2',
  gameId: 'my-game',
  enabled: true,
  title: 'My Game',
  label: 'MY GAME',
  sub: 'Play to unlock reward choices',
  color: '#ffc174',
  x: 246, y: 105, w: 142, h: 144,
  artFile: null, // optional local filename in assets/arcade/
  placeholderArt: 'cabinet-expansion.png',
  script: 'games/my-game.js'
}
```

To place a *new* cabinet rather than reuse a reserved one, add another
unique registry entry with valid geometry inside the 1120×760 room.
Keep it clear of other cabinets, walls, props, walkable routes and
interaction points; verify the room pathfinding tests. Layout placement
is not automatically packed or resized. The registry supplies cabinet hit
testing, collision geometry and proximity approach from the existing room
engine. Enabled modules load lazily from their configured local script;
disabled cabinets show coming soon and cannot request review.

### 3. Driver API

| Property | Purpose |
|---|---|
| width, height | Canvas logical resolution; 160×120 minimum, 2048×2048 maximum |
| controls | horizontal (left/right) or 2d (left/right/up/down) |
| create() | Fresh JSON-compatible state; cannot begin already won |
| step(state, dt, input) | Advance local simulation; dt seconds, normalized input.x/input.y in [-1,1] |
| action(state) | Primary input; return true if consumed, false otherwise |
| isWon(state) | Boolean game-success condition; host locks choices until strictly true |
| hud(state) | status, metricLabel, metricValue, actionLabel; canMove/canAct may disable controls |
| draw(ctx, state) | Render the full canvas each frame; host saves/restores canvas settings |
| canvasLabel (optional) | Accessible description of game and controls |
| help (optional) | Short play instructions |

No game should request wallet access, call mint(), redeem(), change
inventory, or invoke a transaction directly. Simply implement isWon().
The host freezes gameplay when it first becomes true and handles the
rest. Claw Grab's existing engine/render files remain unmodified; its
claw-ui.js is now a small adapter to demonstrate reuse of an existing engine.

This initial integration kit is for trusted local canvas games with one
primary action and horizontal or four-direction movement. Other games
(e.g. full standalone DOM apps, Phaser scenes, custom multibutton input)
need a compatible adapter or an extension of the host input/render API;
they are not automatically embedded by copying a complete HTML app.

### 4. Test and deploy

From the extracted source root run Python's local server:

```powershell
py -m http.server 8000
```

Visit http://localhost:8000/. For new modules, use a test branch and test
locally before committing. Enable the sample for testing or leave it disabled
for your normal build. The actual reward overlays still require the same
wallet transaction consent and contract-defined fee or eligible ticket.

For upgrading from the prior NFT Reward Integration release, copy these
existing production replacements and new files into the root of your repo:

**Replace:** index.html, shop-engine.js, shop-render.js, shop-ui.js,
claw-ui.js, claw.css.

**Add:** arcade-registry.js, arcade-game-host.js, games/combo-demo.js.
Keep all assets, claw-engine.js, claw-render.js, shop.css and existing
historical files. In future, adding a game requires only its local module,
registry entry and optional art. Copying the entire extracted inner
directory into the corresponding repository root is also valid. Commit
and push using your existing deployment configuration; no live deployment
was performed by this development build.

## Verification

Run with Node.js:

```sh
node qa/shop_engine_checks.cjs
node qa/ui_unit_checks.cjs
node qa/claw_engine_checks.cjs
node qa/claw_ui_checks.cjs
node qa/claw_reward_integration_checks.cjs
node qa/modular_arcade_checks.cjs
```

The integration test exercises the actual original mint/redeem handlers
and the shared host with offline wallet/contract and simulated DOM fixtures.
It enables the optional Combo game **only in an isolated test registry**,
then completes both actual fixture mint and ticket-redemption routes
without changing the production contract code. Additional tests cover
local-path/ID validation, lazy load, duplicate requests, load errors and
retry, exit during load, wrong/disabled module, initial-win rejection,
2D controls, paused victory, stale review reference and round isolation.

Optional source verification (previous ZIP required):

```sh
python qa/modular_source_audit.py PATH_TO_PREVIOUS_NFT_INTEGRATION_ZIP
```

qa/modular-arcade-test-results.txt contains test results.
qa/modular-room-preview.png is the actual canvas-rendered default scene,
pixel-identical to the original room preview. qa/combo-demo-preview.png
and qa/combo-demo-win-preview.png are actual optional sample canvas
previews (the shared HTML controls are outside these images).

Updated qa/browser_checks.py includes an isolated test page that enables
the demo by intercepting only the registry resource, confirms both reward
routes and preserves default disabled-cabinet checks. Browser regression
was not executed: no usable Chromium/WebKit/Firefox executable is installed
in the current workspace. Run in an environment with Python Playwright
and Chromium; the harness intercepts external requests. Real mobile,
controller hardware, wallet and live blockchain playtests remain pending.
This is a **development** release, not an accepted stable freeze.
