(async()=>{
  const list=document.getElementById('games');
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const entries=Object.entries(window.ARCADE_PLAN||{});
  const safeColor=(value,fallback)=>typeof value==='string'&&CSS.supports('color',value)?value:fallback;
  function readContent(base){return new Promise(resolve=>{
    window.ARCADE_CONTENT=undefined;
    const script=document.createElement('script');script.src=base+'content.js';
    script.onload=()=>{const data=window.ARCADE_CONTENT;delete window.ARCADE_CONTENT;script.remove();resolve(data&&typeof data==='object'?data:null);};
    script.onerror=()=>{script.remove();resolve(null);};document.head.append(script);
  });}
  function render(name,base,info){
    const m=info||{},card=el(info?'a':'div',info?'game':'game pending');
    if(info){const url=new URL(base+'index.html',location.href);url.searchParams.set('back','1');card.href=url.href;}
    card.style.setProperty('--accent',safeColor(m.color,'#d6fa7d'));card.style.setProperty('--iconbg',safeColor(m.iconBackground,'#292d36'));
    const icon=el('div','gameicon'),img=el('img');img.alt='';img.src=base+'favicon.svg';img.onerror=()=>icon.replaceChildren(el('span','fallback',name.slice(0,1)));icon.append(img);
    const details=el('div','details'),meta=el('div','meta'),p=m.players||{};
    meta.append(el('span','',Number.isInteger(p.min)&&Number.isInteger(p.max)?(p.min===p.max?`${p.min}인`:`${p.min}–${p.max}인`):'인원 미정'));
    if(m.ai===true)meta.append(el('span','','AI 지원'));
    if(m.voice===true)meta.append(el('span','','음성 채팅'));
    details.append(el('h2','',name),el('p','',m.description||'게임 정보를 불러올 수 없습니다.'),meta);
    const play=el('span','play',info?'플레이':'정보 없음');
    card.append(icon,details,play);list.append(card);
    if(info&&m.voice===true){
      const status=el('span','mic-status','마이크 필수');meta.append(status);
      const url=card.href;let navigating=false;
      // Keep the card focusable so a locked control can still ask for permission.
      function update(){const locked=!ArcadeMic.granted;card.classList.toggle('mic-locked',locked);card.setAttribute('aria-disabled',String(locked));play.textContent=locked?'마이크 허용 필요':'플레이';}
      ArcadeMic.watch(update);
      card.addEventListener('click',async e=>{e.preventDefault();if(navigating)return;navigating=true;card.setAttribute('aria-busy','true');try{if(await ArcadeMic.request())location.assign(url);}finally{navigating=false;card.removeAttribute('aria-busy');}});
      // Remove the actual href so open-in-new-tab/context-menu cannot bypass the gate.
      card.removeAttribute('href');card.setAttribute('role','button');card.tabIndex=0;
      card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}});
    }
  }
  for(const [name,slug] of entries){if(typeof slug!=='string'||!/^[a-zA-Z0-9_-]+$/.test(slug)){render(name,'./',null);continue;}const base=`./games/${slug}/`;render(name,base,await readContent(base));}
  if(!entries.length)list.append(el('p','empty','등록된 게임이 없습니다.'));
})();
