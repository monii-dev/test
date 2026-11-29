from playwright.sync_api import sync_playwright
import json,time
from pathlib import Path
results=[]
def test(n,fn):
    try: fn(); results.append({'test':n,'result':'PASS'}); print('PASS',n,flush=True)
    except Exception as e: results.append({'test':n,'result':'FAIL','error':str(e)}); print('FAIL',n,str(e)[:500],flush=True)
def check(v): assert v
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
    ctx=browser.new_context(); root=Path(__file__).resolve().parent.parent
    def serve(route):
        from urllib.parse import urlparse
        path=root / urlparse(route.request.url).path.lstrip('/')
        if not path.is_file(): return route.fulfill(status=404,body='Not found')
        mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}.get(path.suffix,'application/octet-stream')
        route.fulfill(status=200,content_type=mime,body=path.read_bytes())
    ctx.route('https://mesh.test/**',serve); pages=[ctx.new_page() for _ in range(3)]
    for x in pages: x.goto('https://mesh.test/tests/browser.html'); x.wait_for_function('window.ready')
    a,b,c=pages
    inv=a.evaluate('mesh.create()')
    def admit(x):
        x.evaluate('(inv)=>mesh.join(inv)',inv);a.wait_for_function('mesh.pending.size===1',timeout=8000)
        check(x.evaluate('mesh.links.size===0 && mesh.members.size===0'))
        a.evaluate('mesh.approve([...mesh.pending.keys()][0],true)');x.wait_for_function('mesh.approved',timeout=8000)
    test('실제 Chromium WebRTC: 승인 전 연결 없음 및 승인 후 참가',lambda:admit(b))
    test('두 브라우저 페이지 사이 실제 DataChannel 연결',lambda:[x.wait_for_function('mesh.neighbors().length===1',timeout=12000) for x in [a,b]])
    test('세 번째 참가자 승인',lambda:admit(c))
    test('세 페이지 Full Mesh 실제 DataChannel 3쌍',lambda:[x.wait_for_function('mesh.neighbors().length===2',timeout=15000) for x in pages])
    ids=[x.evaluate('mesh.meId') for x in pages]
    test('공통 시계 실제 샘플 획득',lambda:b.wait_for_function('mesh.clock.samples.length>=2',timeout=8000))
    def start():
        a.evaluate('mesh.start()');
        for x in pages:x.wait_for_function("mesh.status==='playing' && !mesh.mqtt",timeout=8000)
    test('게임 시작 후 MQTT 대용 버스 종료, P2P 유지',start)
    def direct():
        a.evaluate('(id)=>mesh.send(id,"input",{test:123})',ids[1]);b.wait_for_function('mesh.events.some(x=>x[0]==="data"&&x[1].data?.test===123)',timeout=5000)
    test('MQTT 종료 뒤 직접 데이터 전달',direct)
    def failover():
        a.evaluate('(id)=>{mesh.blockLinks=new Set([id]);}',ids[1]);b.evaluate('(id)=>{mesh.blockLinks=new Set([id]);}',ids[0]);a.wait_for_function('(id)=>mesh.candidates(id).some(p=>p.length===3)',arg=ids[1],timeout=8000);a.evaluate('(id)=>mesh.send(id,"input",{test:456})',ids[1]);b.wait_for_function('mesh.events.some(x=>x[0]==="data"&&x[1].data?.test===456)',timeout=8000);check(a.evaluate('!mesh.mqtt'))
    test('A-B 장애 모사: C 경유 실제 데이터 전달, MQTT 불필요',failover)
    def repair():
        a.evaluate('(id)=>{mesh.blockLinks.clear();mesh.links.get(id).pc.close();mesh.links.get(id).open=false;}',ids[1]);b.evaluate('(id)=>{mesh.blockLinks.clear();mesh.links.get(id).pc.close();mesh.links.get(id).open=false;}',ids[0]);
        for x in [a,b]: x.wait_for_function('mesh.neighbors().length===2',timeout=20000)
    test('실제 RTC 연결 종료 후 참가자 경유 신호로 재연결',repair)
    for x in pages: x.evaluate('mesh.close()')
    # Main demo UI smoke check without public broker access.
    ui=ctx.new_page();errors=[];ui.on('pageerror',lambda e:errors.append(str(e)));ui.goto('https://mesh.test/index.html');ui.wait_for_timeout(400);test('메인 UI 로딩 및 CSP 환경에서 스크립트 오류 없음',lambda:check(ui.locator('h1').inner_text()=='Mesh Lab' and not errors));ui.screenshot(path=str(Path(__file__).parent/'ui.png'),full_page=True);browser.close()
Path(__file__).with_name('browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)); print('TOTAL',sum(r['result']=='PASS' for r in results),'/',len(results),flush=True)
