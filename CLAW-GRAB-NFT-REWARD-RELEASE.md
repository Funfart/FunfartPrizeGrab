# Funfart Arcade World — Claw Grab NFT reward integration (Option A)

## Baseline and scope

This development build starts from the checksum-verified
FunfartPrizeGrab_Pixel_Arcade_Claw_Grab_Development.zip. The prior ZIP is
untouched. It supersedes the free-play-only reward description in the previous
CLAW-GRAB-RELEASE.md; that document is preserved for history.

The player can win the existing free-play Claw Grab game to unlock a choice
between the existing Prize Grab random NFT mint and $BESTY Buck redemption.
The win is a **local UI unlock**, not an NFT or ticket award, payment waiver,
discount, eligibility change, or on-chain verification of a game result. The
three toy sprites are visual game objects, not token IDs; the smart contract
selects the random NFT and defines redemption eligibility.

No new contract, network, deployment, token minting authority or CyberPets AI
trainer was added. Core contract address, ABI, chain/wallet checks, mint price
and supply rules, redemption rules, recycle, inventory and metadata logic
are byte-identical to the verified baseline. All pixel art, sprite sheets,
room movement and collision code are unchanged. Existing physical Prize Grab,
Redeem, Recycle and Collection stations remain available without needing
a Claw Grab victory.

## Player flow

1. Approach the purple Claw Grab cabinet. Interact, then aim, drop, grab,
   retract, carry and release a toy over the marked chute.
2. The victory screen displays **Random NFT** and **Redeem NFT**. A miss or
   fresh round cannot open either option. The play remains free.
3. Select a reward route. This transfers to the original transaction-review
   overlay; the arcade remains paused and the room is inert.
   - Random NFT: review the contract's current mint fee and wallet gas.
     Existing mint() selects the prize; a verified PrizeMinted event drives
     the reveal.
   - Redeem NFT: 1 $BESTY Buck (ERC-1155 token #10, worth 10 points) for
     configured prize #11, subject to the existing live eligibility,
     reserve, supply, pause and balance checks, plus wallet gas.
4. Connect the wallet if needed. The initial reward choice does not request a
   signature or send a transaction. Use the original explicit Mint Random
   Prize or Redeem button and confirm in the wallet. The old pending guards
   and receipt/result logic remain active.
5. Before attempting a transaction, the review's Back button or Escape
   returns to the same winning screen; choose the other route or exit.
   After an explicit enabled transaction action, close returns to the
   arcade at the same position once an operation is no longer pending.
   Rejection/failure can be retried in the original review; results and
   eligibility remain controlled by the original handlers.
6. On confirmation the existing prize reveal and collection/balance refresh
   are used. Review closure resumes the arcade. New play starts a fresh
   round with locked options; no unlock is saved between browser reloads.

## Controls

Room and in-game movement are unchanged: WASD/arrows, click/tap, joystick,
standard left stick/D-pad; E/Enter/A, contextual bubble or Interact.

On victory, click/tap a reward option, use Tab plus Enter/Space, arrows to
focus the two choices, or the standard gamepad D-pad/stick to navigate and
A to select; B/Escape exits or goes back from review as appropriate. Play
again remains available in the header. The machine review initially focuses
Back/Close and never preselects the payment control.

## Local test and manual GitHub deployment

Extract the ZIP and enter the inner FunfartPrizeGrab-main directory in
PowerShell; run py -m http.server 8000 (or python -m http.server 8000).
Open http://localhost:8000/ in your browser.

For a manual upgrade **from the previous Pixel Arcade + Claw Grab version**,
copy these five updated production files into the existing repo root:
- index.html
- claw-ui.js
- claw-engine.js
- claw-render.js
- claw.css

Keep all assets, shop scripts and previous files. The entire extracted inner
folder can also be copied to the matching repository root. Include the
optional QA files and release notes if desired. Test locally and commit/push
via the existing GitHub deployment workflow. No repository settings were
changed and no deployment was performed by this build.

## Evidence and limitations

Run these commands from the project root with Node.js:

    node qa/shop_engine_checks.cjs
    node qa/ui_unit_checks.cjs
    node qa/claw_engine_checks.cjs
    node qa/claw_ui_checks.cjs
    node qa/claw_reward_integration_checks.cjs

The last test executes real production source functions from index.html
and claw-ui.js against simulated DOM/canvas, deterministic game clock and
the supplied ethers contract fixture. It covers win gating, both reward
paths, exact fixture fee/ticket arguments, Back, disabled wallet/balance
gating, duplicate clicks and pending guards, paused state, wallet rejection
and reverted mint receipt, and confirmed result refresh. It is not a live
browser or blockchain test. See qa/claw-reward-test-results.txt.

Optionally run:

    python qa/reward_source_audit.py PATH_TO_PREVIOUS_PIXEL_ARCADE_ZIP

The browser suite in qa/browser_checks.py also covers review handoff,
actual UI layout at phone/landscape/desktop sizes, fake controller input
and mocked transaction flow. It was updated but not executed because
no Chromium/WebKit/Firefox executable was installed in this environment.
Use Python Playwright and an installed Chromium to run it; external requests
are intercepted and fake wallet/contract responses supplied.

The preview qa/claw-reward-win-preview.png shows the actual canvas-rendered
winning state, not a full browser screenshot. The two reward controls
are HTML buttons below the canvas. Browser/real controller/touch and wallet
verification remain pending. No actual Base Sepolia or other live network
transaction was attempted. This is a development release for playtesting,
not an accepted stable freeze.
