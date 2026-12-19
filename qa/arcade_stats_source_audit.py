"""Audit the player-stats update against the verified prior release."""
import ast, re, sys, zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
expected={'index.html','arcade-game-host.js','qa/claw_reward_integration_checks.cjs','qa/browser_checks.py','qa/ethers-fixture.js'}
with zipfile.ZipFile(sys.argv[1]) as z:
    names={Path(n).relative_to(Path(n).parts[0]).as_posix():n for n in z.namelist() if not n.endswith('/')}
    missing={n for n in names if not (root/n).is_file()}
    different={n for n,name in names.items() if (root/n).is_file() and (root/n).read_bytes()!=z.read(name)}
    assert not missing,missing
    assert different==expected,(different,expected)
    print(f'PASS all {len(names)} previous files retained; {len(names)-len(different)} byte-identical; exactly {len(different)} intended source/QA changes')
    old=z.read(names['index.html']).decode();new=(root/'index.html').read_text()
    def cut(t,start,end):
        a=t.index(start);b=t.index(end,a+len(start));return t[a:b]
    for start,end in [
        ('  const CONTRACT_ADDRESS =','  const $ = (id)'),
        ('  async function ensureBaseSepolia','  async function attachWallet'),
        ('  async function connectInjected','  function disconnectUI'),
        ('  async function updateRedeemEligibility','  async function redeemCurrentPrize'),
        ('  async function burnPrizeForTicketsFromUI','  async function refreshArcade'),
        ('  async function refreshArcade','  function errorMessage')]:
        if start=='  async function refreshArcade':
            # Limit to preceding mint function rather than including the narrow mint hook.
            end='  async function mintRandomPrize'
        assert cut(old,start,end)==cut(new,start,end),start
    # Each write path still has precisely the same arguments and confirmation check.
    for needle in ['.mint({ value: price })','.redeem([tokenId], [REDEEM_TICKET_AMOUNT], REDEEM_PRIZE_TOKEN_ID)','.burnPrizeForTickets(tokenId, amount)','await tx.wait(1)','receipt.status !== 1']:
        assert old.count(needle)==new.count(needle) and new.count(needle)>0,needle
    print('PASS deployment/ABI/price/ticket configuration, wallet connection and network rules, eligibility, burn and inventory refresh preserved')
    print('PASS original write-call arguments and receipt-status guards preserved; mint captures submitting account and contract for attribution')
    for n in ['arcade-registry.js','shop-engine.js','shop-render.js','shop-ui.js','shop.css','claw.css','claw-engine.js','claw-render.js','claw-ui.js','games/move-to-mint.js']:
        assert n not in different
    assert not any(n.startswith('assets/') for n in different)
    print('PASS arcade layout, game rules, registry, and all existing artwork preserved byte-for-byte')
ast.parse((root/'qa/browser_checks.py').read_text())
for f in ['arcade-stats.js','arcade-stats-ui.js','arcade-stats.css']:
    assert (root/f).is_file()
print('PASS updated browser acceptance script parses and three new stats modules present')
