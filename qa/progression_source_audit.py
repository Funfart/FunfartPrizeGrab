from pathlib import Path
import zipfile,sys
root=Path(__file__).resolve().parent.parent
expected={'index.html','arcade-game-host.js','arcade-registry.js','arcade-stats.js','arcade-stats-ui.js','arcade-stats.css','shop-engine.js','shop-render.js','shop-ui.js','shop.css','server/profile-service.cjs','qa/shop_engine_checks.cjs','qa/claw_reward_integration_checks.cjs','qa/browser_checks.py','qa/browser_profile_checks.cjs','qa/profile_service_checks.cjs','qa/profile_launcher_checks.cjs','README.md','MODULAR-ARCADE-DEVELOPER-GUIDE.md'}
with zipfile.ZipFile(sys.argv[1]) as z:
    names={Path(n).relative_to(Path(n).parts[0]).as_posix():n for n in z.namelist() if not n.endswith('/')}
    missing={n for n in names if not (root/n).is_file()}
    changed={n for n,v in names.items() if (root/n).is_file() and (root/n).read_bytes()!=z.read(v)}
    assert not missing,missing
    assert changed==expected,(changed,expected)
    print(f'PASS all {len(names)} prior files retained; {len(names)-len(changed)} byte-identical; exactly {len(changed)} intentional source, documentation and QA changes')
    old=z.read(names['index.html']).decode();new=(root/'index.html').read_text()
    def cut(x,a,b):
        start=x.index(a);return x[start:x.index(b,start+len(a))]
    for a,b in [
        ('  const CONTRACT_ADDRESS =','  const collectionModal ='),
        ('  async function runStationAction','  $("close-machine").addEventListener'),
        ('  mintButton.addEventListener("click"','  $("burn-prize-select").addEventListener("change"')
    ]:
        assert cut(old,a,b)==cut(new,a,b),a
    print('PASS existing wallet/contract configuration, ABI, mint/redeem/recycle handlers, read/refresh, reward receipt conditions and guarded transaction entry points byte-identical')
    old=z.read(names['server/profile-service.cjs']).decode();new=(root/'server/profile-service.cjs').read_text()
    assert cut(old,'function ethersAdapters',' function profile(w)')==cut(new,'function ethersAdapters',' function profile(w)')
    assert old[old.index(' function leaderboard(game)'):]==new[new.index(' function leaderboard(game)'):]
    print('PASS original server verification, DB schema, signature/login/sync validation, leaderboard and receipt adjudication unchanged')
    assert not any(n.startswith('assets/') or n.startswith('games/') for n in changed)
    print('PASS all previous game modules and assets byte-identical')
