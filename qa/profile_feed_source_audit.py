from pathlib import Path
import sys,zipfile
root=Path(__file__).resolve().parent.parent
expected={'index.html','arcade-game-host.js','arcade-registry.js','shop-engine.js','shop-ui.js','arcade-stats-ui.js','arcade-stats.css','qa/shop_engine_checks.cjs','qa/claw_reward_integration_checks.cjs','qa/browser_checks.py'}
with zipfile.ZipFile(sys.argv[1]) as z:
    names={Path(n).relative_to(Path(n).parts[0]).as_posix():n for n in z.namelist() if not n.endswith('/')}
    missing={n for n in names if not (root/n).is_file()}
    changed={n for n,v in names.items() if (root/n).is_file() and (root/n).read_bytes()!=z.read(v)}
    assert not missing,missing
    assert changed==expected,(changed,expected)
    print(f'PASS all {len(names)} prior files retained; {len(names)-len(changed)} byte-identical; exactly {len(changed)} intentional source/QA changes')
    old=z.read(names['index.html']).decode();new=(root/'index.html').read_text()
    def cut(x,a,b):
        start=x.index(a);return x[start:x.index(b,start+len(a))]
    for a,b in [('  const CONTRACT_ADDRESS =','  const $ = (id)'),('  async function redeemCurrentPrize','  function renderBurnOptions'),('  async function burnPrizeForTicketsFromUI','  async function refreshArcade'),('  async function mintRandomPrize','  function errorMessage')]:
        assert cut(old,a,b)==cut(new,a,b),a
    print('PASS exact existing contract configuration, ABI, mint/redeem/recycle handlers and receipt conditions preserved')
    assert not any(n.startswith('assets/') or n.startswith('games/') for n in changed)
    print('PASS all previous game modules and artwork byte-identical')
with zipfile.ZipFile(sys.argv[2]) as z:
    assets={n.split('/assets/',1)[1]:n for n in z.namelist() if '/assets/' in n and not n.endswith('/')}
    for n,p in assets.items():assert (root/'assets/feed-glutt'/n).read_bytes()==z.read(p),n
    print(f'PASS {len(assets)} supplied Feed Glutt artwork files retained byte-identically')
