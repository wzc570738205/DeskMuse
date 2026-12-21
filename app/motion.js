'use strict';
(function(){
 const directions=(dx,dy)=>Math.round(((Math.atan2(dx,-dy)*180/Math.PI+360)%360)/22.5)%16;
 const gaze8=dir=>Math.round((dir%16)/2)%8;
 const builtinBlink=new Set(['cream-sit','cream-w-sit','cream-cross','cream-laptop','cream-side','cream-kneel','cream-squat','cream-read','lavender-stand','lavender-sit','lavender-w-sit','lavender-cross']);
 const loaded=i=>i&&((i.complete&&i.naturalWidth>0)||(!('complete'in i)&&i.width>0&&i.height>0));
 function fit(ctx,img,w=384,h=416,breath=0){
  if(!loaded(img))return;const sw=img.naturalWidth||img.width,sh=img.naturalHeight||img.height;const k=Math.min((w-12)/sw,(h-14)/sh);const iw=sw*k,ih=sh*k*(1+breath);ctx.drawImage(img,(w-iw)/2,h-7-ih,iw,ih)
 }
 function isBlink(t){const phase=t%4800;return phase>4300&&phase<4460}
 function drawIdle(ctx,src,get,t,motion=true){
  let i=get(src);const name=src.startsWith('assets/')?src.slice(7,-4):'';
  if(motion&&builtinBlink.has(name)){const base=get('assets/'+name+'-motion-base.png');const b=get('assets/'+name+'-blink.png');if(loaded(base))i=base;if(isBlink(t)&&loaded(b))i=b}
  // Small breath on every imported or built-in still pose, floor remains anchored.
  fit(ctx,i,384,416,motion?0.005*Math.sin(t/650):0)
 }
 // Work sprites are decoded before activity starts; each body/gaze combination
 // is composed once, rather than clearing and rebuilding 12 strips every vsync.
 const workCache=new WeakMap();
 const views=new WeakMap();
 const invalidateWork=ctx=>{if(views.has(ctx))views.get(ctx).paintKey=null};
 const makeSurface=()=>{const c=document.createElement('canvas');c.width=400;c.height=540;return c};
 function preloadWork(get){
  for(let n=0;n<6;n++)get('assets/sync-'+n+'.png');
  for(let n=0;n<8;n++)get('assets/sync-gaze-'+n+'.png');
 }
 function workFrame(body,head){
  if(!loaded(head))return body;
  let byHead=workCache.get(body);if(!byHead){byHead=new WeakMap();workCache.set(body,byHead)}
  if(byHead.has(head))return byHead.get(head);
  const c=makeSurface(),g=c.getContext('2d');
  g.drawImage(body,0,0);g.clearRect(0,0,400,224);g.drawImage(head,0,0,400,224,0,0,400,224);
  for(let y=224;y<246;y+=2){g.globalAlpha=1-(y-224)/22;g.drawImage(head,0,y,400,2,0,y,400,2)}g.globalAlpha=1;
  byHead.set(head,c);return c;
 }
 const wrap=(x,n)=>((x%n)+n)%n;
 const angleDelta=(from,to,n=8)=>wrap(to-from+n/2,n)-n/2;
 function glideGaze(from,to,dt){const d=angleDelta(from,to);return wrap(from+Math.sign(d)*Math.min(Math.abs(d),Math.max(0,dt)*0.028),8)}
 const smoothstep=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 function drawWork(ctx,sync,get,gaze,t,follow=true,labelHints=true){
  let state=views.get(ctx);if(!state){state={gaze:null,last:t};views.set(ctx,state);preloadWork(get)}
  const dt=Math.min(80,Math.max(0,t-state.last));state.last=t;
  const target=follow&&gaze?.near?gaze8(gaze.direction):null;
  if(target===null)state.gaze=null;
  else state.gaze=state.gaze===null?target:glideGaze(state.gaze,target,dt);
  const frame=Math.max(0,sync.frame(t));
  const body=get('assets/sync-'+frame+'.png');
  if(!loaded(body))return;
  const label=labelHints?sync.keyLabel(t):'';
  const key=[frame,state.gaze===null?'none':state.gaze.toFixed(3),label?Math.floor(t/15):''].join(':');
  // While idle and looking in one direction, preserve the canvas pixels.
  // During head interpolation or a key-hint fade, update on vsync.
  const headReady=state.gaze===null||loaded(get('assets/sync-gaze-'+Math.floor(state.gaze)+'.png'));
  if(!label&&headReady&&state.paintKey===key)return;
  state.paintKey=headReady?key:null;ctx.clearRect(0,0,384,416);
  if(state.gaze===null){fit(ctx,body,384,416)}
  else{
   const n=Math.floor(state.gaze),fraction=state.gaze-n;
   const a=workFrame(body,get('assets/sync-gaze-'+n+'.png'));
   const b=fraction>0.001?workFrame(body,get('assets/sync-gaze-'+wrap(n+1,8)+'.png')):a;
   const alpha=smoothstep(fraction);
   // Blend neighboring head directions with the SAME responsive body frame.
   // This avoids restarting a head transition on every key or mouse pulse.
   if(a!==b&&alpha>0.001){ctx.save();ctx.globalAlpha=1-alpha;fit(ctx,a,384,416);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;fit(ctx,b,384,416);ctx.restore()}else fit(ctx,a,384,416)
  }
  if(label){ctx.save();ctx.font='bold 15px system-ui';const tw=ctx.measureText(label).width, bw=Math.max(28,tw+17);const x=168-bw/2,y=168-Math.min(11,(550-(sync.labelUntil-t))/550*11);ctx.globalAlpha=Math.min(1,Math.max(0,(sync.labelUntil-t)/160));ctx.fillStyle='#2b2035e8';ctx.strokeStyle='#ead8f4';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x,y,bw,24,8);ctx.fill();ctx.stroke();ctx.fillStyle='#fff5ff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,168,y+12);ctx.restore()}
 }
 const api={directions,gaze8,isBlink,fit,drawIdle,drawWork,builtinBlink,angleDelta,glideGaze,smoothstep,preloadWork,invalidateWork};
 if(typeof module!=='undefined')module.exports=api;else window.Motion=api;
})();
