# Funfart Arcade World — Player Stats & Reward History (development)

Baseline: FunfartPrizeGrab_Modular_Arcade_MoveToMint_Development.zip (SHA-256 checked).
This release adds an observational, device-local journal. It does not introduce a backend, token, NFT, contract upgrade, extra signature, fee, transaction, or new reward eligibility rule.

## Player experience

- Select **★ Stats** in the arcade toolbar, or approach the Collection counter, select Interact, and select **★ Stats** in the Collection dialog. The latter provides a physical controller-accessible route without changing the arcade geometry.
- The overlay pauses the avatar and NPCs. Use **Games** for per-game victories, paid Prize Grab mints and redemptions, and **History** for dated activity with game/station source, winning/redeemed NFT token ID, ticket amount and confirmed-transaction explorer links. Choose All, Victories, Mints or Redemptions to filter. Page using Previous/Next rather than scrolling across the entire room. Escape, controller B or × returns to the arcade.
- Games register automatically by game ID and show zero counts before play. Multiple cabinets for the same game aggregate under that game's ID. The opt-in Combo Challenge sample remains supported. Direct Prize Grab and Redeem station claims count in total reward history, but not as game wins or per-game claims.
- Every successfully completed game counts one victory, independently of whether a player chooses or completes a reward. Opening/cancelling a review and revisiting a victory cannot count another win. Play Again starts a new round; unsuccessful or abandoned rounds do not count.
- A paid random mint is recorded only after the existing confirmed successful receipt and proxy PrizeMinted event for the submitting wallet. A redemption is recorded after the existing successful receipt, before metadata/refresh. A pending, rejected, reverted, disabled or unsubmitted transaction is not a completed reward. A redemption records token #11, ticket #10 and the existing amount of 1 $BESTY Buck separately from the paid mint count. Totals count events, not the current owned NFT balance. Burning/recycling and transfers do not subtract historical claims; recycling itself is not a mint or redemption record.
- The connected account at the start of a game receives its victory; without a wallet, play belongs to the device's Guest profile. Connecting later does not silently transfer guest victories. Claims belong to the actual submitting wallet (transaction sender when provided), including a game-sourced claim following a guest win. The profile selector lets connected users view guest play separately. No token ownership gate was added.

## Implementation

- `arcade-stats.js`: isolated journal, scoped to chain ID and lowercased proxy address, separated by normalized wallet/guest identity. Versioned localStorage records use one key per event; a unique round identity prevents double-counted wins, and a normalized transaction hash handles duplicate transaction recording across profiles and routes. Independent browser tabs write separate keys rather than overwrite shared counters. If localStorage is blocked or full, the current page retains unsaved records in memory and clearly warns about losing them on reload. Malformed records are ignored.
- `arcade-stats-ui.js`, `arcade-stats.css`: paginated responsive player overlay and profile/history filters; no contract reads/writes.
- `arcade-game-host.js`: optional round-start and once-per-victory observers, isolated from game play and reward review. No individual game changes are necessary to opt into tracking. The host observes actual victories through the existing driver interface.
- `index.html`: overlay wiring, profile selection, shared source attribution, and observational hooks inside the original successful receipt/event paths. The mint parser uses the captured transaction submitter and contract interface rather than looking up a potentially changed connected wallet after confirmation. All existing ABI/address/network, price and availability checks, redeem ticket/cost/eligibility, wallet review, chain parameters, and recycling remain. No new RPC or indexer queries.
- Metadata failure after confirmed transaction does not prevent journal recording. Errors in journal recording do not prevent the user's existing game or transaction handler from running.

## Limits

History begins when this version is installed and used, in the current browser/origin. It does not backfill older or externally submitted transactions, sync across browsers/devices, survive clearing site storage, or recover a receipt missed if the page closed/reloaded, chain changed, transaction was replaced, or the existing confirmation path could not observe its success. A future indexer/backend would be required for comprehensive cross-device authoritative history or recovery. Local data can be manipulated, so it is not proof of achievement, an anti-cheat system, or permission to issue on-chain value; current contract receipts and actual wallet balances remain authoritative. The original one-confirmation policy is preserved; local entries are not independently reconciled after a chain reorganization. No wallet signatures or private keys are stored.

## Manual GitHub update from Move to Mint development

Replace `index.html` and `arcade-game-host.js`. Add `arcade-stats.js`, `arcade-stats-ui.js`, `arcade-stats.css`. Other production files/assets are byte-identical. Optional developer files: this release note and changed/new `qa/` files. No new dependencies or deployment variables are needed.

## Verification

See `qa/arcade-stats-test-results.txt`. All new journal tests and existing regression tests use offline fixtures, not live Base Sepolia. Updated browser tests cover the stats overlay, filtering, responsive viewport pagination, freeze/resume, guest profile and persistence after reconnect/reload; they require a local installed Chromium browser. Real device testing remains pending.
