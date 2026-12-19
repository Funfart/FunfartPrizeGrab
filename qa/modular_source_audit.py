"""Usage: python qa/modular_source_audit.py PATH_TO_PRIOR_NFT_INTEGRATION_ZIP"""
from pathlib import Path
from zipfile import ZipFile
from html.parser import HTMLParser
import sys,ast
APP=Path(__file__).resolve().parent.parent
EXPECTED={'index.html','shop-engine.js','shop-render.js','shop-ui.js','claw-ui.js','claw.css','qa/claw_ui_checks.cjs','qa/claw_reward_integration_checks.cjs','qa/browser_checks.py'}
def core(s):return s[s.index('  const CONTRACT_ADDRESS'):s.index('  // Presentation only:')]
class Check(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.refs=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if 'id' in attrs:self.ids.append(attrs['id'])
  if tag in ('script','link'):
   ref=attrs.get('src') or attrs.get('href')
   if ref:self.refs.append(ref)
with ZipFile(sys.argv[1]) as z:
 prefix='FunfartPrizeGrab-main/'
 old=z.read(prefix+'index.html').decode()
 new=(APP/'index.html').read_text()
 assert core(old)==core(new),'Contract/wallet source changed'
 changes=set()
 for info in z.infolist():
  if info.is_dir():continue
  assert info.filename.startswith(prefix)
  rel=info.filename[len(prefix):]
  dest=APP/rel;assert dest.is_file(),f'Missing {rel}'
  if dest.read_bytes()!=z.read(info.filename):changes.add(rel)
 assert changes==EXPECTED,changes
 a,b=Check(),Check();a.feed(old);b.feed(new)
 assert set(a.ids).issubset(b.ids) and len(b.ids)==len(set(b.ids))
 assert all((APP/r).is_file() for r in b.refs if not r.startswith(('http','//','#','data:')))
 ast.parse((APP/'qa/browser_checks.py').read_text())
 print('PASS exact original Web3 core: contract, ABI, wallet, transaction, supply/ticket checks, inventory, metadata')
 print('PASS every prior archive file retained; only expected nine integration/QA files changed; all original art and gameplay engine retained')
 print('PASS original DOM IDs preserved, new IDs unique, local files resolve, browser QA syntax')
