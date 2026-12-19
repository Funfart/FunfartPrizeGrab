"""Usage: python qa/reward_source_audit.py PATH_TO_BASELINE_ZIP"""
from pathlib import Path
from zipfile import ZipFile
from html.parser import HTMLParser
import sys, ast
APP = Path(__file__).resolve().parent.parent
EXPECTED = {'index.html','claw-engine.js','claw-render.js','claw-ui.js','claw.css','qa/browser_checks.py','qa/claw_ui_checks.cjs'}
class Check(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.refs=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if 'id' in attrs:self.ids.append(attrs['id'])
  if tag in ('script','link'):
   ref=attrs.get('src') or attrs.get('href')
   if ref:self.refs.append(ref)
def core(source):
 return source[source.index('  const CONTRACT_ADDRESS'):source.index('  // Presentation only:')]
with ZipFile(sys.argv[1]) as z:
 prefix='FunfartPrizeGrab-main/'
 old=z.read(prefix+'index.html').decode('utf-8')
 new=(APP/'index.html').read_text('utf-8')
 assert core(old)==core(new),'Web3 source core changed'
 changed=set()
 for info in z.infolist():
  if info.is_dir():continue
  assert info.filename.startswith(prefix),info.filename
  relative=info.filename[len(prefix):]
  dest=APP/relative
  assert dest.is_file(),f'Missing {relative}'
  if z.read(info.filename)!=dest.read_bytes():changed.add(relative)
 assert changed==EXPECTED,changed
 print('PASS verified archive: exact Web3 contract/wallet/transaction/metadata source core')
 print('PASS prior source, pixel art, sprites and room scripts preserved; seven expected presentation/QA files changed')
 a,b=Check(),Check();a.feed(old);b.feed(new)
 assert len(b.ids)==len(set(b.ids)) and set(a.ids).issubset(b.ids)
 assert all((APP/ref).is_file() for ref in b.refs if not ref.startswith(('http','//','#','data:')))
 ast.parse((APP/'qa/browser_checks.py').read_text())
 print('PASS original DOM IDs, unique new IDs, local asset references and browser test syntax')
