/* Common information overlay. No secret / user-provided URL is forwarded. */
(()=>{'use strict';
const base=new URL('./info/index.html',document.currentScript.src),mode=document.currentScript.dataset.mode||'manual';
const HOME='arcade.info.home.seen.v1',ONLINE='arcade.info.online.skip.v1';
let active=null, pageAcknowledged=false;
const read=k=>{try{return localStorage.getItem(k)==='1'}catch{return false}};
const save=k=>{try{localStorage.setItem(k,'1')}catch{}};
const css=document.createElement('style');css.textContent=`#arcadeInfoButton{display:grid;place-items:center;width:42px;height:42px;flex:none;padding:8px;background:#1a1d24;border:1px solid #465469;color:#edf2fa;border-radius:50%;cursor:pointer}#arcadeInfoButton svg{width:24px;height:24px;pointer-events:none}#arcadeInfoButton:hover{background:#25334a}#arcadeInfoButton:focus-visible{outline:2px solid #82b9ff;outline-offset:3px}#arcadeInfoOverlay{position:fixed;inset:0;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;background:transparent!important;overflow:hidden!important;box-shadow:none!important}#arcadeInfoOverlay::backdrop{background:#000a}#arcadeInfoOverlay iframe{width:100%;height:100%;border:0;display:block;background:transparent}#arcadeInfoFallback{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 28px));max-height:90%;overflow:auto;border:1px solid #465469;border-radius:16px;background:#151b27;color:#edf2fa;padding:22px;font:15px/1.6 system-ui}#arcadeInfoFallback button{display:block;width:100%;margin-top:12px;min-height:44px;color:#fff;background:#253248;border:1px solid #46556b;border-radius:10px}#arcadeInfoFallback label{display:block;margin-top:12px}#arcadeInfoFallback[hidden],#arcadeInfoOverlay iframe[hidden]{display:none!important}`;document.head.append(css);
function open(kind='manual'){
 if(active)return active.promise;
 const previous=document.activeElement,d=document.createElement('dialog');d.id='arcadeInfoOverlay';d.setAttribute('aria-label',kind==='online'?'온라인 접속 안내':'ARCADE 안내');
 const f=document.createElement('iframe');f.title='ARCADE 정보 안내';f.referrerPolicy='no-referrer';const url=new URL(base);url.searchParams.set('mode',kind);f.src=url.href;
 const fallback=document.createElement('section');fallback.id='arcadeInfoFallback';fallback.hidden=true;
 const h=document.createElement('h2');h.textContent=kind==='online'?'온라인 접속 안내':'ARCADE 안내';const p=document.createElement('p');p.textContent='온라인 멀티플레이는 P2P 연결을 사용합니다. 같은 방의 참가자에게 IP 주소가 노출될 수 있으며, 통신 방해 공격 등의 피해가 발생할 수 있습니다. 신뢰할 수 있는 사람과만 플레이하세요.';fallback.append(h,p);
 const skip=document.createElement('input');skip.type='checkbox';if(kind==='online'){const label=document.createElement('label');label.append(skip,document.createTextNode(' 다시 보지 않기'));fallback.append(label)}
 const close=document.createElement('button');close.type='button';close.textContent='확인';fallback.append(close);d.append(f,fallback);
 let resolve;const promise=new Promise(r=>resolve=r);active={promise,kind};let settled=false,timer;
 function finish(never=false){if(settled)return;settled=true;clearTimeout(timer);window.removeEventListener('message',receive);if(kind==='home')save(HOME);if(kind==='online'){pageAcknowledged=true;if(never===true)save(ONLINE)}if(d.open)d.close();d.remove();active=null;if(previous?.isConnected)previous.focus({preventScroll:true});resolve(true)}
 function receive(e){if(e.source!==f.contentWindow||e.origin!==(location.protocol==='file:'?'null':location.origin)||!e.data||typeof e.data!=='object')return;if(e.data.type==='arcade-info-ready'){clearTimeout(timer);fallback.hidden=true;f.hidden=false}else if(e.data.type==='arcade-info-close')finish(e.data.skip===true)}
 window.addEventListener('message',receive);close.onclick=()=>finish(skip.checked);d.addEventListener('cancel',e=>{e.preventDefault();finish(false)});document.body.append(d);d.showModal();timer=setTimeout(()=>{f.hidden=true;fallback.hidden=false;close.focus()},4500);return promise;
}
function ensure(){if(pageAcknowledged||read(ONLINE))return Promise.resolve(true);return open('online')}
window.ArcadeInfo={open:()=>open('manual'),ensure};
function init(){if(mode==='home'){document.getElementById('arcadeInfoButton')?.addEventListener('click',()=>open('manual'));if(!read(HOME))open('home')}else if(mode==='online')ensure()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
