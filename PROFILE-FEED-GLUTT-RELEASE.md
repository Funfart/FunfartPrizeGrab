# Funfart Arcade World — Wallet Profiles, Casual Leaderboards and Feed Glutt
Development update based on the verified Arcade Reward History and Player Stats ZIP.

## Play in the updated arcade

Six cabinets occupy the back wall (previous five cabinet stations re-spaced to fit the new one; original cabinet art, controls, room, NPC patrols and all other fixtures are retained). Feed Glutt uses the pink cabinet at the far right. Approach and interact, then Start. Use keyboard A/D or arrows, mouse/touch drag, on-screen direction buttons or controller stick/D-pad. Catch the falling items and reach 400 points; bad items subtract 50, hunger drops 5 per second, stacked triples clear and wildcards remove adjacent items, including a three-wild stack clear. Avoid the hook, or wiggle/press Struggle (Space/controller A) repeatedly to break free; stamina and rising escape difficulty remain. Hunger depletion, stack overflow and being pulled out of the room lose the game. Restart starts a clean round. The source had repeated methods and a victory check unreachable unless a hook was active; the port evaluates victory on collection and safely freezes the final state. Canvas collision and animations were adapted rather than importing Phaser; player hitboxes, responsive input, timing and compact HUD are tuned to the shared overlay. All original source art files are included byte-identically, with newly authored cabinet art. The shared room pointer adapter now synchronizes the pause flag before accepting a new floor click; this fixes a real-browser immediate-click-after-dialog race. Original standalone collection link is replaced by the same two existing victory reward review choices. Both transactions still require the user's explicit confirmation under original contract rules.

## Player profiles and leaderboards

Select Stats at the top or via the Collection counter. Connect your wallet using the existing workflow, then select Sync profile. This requests a **message signature**, not a transaction, and explicitly informs the player that signed-in victories can appear on the public casual leaderboard. Play and transactions remain available if the profile service is offline, or the player declines the optional signature. Guests remain device-local and are never silently merged.

- Sign in from the same wallet on another browser/device against the same deployed service. A distinct session is created per browser. The profile displays durable combined game victories, paid mints, redemptions and $BESTY Bucks spent, plus the latest 1,000 synced events with totals over all recorded activity.
- The local journal is retained as an import/retry source. On login, existing valid wallet records from the prior local-stats version sync by event key; subsequent wins/confirmed claims schedule background sync. Reopening Stats refreshes the profile and retries unverified receipt claims. Manual sign-out revokes that device's session; other signed-in devices remain connected. Switching wallets requires a session matching the active wallet. No wallet private keys or signatures are stored; challenges expire, are consumed once, and sessions use random hashed tokens and HttpOnly SameSite Strict cookies (Secure on HTTPS).
- Ranks shows the top 50 wallets by recorded victories, all games or a selected cabinet, ordered by total victories descending and wallet address for a stable tie order. Public endpoint returns wallet addresses; interface displays shortened addresses. It does not rank by expenditure. Victory and game-source attribution are client-reported, **casual**, and must never be used to offer valuable competitive payouts, assess ownership or authorize contract actions. Verified receipt totals are derived from the deployed proxy, not from client-reported amounts. This is not anti-cheat or a blockchain indexer.
- Server independently reads Base Sepolia transaction/receipt via a read-only provider: configured chain and proxy destination, sender, successful status, supported ABI call and matching PrizeMinted event for mint; original exact ticket #10 × 1 to prize #11 calldata for redemption. It extracts prizes from actual receipt/call, not submitted token IDs. Duplicate hashes are unique across accounts; reward verification failure leaves the entry pending for retry. It preserves the existing one-confirmation model and does not reconcile later chain reorganizations.
- SQLite persists server events, profiles and sessions on a disk volume. Local activity not observed before leaving the page, clearing local data before upload, old externally submitted transactions, or transaction replacements not handled by the original app are not recovered. No live indexing/backfill. Guest or disconnected profiles stay local. Current implementation bounds sync batches and public leaderboard history; no production load test, distributed cache, competitive score validation or automated backups.

## Run locally (Windows PowerShell)

Unzip into a new folder. In its inner FunfartPrizeGrab-main directory:

    node --version
    npm ci
    npm start

Use Node.js 24+ (node:sqlite). Open http://localhost:8787 in a browser. The default DB is runtime-private/profiles.sqlite; excluded from Git and the package. The profile service requires same-origin hosting and a working read-only Base Sepolia RPC endpoint for independently verifying actual claims. No new blockchain transactions or deployments are made by the service. To test guest play without signing or writing to a chain, simply enter the arcade and play.

## Deploy for genuine cross-device use

GitHub Pages alone serves static files; it cannot host this SQLite/Node API. Uploading the frontend alone still permits local gameplay/stats but won't synchronize. Deploy the complete Node app on an HTTPS-capable Node host or VPS with a **persistent writable disk**, using the same public origin for the frontend and /api/arcade endpoints. Example environment variables (adapt to your own host):
- ARCADE_ORIGIN=https://your-arcade-domain.example (exact URL origin; no trailing slash)
- PORT=8787 (or host port)
- ARCADE_BIND=0.0.0.0 when the host needs external container access; otherwise default loopback behind HTTPS reverse proxy
- ARCADE_DB=/persistent-volume/funfart/profiles.sqlite
- ARCADE_RPC_URL=your Base Sepolia read-only RPC URL (default uses public RPC)

Run npm ci and npm start on the service host; configure HTTPS reverse proxy/host TLS and health monitoring. Use one server instance per DB file, persistent backups, access controls, and production rate limiting. Do not commit the DB, RPC API key, .env or runtime folder. A different contract/network needs a separate DB and coordinated configuration; this build is pinned to the existing Base Sepolia proxy. No external host was provisioned or deployed. HTTP is accepted only for localhost development; external deployment requires exact HTTPS origin. GitHub Pages users can retain the existing frontend hosting as local-only, or move the whole app to the Node host for profiles.

## Manual repository update

Replace index.html, arcade-game-host.js, arcade-registry.js, shop-engine.js, shop-ui.js, arcade-stats-ui.js, arcade-stats.css. Add arcade-profile.js, games/feed-glutt.js, assets/feed-glutt/ (entire folder), assets/arcade/cabinet-feed-glutt.png, server/ (complete), package.json, package-lock.json, .gitignore. Add QA files and release notes if desired. Do not include node_modules or runtime-private. Existing direct mint/redeem/recycle calls, pricing, eligibility, proxy/ABI, and original game modules are unchanged.

## Testing

See qa/profile-feed-glutt-test-results.txt. Real disposable EIP-191 signatures and Ethers ABI parsing were exercised with an offline receipt provider. Two isolated client sessions, cross-device sync, SQLite persistence and wallet switching were tested over a local HTTP service. No live Base Sepolia calls, wallet signatures with a user's wallet, or production deployment were made. Actual Chromium (offline fixture) was exercised on two separate browser contexts, including Feed Glutt controls, cross-device wallet sync and the new leaderboard at 320×568, 390×844, 844×390 and 1440×900. See test log for precise results. The QA browser_profile_checks.cjs scenario requires Playwright and an installed Chromium (set CHROMIUM_EXECUTABLE if necessary); browser dependencies are optional development tools, not shipped in the production archive. This is a development release; test your target wallet/device and deployment before making it the public build.
