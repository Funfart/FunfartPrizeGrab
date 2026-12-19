# Funfart Arcade World — Move to Mint development update

Baseline: FunfartPrizeGrab_Modular_Arcade_NFT_Reward_Development.zip.
This is a development build, not an accepted production or live-chain release.

## What's new

- The gold, formerly reserved arcade cabinet (internal ID `future-b`) is now **Move to Mint**. Approach it as usual and select the proximity prompt. The main room pauses while the cabinet is open.
- The original 400 × 400 exploration game is adapted as a local Canvas 2D game module, using 29 byte-identical PNGs from the supplied MoveToMint-main.zip, including the pink avatar, animated 10k, Goldy and Whimp characters, room, desk, bed, plant and rug. The original standalone handheld frame is omitted so the game fits the existing responsive cabinet overlay.
- Three gold square collectibles appear at randomized reachable locations, picked up by walking over them. The original collection HUD, 240 logical pixels/second movement, directional sprite/idle and NPC animation rates, and the golden final marker at (350, 350) are retained. The source's obstacle footprints are adapted, and tap-to-walk routes around props. Random spawns are spaced, reachable and outside prop art.
- Tap/click the room to walk; use WASD, arrow keys, on-screen directional buttons, or a standard controller stick/D-pad. Direct movement cancels a queued tap-to-walk path.
- When all three items are collected, select the golden FINISH marker by tapping it, or approach it and press E/Space, controller A, or the FINISH button. Collecting the third item alone does not win. Play again resets the round. Escape, Exit or controller B closes the game. No wallet or NFT ownership is needed to play or win.

## Shared reward integration (Option A)

Victory stops the round and unlocks the same two existing transaction review choices as Claw Grab:

1. Prize Grab — paid random NFT mint using the existing contract price, availability and rules.
2. Redeem — existing 1 $BESTY Buck redemption, subject to ticket ownership, current contract rules and wallet/network checks.

Neither victory nor selecting a reward option automatically sends a transaction. The player must review and confirm the existing wallet action. Applicable network fees remain. Exiting the review before a transaction returns to the same victory; successful completion returns to the arcade when the review closes. The room stays paused throughout play, victory and reward review. A round is a local UI session, not an on-chain entitlement or a proof of gameplay. Existing direct mint, redeem and recycle stations remain accessible, as required by Option A. No free NFT mint, token gate, new reward currency, contract modification, deployment, chain call, or wallet signature was introduced.

## Modular design

`games/move-to-mint.js` registers the trusted game ID `move-to-mint` in `arcade-registry.js`. It implements the common driver API (create, step, action, isWon, hud, draw), and adds the optional `pointer(state, x, y)` hook for floor/marker input. Only the shared host maps a tap to logical canvas coordinates, including letterboxed layouts; games never get direct access to wallet/signer/contract APIs.

The previously supplied Combo Challenge remains as an opt-in sample in `games/combo-demo.js`. The preceding MODULAR-ARCADE-DEVELOPER-GUIDE.md is historical: its disabled Combo cabinet example now corresponds to the occupied gold slot. To test Combo instead, temporarily change the gold entry's gameId to `combo-demo`, script to `games/combo-demo.js`, title/label/sub accordingly, and artFile to null. To keep both simultaneously, define a distinct cabinet ID, verified collision-free geometry and its own artwork. Do not copy the existing gold coordinates into a second cabinet.

## Manual GitHub update from the prior modular build

Replace:
- `arcade-registry.js`
- `arcade-game-host.js`

Add:
- `games/move-to-mint.js`
- Entire `assets/move-to-mint/` folder (29 PNGs; preserve exact names, including plus signs)
- `assets/arcade/cabinet-move-to-mint.png`

Optional documentation and development-only QA:
- `MOVE-TO-MINT-RELEASE.md`
- Updated/new files under `qa/`
- `tools/generate-movetomint-cabinet.py`

All other application files, including `index.html`, `claw.css`, shop/Claw modules and existing imagery, are unchanged. No new dependencies or environment variables. Upload to a development branch, test through your normal HTTP dev server or GitHub Pages preview (not file://), then merge only after acceptance.

## Verification and limits

See `qa/move-to-mint-test-results.txt` for automated offline results. Native canvas renders of the room, gameplay, marker and victory are included in `qa/`. The browser acceptance script was updated to cover actual Move to Mint interaction, viewport sizing, no-wallet play and both reward reviews. Browser execution could not be completed in this environment because no usable browser binary was installed. The user should verify keyboard, touch, controller, portrait and landscape overlays in a real browser before declaring this stable. All transaction tests used offline fixtures; no Base Sepolia or other live network transactions were performed.
