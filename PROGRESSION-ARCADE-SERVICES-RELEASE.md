# Funfart Arcade World — Player Progression & Arcade Services
Development release from the checksum-verified Wallet Profiles, Leaderboard and Feed Glutt archive.

## Explore the new layout

- **Prize Grab:** standalone green NFT mint cabinet on the left wall, below the soda machine. Approach, then press E / gamepad A, or select the visible prompt. The current random-prize mint review and animation open. No transaction is triggered by walking or opening the review.
- **Collection Counter:** separate lower-left station (replaces the decorative lounge fixture; sofa remains). Approach its cyan interaction ring to browse available prizes and owned NFTs. The old toolbar Collection shortcut was removed so inventory browsing is a distinct world interaction.
- **Reward Exchange Desk:** lower-right amber counter. Select Redeem a Prize or Recycle a Prize, then use the unchanged transaction review. Cancel before attempting a transaction to return to the desk chooser. After attempting a transaction, use the existing return/pending behavior. The room stays paused throughout selection and review.
- **Expansion slots:** three back-wall cabinets marked Coming Soon; their stable IDs are expansion-1, expansion-2 and expansion-3. They display an informational notice, not a game or transaction. Claw Grab, Move to Mint and Feed Glutt retain their locations, playable mechanics and shared victory reward options. All six NPCs retain patrol behavior; one patrol waypoint was moved slightly so it clears the standalone cabinet.
- Keyboard/mouse/tap/joystick/controller controls, proximity, camera, background freeze, and existing wallet and contract flow remain in place.

## Progression rules (v1 — adjustable before acceptance)

Each **unique completed victory** awards 100 XP. Start at level 1 with 0 XP.
Each 500 XP advances one level; there is no artificial level cap. A victory
counts whether the player claims a prize or not. A loss, restart, abandoned
round, opening/closing a review, mint, redemption or recycle does not grant
XP. Existing stored victories count automatically on upgrade.

Select **Lv. / Stats → Badges** for the XP bar, current level, next-level XP,
and collected badge count. Badge cards contain original pixel-art icons,
progress toward the target, and collected/locked states. Filter all, collected
or locked badges and navigate the existing compact paginated overlay. The
room-level indicator is updated on profile changes and after recorded wins.

| Collection | Unlock |
|---|---|
| First Victory / Arcade Regular / Prize Hunter / Arcade Ace / Neon Legend / Arcade Icon | 1 / 5 / 10 / 25 / 50 / 100 total victories |
| Game Explorer / Arcade Explorer / World Tour | 2 / 3 / 5 distinct games with at least one win |
| Rookie / Specialist / Master (for every enabled game) | 1 / 10 / 25 wins in that game |

The three existing games provide 9 title-specific badges, plus 9 universal
badges (18 total). World Tour becomes attainable when at least five distinct
games have wins. Unlocked badges are derived with stable IDs from the stored
victory ledger; adding games extends the catalogue without invalidating
earlier unlocks. Tier artwork is reused across titles. All badges are
**off-chain profile collectibles, not NFTs, token rewards or mint eligibility**.

## Storage, compatibility and trust

The same immutable local event keys / unique server event keys underpin
counts and progression. The shared arcade-progression.js module derives
XP, level and badge grants from all deduplicated victories and per-game
counts. The backend derives progression from SQLite aggregates rather
than trusting submitted XP, level or badge fields or the 1,000-event
display window. No SQLite schema migration or contract migration is needed.
Existing wallet records and prior guest records are incorporated automatically.
Preserve the original service database and same chain/proxy configuration.

For the same wallet across devices, connect the wallet, select Stats →
Sync profile, then sign the existing message challenge. The same hosted
Node API and persistent SQLite database will return the shared progression.
Guest progress and unsynced wallet history remain local to that browser.
Offline fallback is device-specific, so cross-device totals may temporarily
differ until re-authentication/sync; clearing local data before syncing
can lose unsynced records. The existing service is a casual, client-reported
victory system, not an anti-cheat system or independent gameplay verifier.
Do not use XP, levels, badges or ranks to authorize token issuance, economic
rewards or competitive payouts. Confirmed on-chain receipt verification,
all original contract requirements, and existing reward choice behavior
remain unchanged. No live RPC, user-wallet signing, mint/burn/redemption
or deployment was performed for this build.

## Local testing (Windows PowerShell)

Extract into a separate development folder; open the inner
FunfartPrizeGrab-main folder in VS Code. With Node 24+ installed:

```powershell
npm ci
npm start
```

Open http://localhost:8787. By default a new installation has a new
runtime-private/profiles.sqlite. If updating from the last release, stop
the previous server and point ARCADE_DB to its backed-up existing database
or preserve the existing runtime-private directory in the original deployment.
Do not overwrite or commit a live database. Use the same public origin,
persistent disk and RPC configuration detailed in PROFILE-FEED-GLUTT-RELEASE.md.
GitHub Pages static hosting still supports local gameplay and progression but
cannot run the wallet profile API. Cross-device sync requires the Node service.

## Add future games without changing the contract

Use any expansion-1/2/3 entry in arcade-registry.js; supply a unique stable
gameId, title, label, game JS filename, artFile, and enabled:true. See the
current quick-start in MODULAR-ARCADE-DEVELOPER-GUIDE.md for a ready-to-use
Combo Challenge example. The shared game host reports a completed round to
the existing journal and exposes the normal optional reward choices. Three
per-game badge tiers and XP are automatic. Restart the Node server and
hard-reload the client after changing the registry. Keep established game IDs
unchanged so stored counts and badge identities remain stable. Existing
signed-in history remains if a game is retired, but the existing sync
service accepts newly submitted wins only for currently enabled games.

## Manual Git repository update

Back up your working release and (if using Node profiles) its database.
Copy the following from the new archive into your repository root:

- Replace index.html, arcade-game-host.js, arcade-registry.js, arcade-stats.js,
  arcade-stats-ui.js, arcade-stats.css, shop-engine.js, shop-render.js,
  shop-ui.js, shop.css, and server/profile-service.cjs.
- Add arcade-progression.js, assets/achievements/ (entire folder),
  assets/arcade/cabinet-expansion.png, and assets/arcade/counter-service.png.
- Update README.md and MODULAR-ARCADE-DEVELOPER-GUIDE.md; add this release note,
  the new QA files and tools/generate-progression-art.py for reproducibility.
- All existing game scripts, existing artwork, wallet configuration, package
  versions and original transaction handlers are retained. Do not remove older
  assets or commit node_modules, runtime-private, database files or .env.
- Review the diff; commit to a development branch, push, test, then merge
  when satisfied. For a Node deployment, restart the service after updating.

## Verification

See qa/progression-test-results.txt and qa/progression-browser-results.txt.
Unit/fixture tests exercise local progression, all existing game engines,
shared NFT reward routes, profile signatures, SQLite restart, wallet
isolation, exactly-once journal keys, new cabinet geometry and service chooser.
Browser scenarios use mocked ethers/network and disposable test wallets and
SQLite files; no live wallet or chain operations. Test your actual target
wallet/device and production deployment before promotion to stable.
