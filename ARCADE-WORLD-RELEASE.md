# Funfart Arcade — Walkable Arcade World (development candidate)

Built from `FunfartPrizeGrab_Single_Scene_UI_UX_Development.zip`. No deployment or on-chain write was performed.

## Start

Extract the package. Open the **FunfartPrizeGrab-main** directory in VS Code and launch `index.html` with Live Server, or start a static server:

```powershell
py -m http.server 8000
```

Open http://localhost:8000. The room and local sprites work without wallet login. Real prize operations still require the original CDN, wallet, IPFS and Base Sepolia access. The original WalletConnect ID is treated as a placeholder by existing connection code; configure your own valid ID.

## Player controls
- PC: WASD or arrow keys; click the ground/cabinet for obstacle-aware tap-to-walk. E or Space near a station, or click its interaction bubble.
- Touch: tap a destination/cabinet, or hold and drag the on-screen joystick. Tap the proximity bubble or Interact button. The phone camera tracks the player rather than shrinking the complete room.
- Standard Gamepad API controller: left stick or D-pad; A/Cross (button 0) interacts, B/Circle (button 1) closes a dialog. Inside dialogs navigate focus with the D-pad/stick; A activates the focused button. Left/right changes a focused select/quantity field. A must be released between activation events. The machine opens with Close focused, not the mint button.
- Keyboard dialogs: Tab/Shift+Tab, Enter/Space, Escape. Interactions suspend movement. The active player position is retained when returning to the shop (not across reloads).

## Room
Green Prize Grab = original random mint. Blue Redeem = ticket redemption. Pink Recycle = original burn-to-ticket action. Purple Mystery and amber Combo are placeholders; they cannot send transactions. Collection counter opens the available/owned NFT browser; the toolbar Collection shortcut also remains. Six roaming NPCs offer brief placeholder dialogue. Shop props (lounge, vending, display shelf, cabinet screens) are procedural replacement-ready placeholders.

Default avatar: IMG_2743-5.webp robot. Six other supplied sheets populate the NPCs. Original WebP bytes retained, including the 1254×1254 goggle sheet (fractional slicing); 8 rows × 8 columns, direction order S, SW, W, NW, N, NE, E, SE. Characters are depth-sorted, stand on foot-anchored positions and animate only while moving.

## Wallet safety / overlay
Entering proximity never requests a wallet or transaction. Selecting a station opens its corresponding existing panel and hides the other two action tabs. It pauses player and NPC movement and sprite animation. Wallet and activity controls are moved into the overlay, not duplicated. Explicitly press the original action button to initiate a transaction. Escape/close is locked from action invocation through handler completion (including wallet signature, receipt and follow-up refresh). Controller A is edge-triggered and never calls a write on approach. Original event-authoritative reward reveal remains: confirmed PrizeMinted event, not cosmetic animation. Closing a completed or rejected transaction overlay resumes the scene. No replacement ABI, economics, proxy or network changes.

## Manual GitHub update
Back up the repository, then replace `index.html` and add these sibling files:
- `shop-engine.js`, `shop-render.js`, `shop-ui.js`, `shop.css`
- `assets/sprites/` (all seven WebP files)

Use **Add file → Upload files** on GitHub, keeping these relative paths (or copy them into a local clone and commit). Do not upload only index.html; relative scripts and sprite assets are required. The old HTML variants are preserved; documentation and QA are optional. No contract deployment necessary.

## QA
```powershell
node qa/shop_engine_checks.cjs
node qa/ui_unit_checks.cjs
```
Both were executed successfully: eight direction indices; normalized movement; all six stations reachable; collision-aware pathfinding; cabinet collision bounds; six NPCs patrol for 30 simulated seconds; pause/resume freezes state; camera across desktop, portrait phone and landscape; previous action presentation tests and collection pagination; source syntax checks. Source inspection confirmed original Web3 core byte-identical except an observer suppressing unhandled rejection from the existing unavailable IPFS module promise. All previous DOM IDs and historical variant contents preserved. Seven assets byte-identical. The actual Canvas renderer was run at 1120×760 and 390×600 using the supplied sprites; PNGs in qa are native renderer previews, not screenshots of the browser UI.

Optional browser checks (offline fixtures, **all external requests intercepted**, no real chain):
```powershell
py -m pip install playwright
py -m playwright install chromium
py qa/browser_checks.py
```
The browser suite covers room viewport fit, keyboard and joystick input, injected synthetic gamepad stick, pause/resume, proximity interaction, explicit fixture mint/redeem/burn, close lock, future cabinet and collection. It is supplied but NOT executed in this environment because the Chromium launcher has no browser binary. Real mobile touch hardware, physical controllers, live wallet confirmations, CDN/IPFS and actual testnet behavior require local playtesting. No visual browser fit guarantee. Small overlay details may scroll. NPCs yield to the player rather than implementing full actor-actor collision, and their dialogue/room assets are placeholders. Room position is session-local; no save system or multiplayer added.

## Files
`shop-engine.js`: pure room simulation and editable station/obstacle/sprite registry.
`shop-render.js`: procedural cabinet and shop renderer; substitute custom assets here.
`shop-ui.js`: keyboard, pointer, joystick, standard Gamepad API, camera, contextual prompts.
`shop.css`: responsive room HUD and dialog styling.
`index.html`: original Web3 integration plus station bridge.
