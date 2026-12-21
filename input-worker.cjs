// Compatibility listener on Windows/X11. Never read input text or store input history.
// Optional physical key hints are single transient labels only, never logged/sent.
const port=process.parentPort,showLabels=process.argv.includes('--show-key-hints');
let hook,started=false,lastKey=0,lastMove=0,lastClick=0,labels=new Map();
function pulse(kind,label){const now=Date.now();if(kind==='key'){if(now-lastKey<35)return;lastKey=now}else if(kind==='move'){if(now-lastMove<45)return;lastMove=now}else{if(now-lastClick<35)return;lastClick=now}
const payload={type:'pulse',kind};if(showLabels&&kind==='key'&&typeof label==='string'&&label.length<=12)payload.label=label;port.postMessage(payload)}
function stop(){try{if(started)hook.stop()}catch{}process.exit(0)}
port.on('message',({data})=>{if(data==='stop')stop()});
try{
 const mod=require('uiohook-napi');hook=mod.uIOhook;
 if(showLabels)for(const [name,code] of Object.entries(mod.UiohookKey)){
  if(typeof code==='number'&&/^(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|Space|Enter|Tab|Escape|Backspace|Delete|Arrow(?:Up|Down|Left|Right)|Shift(?:Right)?|Ctrl(?:Right)?|Alt(?:Right)?|Meta(?:Right)?|CapsLock|Minus|Equal|Comma|Period|Slash|Semicolon|Quote|Bracket(?:Left|Right))$/.test(name))labels.set(code,name.replace('Right',' R').replace('Escape','Esc'));
 }
 hook.on('keydown',e=>pulse('key',showLabels?labels.get(e.keycode):undefined));
 hook.on('mousemove',()=>pulse('move'));
 hook.on('mousedown',()=>pulse('click'));
 hook.on('wheel',()=>pulse('move'));
 hook.start();started=true;port.postMessage({type:'ready'});
}catch(e){port.postMessage({type:'error',state:'unavailable'});setTimeout(()=>process.exit(1),50)}
process.on('SIGTERM',stop);
