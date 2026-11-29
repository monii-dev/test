# Isolated DOM test on about:blank; no navigation/network. Only module import is stubbed.
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parent.parent
source=(root/'loader.js').read_text()
source=source.replace('document.currentScript.src','"https://example.invalid/loader.js"',1)
source=source.replace("Promise.all([import(new URL('chronomesh.mjs',src)),import(new URL('crypto.mjs',src))])","Promise.resolve([{},{}])",1)
source=source.replace('window.ChronoMesh=api;','window.ChronoMesh=api;window.testAdmission=showAdmission;',1)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844});page.set_content('<!doctype html><html><head></head><body></body></html>')
    page.evaluate(source)
    page.evaluate("""()=>{window.results=[];window.next=()=>testAdmission({message:'<img src=x onerror=alert(1)>',expires:Date.now()+60000,remaining:()=>1,active:()=>true}).then(v=>results.push(v));next().then(()=>next());}""")
    assert page.locator('.cm-dialog img').count()==0
    yes=page.locator('.cm-dialog .cm-yes')
    assert yes.is_disabled();page.wait_for_timeout(390);assert yes.is_enabled()
    page.evaluate("()=>{let e=document.querySelector('.cm-yes');e.click();e.click();}")
    assert yes.is_disabled();page.wait_for_timeout(380)
    assert page.evaluate('results')==[True];assert yes.is_disabled()
    page.evaluate("()=>document.querySelector('.cm-yes').click()")
    assert page.evaluate('results')==[True];page.wait_for_timeout(400);assert yes.is_enabled()
    page.locator('.cm-dialog button').first.click();page.wait_for_timeout(370)
    assert page.evaluate('results')==[True,False];b.close()
print('PASS: 실제 Chromium 격리 DOM — 악성 소개문 텍스트 표시, 중복 클릭 차단, 다음 모달 입력 잠금, 승인/거부 순서')
