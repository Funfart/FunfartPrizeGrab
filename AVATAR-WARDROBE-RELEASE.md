# Funfart Arcade World — Persistent Avatar Wardrobe

Development update from the SHA-256-verified Player Progression, Achievements
and Arcade Services build. All original games, sprite sheets, contract
addresses, ABI, wallet connections, reward calculations, and mint/redeem/recycle
transaction handlers remain in place.

## Play and customize

Open Avatar from the arcade toolbar or approach the STYLE wardrobe on the
right wall (the former decorative display shelf; its original collision
footprint is unchanged). Select Characters, Auras or Charms, browse with
Previous/Next, inspect the unlock requirement and rotate the live eight-direction
sprite preview. Locked items may be previewed but not equipped. Equip an
unlocked item to change that slot; equip its starter item to remove a cosmetic.
Close the modal to return to the same position. The background pauses while
the wardrobe is open. Keyboard, mouse, touch and the standard gamepad modal
navigation work just as for other arcade services.

All appearances are visual only. Characters use the seven supplied
eight-direction sprite sheets including the original robot. NPCs retain their
own appearance and behavior. Auras are floor rings, and charms are floating
pixel-art accessories rendered beside the player. Only the arcade-world
avatar changes; individual arcade games keep their own characters and rules.

## Initial unlock catalogue (tuning v1)

The shared arcade-avatar.js catalogue contains 18 items. Progression remains
100 XP per unique recorded win and 500 XP per level. XP is cumulative and is
not spent; no mint, redemption, burn, token fee or extra signature is required
to equip an unlocked item.

| Slot | Cosmetic | Requirement |
|---|---|---|
| Character | Arcade Bot | Starter |
| Character | Rust Runner | 100 XP |
| Character | Goggle Adventurer | Level 2 |
| Character | Rustbelle | Arcade Regular (5 wins) |
| Character | Rustbite Maven | 1,000 XP |
| Character | Vexa Grit | Level 4 |
| Character | Punk Rabbit | Arcade Explorer (wins in 3 games) |
| Aura | Classic Green | Starter |
| Aura | Cyber Cyan | 200 XP |
| Aura | Neon Magenta | Level 3 |
| Aura | Explorer Violet | Game Explorer (wins in 2 games) |
| Aura | Champion Gold | Arcade Ace (25 wins) |
| Charm | No Charm | Starter |
| Charm | Victory Star | First Victory |
| Charm | Claw Grab Charm | Claw Grab Rookie |
| Charm | Glutt Charm | Feed Glutt Rookie |
| Charm | Mint Runner Bolt | Move to Mint Rookie |
| Charm | Arcade Ace Crown | Arcade Ace |

Three starter selections are unlocked by default. Existing victories,
levels and badge IDs are used immediately; no duplicate reward events or
new unlock claims are created. Each slot can be equipped independently.
The wardrobe catalogue and art are original project assets or simple
procedural pixel art; existing sprite files are not modified.

## Persistence and sync

- Guest and unsigned connected-wallet loadouts are stored locally, separately
  by chain, prize contract and wallet/guest identity. If browser storage is
  unavailable, the current session can still equip eligible items, with a
  warning that the selection is not durable.
- Signed-in wallets use the existing same-origin profile service. Open Stats
  and Sync profile as before. The server uses stored deduplicated victory
  counts to derive eligibility; cosmetics are validated against the server
  catalogue. It stores one equipped loadout and a revision for each wallet
  in an additive SQLite avatars table. An old profile DB is upgraded on
  startup without rewriting prior records. Revision checks prevent stale
  devices from overwriting newer changes silently. A conflict refreshes the
  profile and prompts the player to equip again.
- Reconnect/sign in on another device using the same service to recover
  the saved loadout. Open the wardrobe or Stats to refresh remote changes.
  The signed-in server selection is canonical. A device-only loadout does
  not automatically overwrite the server selection on sign-in; simply equip
  the desired unlocked items after syncing. On a profile outage the app uses
  device-local progression and selections rather than assuming remote unlocks.
  Once sync returns, the remote selection is restored. No blockchain asset
  ownership or on-chain mint eligibility is inferred from appearance.

The existing casual victory journal is not anti-cheat; cosmetics, XP and
badges have no economic value or effect on contract rules. The wallet profile
service remains optional, and GitHub Pages alone only supports local
progression and local loadouts.

## Local run and update

Unzip this release into a separate development folder. From the extracted
inner FunfartPrizeGrab-main directory using Node.js 24+:

```powershell
npm ci
npm start
```

Open http://localhost:8787. For an existing service, stop it, back up the
persisted SQLite DB (including WAL state; make a consistent backup), then
upgrade frontend and backend together while keeping the same database and
origin. Do not commit runtime-private, .env, credentials, node_modules or
database files. The service creates the avatars table automatically.

Manual Git update from the prior progression release:
- Add arcade-avatar.js, arcade-avatar-ui.js, avatar.css.
- Replace index.html, arcade-profile.js, arcade-registry.js, shop-engine.js,
  shop-render.js, shop-ui.js, server/profile-service.cjs.
- Update README.md and add this release note and current QA evidence/tests.
- Preserve all existing game files and artwork. Keep all three expansion
  cabinets, the standalone Prize Grab, separate collection counter and
  reward exchange desk.

To add a future cosmetic, add a stable ID and XP/level/achievement gate in
arcade-avatar.js. A new character ID must correspond to an eight-direction
sprite in shop-engine.js. New visual auras/charm types can be rendered in
shop-render.js. Restart the server and refresh the browser together; keep
established IDs and gates stable so previously earned selections remain
eligible. Future games still use the modular progression/reward pathway.

## Verification

See qa/avatar-test-results.txt for actual test evidence. Tests use disposable
wallets, isolated SQLite fixtures and mocked receipts. No production
deployment, live Base Sepolia calls or user-wallet transactions were made.
