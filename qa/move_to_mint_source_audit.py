"""Audit the Move to Mint release against the preserved modular baseline and source ZIP."""
import ast
from pathlib import Path
import sys
import zipfile

root=Path(__file__).resolve().parent.parent
baseline, source=map(Path,sys.argv[1:3])
expected={'arcade-registry.js','arcade-game-host.js','qa/browser_checks.py',
          'qa/modular_arcade_checks.cjs','qa/claw_reward_integration_checks.cjs'}

def entries(z):
    return {Path(n).relative_to(Path(n).parts[0]).as_posix():n for n in z.namelist() if not n.endswith('/')}

with zipfile.ZipFile(baseline) as z:
    names=entries(z)
    missing={n for n in names if not (root/n).is_file()}
    different={n for n, path in names.items() if (root/n).is_file() and (root/n).read_bytes()!=z.read(path)}
    assert not missing, missing
    assert different==expected, (different,expected)
    print(f'PASS all {len(names)} previous files retained; {len(names)-len(different)} identical; exactly {len(different)} intended source/QA changes')
    print('PASS index.html (wallet, contract addresses, ABI, mint/redeem/recycle), shop and Claw modules, and existing artwork byte-identical')
with zipfile.ZipFile(source) as z:
    originals=entries(z)
    new_art=list((root/'assets/move-to-mint').glob('*.png'))
    assert len(new_art)==29
    for f in new_art:
        assert f.read_bytes()==z.read(originals[f.name]),f.name
    assert not list((root/'assets/move-to-mint').glob('*.js'))
    print('PASS 29 original MoveToMint room and character PNG files byte-identical; no original wallet or token-gate scripts imported')
ast.parse((root/'qa/browser_checks.py').read_text())
assert (root/'games/combo-demo.js').is_file()
assert (root/'assets/arcade/cabinet-move-to-mint.png').is_file()
print('PASS browser acceptance script parses; previous Combo example and new cabinet art present')
