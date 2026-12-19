# Funfart Arcade World — Pixel Arcade + Claw Grab development

## Baseline and scope

Built on the verified FunfartPrizeGrab_Walkable_Arcade_World_Development.zip. The prior package and its source remain untouched. This development build replaces the procedural room/cabinet art with 17 original local PNG assets, including a detailed pixel tile floor, signs, cabinets, lounge furniture, plants, prize counter and three claw toys. The previous 8-direction player/NPC sprite sheets are unchanged. The existing canvas room dimensions, collision map, six station approaches, NPC routines, mobile camera, input controls, proximity interaction and collection interface are retained.

The original Prize Grab, Redeem, Recycle and Collection stations keep their working Web3 flows and transaction checks. The previous Mystery placeholder becomes Claw Grab. The Combo cabinet remains a future-machine placeholder.

## Claw Grab

The attached setPlayWinApp source contains a Phaser claw game at docs/public/prizeGrab/index.html. Its horizontal movement, drop, grip check, raise, carry, release and prize chute mechanics are ported into an independent lightweight canvas implementation. The original chute was outside the play area and falling stopped before reaching it; the updated chute is visible and reachable. Missed grabs return the claw to its ready state; unsuccessful releases permit retries. One successful prize delivery completes a round and Play again resets it.

This is **free play with local-only prizes**; it does not mint or change wallet holdings, tickets, inventory or balances. The source's older NFT contract, wallet connector, external game-engine scripts, redirect and CyberPets AI trainer were intentionally excluded. The verified original Prize Grab cabinet remains the only random-prize mint entry point. No deployment or live-chain transaction was performed. Any future NFT reward integration needs an explicit reward design and verified contract/chain configuration.

## Run locally (Windows PowerShell)

Extract ZIP. Open PowerShell inside the extracted FunfartPrizeGrab-main folder, then run:

```powershell
py -m http.server 8000
```

Open http://localhost:8000/ in a browser. Keep the terminal running. If your Python command is python instead of py, use python -m http.server 8000.

Existing Web3 stations retain their existing network and wallet dependencies. Claw Grab does not need an account or wallet.

## Play

| Input | Arcade room | Claw Grab |
| --- | --- | --- |
| Keyboard | WASD/arrows, E/Enter to interact | Left/right or A/D; Space/E/Enter to drop/release; Escape to exit |
| Mouse | Click floor or cabinet; click proximity bubble | Hold LEFT/RIGHT, click DROP/RELEASE |
| Phone/tablet | Tap floor/cabinet or drag joystick; tap INTERACT/proximity bubble | Hold LEFT/RIGHT, tap DROP/RELEASE |
| Standard gamepad | Left stick/d-pad and A to interact | Left stick/d-pad, A to drop/release, B to exit |

Walk to the purple Claw Grab cabinet where the old Mystery cabinet stood. Select the proximity bubble. The world pauses while the game overlay is open. Align above a toy, drop, wait for the grip/retract cycle, carry right and release over the marked chute. Use Restart/Play again to reset; Exit returns to the same arcade position. Opening a cabinet never automatically sends a wallet transaction.

## Manual GitHub update

Back up the working repo or create a feature branch. Extract this ZIP and copy the contents of the inner FunfartPrizeGrab-main folder into the corresponding existing repo root (where index.html currently lives). Do not upload the outer folder as a nested site. If replacing only the production files:

- replace index.html, shop-engine.js, shop-render.js, shop-ui.js;
- add claw-engine.js, claw-render.js, claw-ui.js, claw.css;
- add the entire assets/arcade/ directory (17 PNGs).
- retain shop.css, assets/sprites/, original historical HTML variants, and other files.

Optional developer files: tools/generate-arcade-art.py, QA fixtures, tests, and this release note. The artwork is already exported; Python/Pillow is not required for the web app. Check the local build, then commit/push on the desired branch and use the existing GitHub Pages deployment configuration. The package does not change repo settings or deploy anything.

## Validation and known limitations

See qa/pixel-claw-test-results.txt for execution evidence. Node engine tests, simulated UI tests, syntax and preservation checks were executed. qa/room-render-preview.png, qa/mobile-room-render-preview.png and qa/claw-render-preview.png are actual canvas-rendered previews, not browser screenshots.

The browser regression harness has been updated to exercise Claw Grab's full entry, freeze, victory and exit sequence alongside existing mocked transaction checks. It was not executed because the available Chromium launcher references a missing executable. For full live-browser acceptance, run the supplied qa/browser_checks.py in an environment with Python Playwright and Chromium; it uses offline fixtures instead of real wallets.
Suggested manual checks: 320x568, 390x844, landscape and desktop layout; real touch controls; standard USB/Bluetooth controller; opening/closing every cabinet; wallet connection and pending-signature guards with your chosen test environment. Claw Grab does not require blockchain access. The static code comparison confirms the existing Web3 contract/wallet/transaction implementation is identical to baseline, but does not replace a real browser regression test.

Status: development, ready for user playtesting — not a new accepted stable freeze.
