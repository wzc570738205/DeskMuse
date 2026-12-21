const {app,BrowserWindow,ipcMain,Tray,Menu,nativeImage,screen,powerMonitor,globalShortcut,dialog,utilityProcess,shell}=require('electron');
const fs=require('node:fs/promises'),fsSync=require('node:fs'),path=require('node:path'),os=require('node:os');
const smoke=process.argv.includes('--smoke-test');let smokePulses=new Set();if(smoke)app.setPath('userData',fsSync.mkdtempSync(path.join(os.tmpdir(),'deskmuse-smoke-')));
const {DEFAULT,sanitize,gazeIndex,dataImage}=require('./core.cjs');
let config=DEFAULT,settings,pet,tray,closing=false,timer,saveQueue=Promise.resolve(),generationPending=false,inputWorker=null,inputStatus='off',inputLabels=false,lastInputAt=0,lastActivitySignature='';
const stateFile=()=>path.join(app.getPath('userData'),'settings.json');
const base=path.join(__dirname,'app');
const options={preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true};
const allowed=new Set();
function authorize(ev){if(!allowed.has(ev.sender))throw Error('Untrusted renderer')}
function guard(w){const c=w.webContents;allowed.add(c);c.on('destroyed',()=>allowed.delete(c));c.setWindowOpenHandler(()=>({action:'deny'}));c.on('will-navigate',e=>e.preventDefault());}
function showSettings(){
 if(settings&&!settings.isDestroyed()){lastActivitySignature='';settings.show();settings.focus();return;}
 settings=new BrowserWindow({width:1060,height:760,minWidth:850,minHeight:620,show:false,backgroundColor:'#15131e',title:'DeskMuse · 桌面灵伴',webPreferences:options});
 guard(settings);settings.loadFile(path.join(base,'index.html'));settings.once('ready-to-show',()=>{lastActivitySignature='';settings.show()});settings.on('closed',()=>{settings=null;if(!tray&&(!pet||!pet.isVisible())&&!closing)app.quit()});
}
function petWindow(){
 if(pet&&!pet.isDestroyed()){lastActivitySignature='';pet.showInactive();return;}
 const {workArea}=screen.getPrimaryDisplay();let size=config.size;
 pet=new BrowserWindow({width:size,height:Math.round(size*1.12),x:workArea.x+workArea.width-size-25,y:workArea.y+workArea.height-Math.round(size*1.12)-30,show:false,frame:false,transparent:true,backgroundColor:'#00000000',alwaysOnTop:config.alwaysOnTop,hasShadow:false,skipTaskbar:true,resizable:false,focusable:true,webPreferences:{...options,backgroundThrottling:false}});
 guard(pet);pet.loadFile(path.join(base,'pet.html'));pet.once('ready-to-show',()=>{lastActivitySignature='';applyWindow();pet.showInactive()});pet.on('closed',()=>pet=null);
}
function applyWindow(){
 if(!pet||pet.isDestroyed())return; const b=pet.getBounds();let size=config.size;
 const {workArea}=screen.getDisplayMatching(b);pet.setBounds({x:Math.min(workArea.x+workArea.width-size,Math.max(workArea.x,b.x)),y:Math.min(workArea.y+workArea.height-Math.round(size*1.12),Math.max(workArea.y,b.y+b.height-Math.round(size*1.12))),width:size,height:Math.round(size*1.12)});
 pet.setAlwaysOnTop(config.alwaysOnTop,'floating');pet.setOpacity(config.opacity/100);
 pet.setIgnoreMouseEvents(config.clickThrough,{forward:true});
}
function inputNotify(state){inputStatus=state;for(const w of [settings,pet])if(w&&!w.isDestroyed())w.webContents.send('input-status',state)}
function stopInput(){const w=inputWorker;if(!w)return;inputWorker=null;try{if(typeof w.postMessage==='function'){w.postMessage('stop');setTimeout(()=>{try{w.kill()}catch{}},600).unref()}else w.kill()}catch{}}
function dispatchInput(w,msg){
 if(inputWorker!==w)return;
 if(msg?.type==='ready'){inputNotify('ready');return}
 if(msg?.type==='error'){inputNotify(msg.state==='permission-required'?'permission-required':'unavailable');return}
 if(msg?.type!=='pulse'||!['key','move','click'].includes(msg.kind)||!config.inputSync)return;
 if(smoke)smokePulses.add(msg.kind);lastInputAt=Date.now();
 const payload={kind:msg.kind};
 // At most ONE physical key name; never retain labels or pass through raw events.
 if(config.showKeyHints&&msg.kind==='key'&&typeof msg.label==='string'&&msg.label.length<=12&&/^[A-Za-z0-9 \-=\[\];',./`←→↑↓]+$/.test(msg.label))payload.label=msg.label;
 for(const target of [settings,pet])if(target&&!target.isDestroyed())target.webContents.send('input-pulse',payload)
}
function updateInput(requestPermission=false){
 if(!config.inputSync){stopInput();inputNotify('off');return}
 // Recreate when user changes privacy mode, so label-free mode never reads keys.
 if(inputWorker&&inputLabels===config.showKeyHints&&!requestPermission)return;
 stopInput();inputLabels=config.showKeyHints;inputNotify('starting');
 const args=config.showKeyHints?['--show-key-hints']:[];
 try{
  const macNative=process.platform==='darwin'&&(app.isPackaged?path.join(process.resourcesPath,'bin','deskmuse-input'):path.join(__dirname,'native','bin','deskmuse-input'));
  let w;
  if(macNative&&fsSync.existsSync(macNative)){
   // Listen-only native macOS helper, handles explicit Input Monitoring permission.
   const {spawn}=require('node:child_process'),readline=require('node:readline');
   w=spawn(macNative,[...args,...(requestPermission?['--request-permission']:[])],{stdio:['ignore','pipe','ignore'],shell:false});
   inputWorker=w;const lines=readline.createInterface({input:w.stdout,crlfDelay:Infinity});
   lines.on('line',line=>{if(line.length>512)return;try{dispatchInput(w,JSON.parse(line))}catch{}});
   w.on('error',()=>{if(inputWorker===w){inputWorker=null;inputNotify('unavailable')}});
  }else{
   w=utilityProcess.fork(path.join(__dirname,'input-worker.cjs'),args,{serviceName:'DeskMuse input animation',stdio:'ignore'});
   inputWorker=w;w.on('message',msg=>dispatchInput(w,msg))
  }
  w.on('exit',()=>{if(inputWorker===w){inputWorker=null;if(inputStatus!=='permission-required')inputNotify(config.inputSync?'unavailable':'off')}});
  // Permission request may be showing a system dialog, so allow user time.
  setTimeout(()=>{if(inputWorker===w&&inputStatus==='starting'){stopInput();inputNotify('permission-required')}},requestPermission&&process.platform==='darwin'?45000:9000).unref();
 }catch{inputWorker=null;inputNotify('unavailable')}
}
function broadcast(){for(const w of [settings,pet])if(w&&!w.isDestroyed())w.webContents.send('config',config)}
function save(){let payload=JSON.stringify(config);saveQueue=saveQueue.catch(()=>{}).then(async()=>{const f=stateFile(),tmp=f+'.tmp';await fs.writeFile(tmp,payload,{mode:0o600});await fs.rename(tmp,f)});return saveQueue}
function popup(){Menu.buildFromTemplate([{label:'打开控制台',click:showSettings},{label:'显示 / 恢复桌宠',click:()=>{config.clickThrough=false;petWindow();applyWindow();broadcast();save()}},{label:'隐藏桌宠',click:()=>pet?.hide()},{label:'退出',click:()=>app.quit()}]).popup()}
function setupTray(){try{let icon=nativeImage.createFromPath(path.join(base,'assets','avatar.png')).resize({height:22});tray=new Tray(icon);tray.setToolTip('DeskMuse · 桌面灵伴');tray.setContextMenu(Menu.buildFromTemplate([{label:'控制台',click:showSettings},{label:'显示 / 恢复桌宠',click:()=>{config.clickThrough=false;petWindow();applyWindow();broadcast();save()}},{label:'隐藏桌宠',click:()=>pet?.hide()},{label:'退出',click:()=>app.quit()}]));tray.on('click',showSettings)}catch(e){console.warn('Tray unavailable',e.message)}}
function setupIPC(){
 ipcMain.handle('input-status',ev=>{authorize(ev);return inputStatus});
 ipcMain.handle('get-config',ev=>{authorize(ev);return config});
 ipcMain.handle('set-config',async(ev,patch)=>{authorize(ev);if(!patch||typeof patch!=='object')throw Error('Invalid settings');const prior=config;const next=sanitize({...config,...patch});if(JSON.stringify(next).length>32_000_000)throw Error('素材库空间不足，请移除不用的素材。');config=next;applyWindow();broadcast();updateInput(!prior.inputSync&&next.inputSync);await save();return config});
 ipcMain.handle('desktop-action',(ev,action)=>{authorize(ev);if(action==='show')petWindow();else if(action==='hide')pet?.hide();else if(action==='settings')showSettings();else if(action==='retry-input'){if(config.inputSync)updateInput(true)}else if(action==='input-permissions'&&process.platform==='darwin'){shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent')}else if(action==='menu')popup();else if(action==='quit')app.quit()});
 ipcMain.handle('generate',async(ev,{key,poseImage,referenceImage,clothingImage,description,model}={})=>{
  authorize(ev);if(generationPending)throw Error('已有生成任务，请稍等');if(typeof key!=='string'||!key.trim()||key.length>300)throw Error('请填写有效 OpenAI API Key');
  if(typeof description!=='string'||description.length>1200)throw Error('描述过长');if(!['gpt-image-2.6-flare','gpt-image-2.6-sunburst'].includes(model))throw Error('请选择受支持的模型');
  const pose=dataImage(poseImage);let character=referenceImage?dataImage(referenceImage):{bytes:await fs.readFile(path.join(base,'assets','character.png')),type:'image/png'};
  const form=new FormData();form.set('model',model);form.set('background','transparent');form.set('output_format','png');form.set('quality','medium');form.set('size','1024x1536');form.set('store','false');
  form.set('prompt','Create one full-body transparent desktop companion sprite based on first reference, the same adult charming 3D stylized woman, wavy brown hair, same face, body proportions, art and lighting. Second reference is a schematic of the desired joints; reproduce pose faithfully but do not render the schematic. Preserve modest opaque clothing and full physical coverage; if an optional third clothing reference is supplied use its clothes only; retain identity. Do not add text, logo, background or cropping. Draw one centered entire body, with ample margin. User design: '+description);
  form.append('image[]',new Blob([character.bytes],{type:character.type}),'character.'+(character.type.split('/')[1]));form.append('image[]',new Blob([pose.bytes],{type:pose.type}),'pose.png');
  if(clothingImage){const c=dataImage(clothingImage);form.append('image[]',new Blob([c.bytes],{type:c.type}),'clothing.'+c.type.split('/')[1])}
  generationPending=true;try{const response=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+key.trim()},body:form,signal:AbortSignal.timeout(240000),redirect:'error'});const result=await response.json();if(!response.ok)throw Error('OpenAI API '+response.status+': '+String(result.error?.message||'生成失败').slice(0,280));const b=result.data?.[0]?.b64_json;if(!b)throw Error('API 未返回图片');return 'data:image/png;base64,'+b}finally{generationPending=false}
 });
}
async function smokeTest(){
 const assert=require('node:assert/strict');
 const deadline=Date.now()+20000;
 try{
  while(Date.now()<deadline){
   if(settings&&!settings.isDestroyed()&&pet&&!pet.isDestroyed()&&!settings.webContents.isLoading()&&!pet.webContents.isLoading()){
    const ready=await settings.webContents.executeJavaScript("Boolean(window.desktop && document.querySelector('#poseCards .card.chosen'))").catch(()=>false);
    if(ready)break;
   }
   await new Promise(r=>setTimeout(r,250));
  }
  assert(settings&&!settings.isDestroyed()&&pet&&!pet.isDestroyed(),'windows did not initialize');
  assert.equal(await settings.webContents.executeJavaScript("document.querySelectorAll('#poseCards .card').length"),10);
  await settings.webContents.executeJavaScript("window.desktop.save({pose:'w-sit',outfit:'lavender',size:330})");
  assert.equal(pet.getBounds().width,330);
  assert.equal((await pet.webContents.executeJavaScript("window.desktop.load()")).pose,'w-sit');
  assert.equal((await pet.webContents.executeJavaScript("window.desktop.load()")).outfit,'lavender');
  await settings.webContents.executeJavaScript("window.desktop.save({clickThrough:true})");
  assert.equal((await settings.webContents.executeJavaScript("window.desktop.load()")).clickThrough,true);
  await settings.webContents.executeJavaScript("window.desktop.save({clickThrough:false})");
  console.log('PASS: native windows, preload IPC, selected pose/outfit propagation, native sizing and click-through setting');
  if(process.platform==='linux'&&process.env.DESKMUSE_INPUT_TEST==='1'){
   const {execFileSync}=require('node:child_process');await settings.webContents.executeJavaScript("window.desktop.save({inputSync:true})");
   for(let i=0;i<28&&inputStatus==='starting';i++)await new Promise(r=>setTimeout(r,250));
   assert.equal(inputStatus,'ready','opt-in native hook failed to initialize');
   await settings.webContents.executeJavaScript("window.desktop.save({showKeyHints:true})");
   for(let i=0;i<40&&inputStatus==='starting';i++)await new Promise(r=>setTimeout(r,250));
   assert.equal(inputStatus,'ready','label mode hook not ready');
   // Run the actual canvas code with decoded bundled sprites. Check stable
   // idle frames skip repaint and moving the head produces intermediate pixels.
   const animationCheck=await pet.webContents.executeJavaScript(`(async()=>{
    const images=new Map(),get=src=>{if(!images.has(src)){const i=new Image();i.src=src;images.set(src,i)}return images.get(src)};
    Motion.preloadWork(get);await Promise.all([...images.values()].map(i=>i.decode()));
    const c=document.createElement('canvas');c.width=384;c.height=416;const g=c.getContext('2d');
    let draws=0;const nativeDraw=g.drawImage.bind(g);g.drawImage=(...p)=>{draws++;return nativeDraw(...p)};
    const input=new InputAnimation();input.configure(true);
    const a={near:true,direction:4},b={near:true,direction:12};
    Motion.drawWork(g,input,get,a,1000);const initial=c.toDataURL(),first=draws;
    for(let t=1016;t<1200;t+=16)Motion.drawWork(g,input,get,a,t);
    const idleDraws=draws-first;
    Motion.drawWork(g,input,get,b,1200);Motion.drawWork(g,input,get,b,1216);const middle=c.toDataURL();
    for(let t=1232;t<1450;t+=16)Motion.drawWork(g,input,get,b,t);
    const final=c.toDataURL();input.pulse('key',1460);input.pulse('move',1465);
    Motion.drawWork(g,input,get,b,1480);const keyboard=c.toDataURL();
    return {idleDraws,intermediate:initial!==middle&&middle!==final,changed:initial!==final,keyboard:keyboard!==final};
   })()`);
   assert.deepEqual(animationCheck,{idleDraws:0,intermediate:true,changed:true,keyboard:true});
   console.log('PASS: actual sprite canvas skips stable redraws, interpolates gaze, and keeps typing responsive');
   settings.hide();pet.blur();
   execFileSync('xdotool',['mousemove','130','130','key','a','click','1']);
   for(let i=0;i<24&&smokePulses.size<3;i++)await new Promise(r=>setTimeout(r,250));
   assert.deepEqual([...smokePulses].sort(),['click','key','move'],'expected three anonymous activity pulses from synthetic input in isolated CI display');
   await settings.webContents.executeJavaScript("window.desktop.save({inputSync:false})");
   assert.equal(inputStatus,'off');console.log('PASS: isolated desktop sends anonymous keyboard, pointer and click pulse signals; toggle off stops input worker');
  }
  app.exit(0);
 }catch(e){console.error('Native smoke test failed:',e);app.exit(1)}
}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',showSettings);app.whenReady().then(async()=>{try{config=sanitize(JSON.parse(await fs.readFile(stateFile(),'utf8')))}catch{config=sanitize(DEFAULT)};setupIPC();petWindow();showSettings();setupTray();updateInput();globalShortcut.register('CommandOrControl+Shift+Alt+P',()=>{config.clickThrough=false;petWindow();applyWindow();broadcast();showSettings();save()});timer=setInterval(()=>{if(!pet||pet.isDestroyed()||!pet.isVisible())return;const p=screen.getCursorScreenPoint(),b=pet.getBounds(),dx=p.x-(b.x+b.width/2),dy=p.y-(b.y+b.height*.18);const a={active:powerMonitor.getSystemIdleTime()<2,direction:gazeIndex(dx,dy),near:Math.hypot(dx,dy)>25,dx,dy,receivedInput:Date.now()-lastInputAt<1200};const sig=[a.active,a.direction,a.near,a.receivedInput].join(':');if(sig===lastActivitySignature)return;lastActivitySignature=sig;pet.webContents.send('activity',a);if(settings&&!settings.isDestroyed()&&settings.isVisible())settings.webContents.send('activity',a)},33);if(smoke)smokeTest()});
 app.on('activate',showSettings);app.on('before-quit',()=>{closing=true;stopInput();clearInterval(timer);globalShortcut.unregisterAll()});app.on('window-all-closed',()=>{if(!tray)app.quit()});
}
