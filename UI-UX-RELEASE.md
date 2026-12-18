# Funfart Arcade — Single-Scene UI/UX Refresh

**Development candidate — local visual acceptance pending.** Based on the supplied `FunfartPrizeGrab-main.zip`.

## Run

The active entry point remains `index.html`. Extract the ZIP and open the project folder in VS Code. Start Live Server, or run from that folder:

```powershell
py -m http.server 8000
```

Open `http://localhost:8000/`. If you deploy to GitHub Pages, the updated `index.html` is the only runtime file that needs replacing (keep your original as a backup). No build step, React migration, contract deployment, or dependency installation is required for the app itself.

## New experience

- Arcade opens directly into one responsive scene; the existing opening artwork is still available from the top-left brand button.
- The prize generator stays in the same stage while Grab, Redeem and Recycle switch in a compact control console. Mint/redeem reward reveal, existing GIFs and confetti remain in the stage.
- Wallet connection, wallet/network state, mint price, eligible prize type count, contract state, refresh, collection and activity/transaction links are kept at the main scene level.
- Collection browser uses pages (3 cards on desktop, 2 on medium screens, 1 on narrow phones) and keeps the available/owned tabs. It preserves actual contract inventory and metadata.
- Dark arcade cabinet with a lime primary action, purple tabs, pink accents, cyan status labels and a neutral fallback when existing remote artwork cannot load.
- Mobile stacks the same stage above the console. Primary action buttons are fixed to their console footer. Scrollable details are limited to their own panels if content or viewport height requires them; extremely short/narrow viewports allow normal page scrolling for accessibility.
- Tab keyboard navigation, focus restoration, collection modal focus containment, and reduced-motion styling.

## Preservation and safety

- Proxy address, Base Sepolia chain ID, network setup, ABI, wallet and WalletConnect code, price reads, RNG/event-authoritative mint path, ticket #10 / current prize #11 redemption, burn eligibility and confirmation, ERC-1155 balances, explorer destinations, verified IPFS metadata/art retrieval, polling and event subscriptions remain unchanged.
- The one presentation handler correction ensures that Refresh Prizes cannot falsely report success when no wallet/contract is connected. Collection cards gained keyboard focus. No changes to smart contracts, deployment addresses or transaction parameters.
- All six original historical HTML variants and the original README are byte-identical. Original ZIP remains untouched.
- No wallet was connected and no live Base Sepolia transaction or RPC request was made during this redesign. Test fixtures are isolated in `qa/` and are never loaded by `index.html`.

## Acceptance status

| Check | Result |
|---|---|
| Active entry file HTML parsed; IDs unique and original JS ID references present | PASS |
| ARIA controls/labels resolve; transaction buttons disabled initially | PASS |
| JavaScript syntax (`node --check` on extracted inline script) | PASS |
| Core source comparison (including Web3 operations): unchanged except keyboard focus for inventory cards | PASS |
| Original historical files and original README: byte comparison | PASS |
| Node UI unit test: action tabs, keyboard arrows/Home/End handler, panel visibility and ARIA state | PASS for tested arrows, End and click paths |
| Node UI unit test: responsive collection pagination and boundaries | PASS |
| Node UI unit test: art fallback and optional title screen | PASS |
| Full Chromium viewport / visual and fixture transaction flow tests | NOT RUN — browser binary unavailable; installation returned HTTP 403 |
| Live wallet, WalletConnect, Base Sepolia and IPFS | NOT TESTED — use your approved test environment |

## Local QA (offline fixtures)

For lightweight tests of the UI controller (Node.js):

```powershell
node qa/ui_unit_checks.cjs
```

For actual Chromium interaction and viewport regression checks (Python and Playwright, optional QA dependencies only):

```powershell
py -m pip install playwright
py -m playwright install chromium
py qa/browser_checks.py
```

This test harness intercepts every external browser request and provides an offline ethers/provider and metadata fixture. It tests desktop 1440×900, 1366×768, 1280×720, mobile 390×844, 320×568, and landscape 844×390; keyboard tabs; modal focus; collection paging; mint event reveal; redemption and burn paths with synthetic balances. It writes diagnostic screenshots and `qa/results.txt` on a successful run. It does NOT contact a real chain or sign real transactions. If using an existing Chrome/Chromium binary, set `CHROMIUM_EXECUTABLE` to its full path before running. The test code is provided but its Chromium assertions were not executed in the packaging environment.

## Known limitations / manual playtest

- Original artwork, NFTs and GIFs depend on existing remote IPFS sources and the original CDN imports. CSS fallback art is intentional if those assets are unavailable; original asset URIs have not been replaced.
- The supplied WalletConnect project ID is rejected by the original placeholder check. Configure a valid Reown/WalletConnect project ID you control before testing QR/deep-link wallet connection. The injected wallet connection remains configured as before.
- On short phones, long eligibility/error/metadata strings can require scrolling *inside* the relevant panel, not a long page. Browser zoom or extremely short/narrow devices may require page scrolling to keep controls accessible. No visual fit certification until browser testing.
- Before publishing: test the stage artwork, wallet connection, refresh, collection paging, wallet rejection, successful mint/redeem, burn cancel and burn confirmation using a suitable test wallet and existing testnet contract. Confirm full transaction messages and explorer links remain reachable on phone and desktop. Never burn an NFT you wish to keep.
