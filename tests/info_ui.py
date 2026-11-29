from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re
r=Path(__file__).resolve().parent.parent;source=(r/'shared/info.js').read_text();child=(r/'shared/info/index.html').read_text();back=(r/'shared/arcade-back.js').read_text()
# about:blank isolated DOM harness, in-memory storage and injected same-origin child (no actual web navigation).
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844});page.set_content('<!doctype html><html><head></head><body><button id="arcadeInfoButton">i</button></body></html>')
 page.evaluate("""()=>{window.saved={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v}})}""")
 def adapted(mode):
  return source.replace("new URL('./info/index.html',document.currentScript.src),mode=document.currentScript.dataset.mode||'manual'",f"new URL('https://arcade.test/shared/info/index.html'),mode='{mode}'").replace('f.src=url.href;',"f.srcdoc=window.childTemplate.replace('const mode=new URLSearchParams(location.search).get(\\'mode\\');', 'const mode='+JSON.stringify(kind)+';').replaceAll(\"location.protocol==='file:'?'*':location.origin\",\"'*'\");").replace("e.origin!==(location.protocol==='file:'?'null':location.origin)","e.origin!=='null'")
 page.evaluate('(s)=>window.childTemplate=s',child)
 page.evaluate(adapted('home'));overlay=page.locator('#arcadeInfoOverlay');frame=page.frame_locator('#arcadeInfoOverlay iframe');frame.locator('#dialog[open]').wait_for(timeout=6000)
 assert frame.locator('#skip-wrap').is_hidden();frame.locator('#security-tab').click();frame.locator('#open-p2p').click();assert frame.locator('#p2p-page').is_visible();frame.locator('#p2p-ip').click();assert frame.locator('#ip-page').is_visible();frame.locator('#back').click();assert frame.locator('#p2p-page').is_visible();frame.locator('#back').click();assert frame.locator('#dialog').is_visible();frame.locator('#done').click();overlay.wait_for(state='detached',timeout=5000);assert page.evaluate("saved['arcade.info.home.seen.v1']")=='1';print('PASS home first, security tabs, nested explanation, dismiss')
 page.locator('#arcadeInfoButton').click();frame.locator('#done').click();overlay.wait_for(state='detached');print('PASS manual i button')
 page.evaluate(adapted('home'));assert overlay.count()==0;print('PASS home seen flag')
 page.evaluate(adapted('online'));frame.locator('#dialog[open]').wait_for();assert frame.locator('#security-tab').get_attribute('aria-selected')=='true';assert frame.locator('#skip-wrap').is_visible();frame.locator('#done').click();overlay.wait_for(state='detached');assert page.evaluate("saved['arcade.info.online.skip.v1']??null") is None;print('PASS closing online modal without opt-out')
 page.evaluate(adapted('online'));frame.locator('#dialog[open]').wait_for();frame.locator('#skip-online').check();frame.locator('#done').click();overlay.wait_for(state='detached');assert page.evaluate("saved['arcade.info.online.skip.v1']")=='1';page.evaluate(adapted('online'));assert overlay.count()==0;print('PASS online opt-out persistence')
 # back script, use synthetic location (only replacing the global location reference in the harness)
 for suffix,visible in [('',False),('?back=0',False),('?back=1',True),('?back=1&back=1',False),('?back=https://evil.test',False),('?back=javascript%3Aalert(1)',False),('?back=01',False)]:
  page.set_content('<button id="arcadeHome">홈으로</button>');page.evaluate('(s)=>{window.fakeLocation={search:s,href:"https://arcade.test/minigame/games/bumper-arena/index.html"+s,assign:u=>window.target=u};window.target=null}',suffix);page.evaluate(back.replace('location.','fakeLocation.'));btn=page.locator('#arcadeHome');assert btn.is_visible()==visible
  if visible:btn.click();assert page.evaluate('window.target')=='https://arcade.test/minigame/index.html'
 print('PASS 7 back parameter variants, fixed target');b.close()
