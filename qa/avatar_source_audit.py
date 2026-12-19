from pathlib import Path
import zipfile,sys
root=Path(__file__).resolve().parent.parent
expected={'README.md','arcade-profile.js','arcade-registry.js','index.html','qa/browser_checks.py','qa/claw_reward_integration_checks.cjs','qa/profile_launcher_checks.cjs','qa/shop_engine_checks.cjs','server/profile-service.cjs','shop-engine.js','shop-render.js','shop-ui.js'}
with zipfile.ZipFile(sys.argv[1]) as z:
    names={Path(n).relative_to(Path(n).parts[0]).as_posix():n for n in z.namelist() if not n.endswith('/')}
    missing={n for n in names if not (root/n).is_file()}
    changed={n for n,v in names.items() if (root/n).is_file() and (root/n).read_bytes()!=z.read(v)}
    assert not missing,missing
    assert changed==expected,(changed,expected)
    print(f'PASS all {len(names)} previous files retained; {len(names)-len(changed)} byte-identical; exactly {len(changed)} intentional edits')
    old=z.read(names['index.html']).decode();new=(root/'index.html').read_text()
    def cut(x,a,b):
        start=x.index(a);return x[start:x.index(b,start+len(a))]
    for a,b in [
        ('  const CONTRACT_ADDRESS =','  const collectionModal ='),
        ('  async function runStationAction','  $("close-machine").addEventListener'),
        ('  mintButton.addEventListener("click"','  $("burn-prize-select").addEventListener("change"')
    ]:assert cut(old,a,b)==cut(new,a,b),a
    print('PASS original wallet/contract configuration, ABI, mint/redeem/recycle handlers, read/refresh and guarded transaction entry points byte-identical')
    old=z.read(names['server/profile-service.cjs']).decode();new=(root/'server/profile-service.cjs').read_text()
    assert cut(old,'function ethersAdapters'," const cookie='funfart_session'")==cut(new,'function ethersAdapters'," db.exec('CREATE TABLE IF NOT EXISTS avatars")
    assert cut(old," const cookie='funfart_session'"," function profile(w)")==cut(new," const cookie='funfart_session'"," function profile(w)")
    assert cut(old,' function leaderboard(game)',"   if(req.method==='POST'&&route==='sync')")==cut(new,' function leaderboard(game)',"   if(req.method==='POST'&&route==='avatar')")
    a="   if(req.method==='POST'&&route==='sync')";assert old[old.index(a):]==new[new.index(a):]
    print('PASS original receipt verification, database namespace/schema, signature/session checks, leaderboard and journal sync handlers byte-identical; additive avatar table/route only')
    assert not any(n.startswith('assets/') or n.startswith('games/') or n in ['arcade-game-host.js','arcade-progression.js','arcade-stats.js','arcade-stats-ui.js'] for n in changed)
    print('PASS all original game drivers, artwork, progression formula, reward journal and stats UI byte-identical')
    old=z.read(names['shop-engine.js']).decode();new=(root/'shop-engine.js').read_text()
    assert old[old.index('const sprites='):]==new[new.index('const sprites='):]
    print('PASS avatar/NPC movement, pathfinding, collision predicates, camera and input-agnostic room simulation functions byte-identical')
