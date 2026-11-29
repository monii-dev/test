/* Microphone permission gate. No audio is kept or transmitted by this check. */
(()=>{
  let state='unknown', permission=null, busy=null;
  const listeners=new Set();
  const set=s=>{if(state!==s){state=s;for(const fn of listeners)fn(state);}};
  async function refresh(){
    if(!navigator.mediaDevices?.getUserMedia){set('unavailable');return state;}
    try{if(navigator.permissions?.query){const p=await navigator.permissions.query({name:'microphone'});if(permission!==p){permission=p;p.onchange=()=>set(p.state);}set(p.state);}}catch{}
    return state;
  }
  async function request({ask=true}={}){
    if(busy)return false;
    // Keep the permission request in the original click's activation when possible.
    if(state!=='granted'&&ask){const message='이 게임은 마이크 사용에 동의해야 플레이할 수 있습니다. 마이크 사용에 동의하시겠습니까?';const accepted=window.ArcadeConfirm?await window.ArcadeConfirm(message,'마이크 사용 동의'):confirm(message);if(!accepted)return false;}
    if(busy||state!=='granted'&&!ask)return false;
    busy=(async()=>{
      let stream;
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw new Error('HTTPS_REQUIRED');
        stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
        if(!stream.getAudioTracks().some(t=>t.readyState==='live'))throw new Error('NO_MIC');
        set('granted');return true;
      }catch(e){
        set(e.name==='NotAllowedError'?'denied':'unavailable');
        if(ask){const message=e.name==='NotAllowedError'?'마이크 사용이 허용되지 않았습니다. 브라우저 사이트 권한에서 마이크를 허용한 뒤 다시 눌러주세요.':'마이크를 사용할 수 없습니다. 마이크 연결과 HTTPS 또는 localhost 접속을 확인해 주세요.';if(window.ArcadeAlert)await window.ArcadeAlert(message);else alert(message);}
        return false;
      }finally{stream?.getTracks().forEach(t=>t.stop());}
    })();
    try{return await busy;}finally{busy=null;}
  }
  const ready=refresh();
  window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  window.ArcadeMic={ready,refresh,request,get granted(){return state==='granted'},watch(fn){listeners.add(fn);fn(state);return()=>listeners.delete(fn);}};
})();
