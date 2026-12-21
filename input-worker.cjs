// Opt-in local, event-only animation bridge. Never read event payloads, keycodes, text,
// modifier flags, button identifiers, coordinates, clipboard or active application.
// All activity is transient and reduced to three fixed labels.
const port=process.parentPort;
let hook, started=false, lastKey=0,lastMove=0,lastClick=0;
function pulse(kind){const now=Date.now();if(kind==='key'){if(now-lastKey<35)return;lastKey=now}else if(kind==='move'){if(now-lastMove<45)return;lastMove=now}else{if(now-lastClick<35)return;lastClick=now}port.postMessage({type:'pulse',kind})}
function stop(){try{if(started)hook.stop()}catch{}process.exit(0)}
port.on('message',({data})=>{if(data==='stop')stop()});
try{
 hook=require('uiohook-napi').uIOhook;
 hook.on('keydown',()=>pulse('key'));
 hook.on('mousemove',()=>pulse('move'));
 hook.on('mousedown',()=>pulse('click'));
 hook.on('wheel',()=>pulse('move'));
 hook.start();started=true;port.postMessage({type:'ready'});
}catch(e){port.postMessage({type:'error',message:'无法启动本地输入监控，请检查系统输入监控权限。'});setTimeout(()=>process.exit(1),50)}
process.on('SIGTERM',stop);
