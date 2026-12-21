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
 let compositor,compCtx;
 function drawWork(ctx,sync,get,gaze,t,follow=true,labelHints=true){
  const frame=Math.max(0,sync.frame(t));const body=get('assets/sync-'+frame+'.png');
  if(!loaded(body))return;
  if(!compositor){compositor=document.createElement('canvas');compositor.width=400;compositor.height=540;compCtx=compositor.getContext('2d')}
  const head=follow&&gaze?.near?get('assets/sync-gaze-'+gaze8(gaze.direction)+'.png'):null;
  compCtx.clearRect(0,0,400,540);
  // The work pose has independently generated desktop body and gaze frames. Replace
  // the head/upper hair region of the body with the registered directional sprite.
  // Keep keyboard, mouse, furniture and hands from the active body frame.
  if(loaded(head)){
   compCtx.drawImage(body,0,0);
   compCtx.clearRect(0,0,400,224);
   compCtx.drawImage(head,0,0,400,224,0,0,400,224);
   for(let y=224;y<246;y+=2){compCtx.globalAlpha=1-(y-224)/22;compCtx.drawImage(head,0,y,400,2,0,y,400,2)}
   compCtx.globalAlpha=1;
  }else compCtx.drawImage(body,0,0);
  fit(ctx,compositor,384,416);
  const label=labelHints?sync.keyLabel(t):'';
  if(label){ctx.save();ctx.font='bold 15px system-ui';const tw=ctx.measureText(label).width, bw=Math.max(28,tw+17);const x=168-bw/2,y=168-Math.min(11,(550-(sync.labelUntil-t))/550*11);ctx.globalAlpha=Math.min(1,Math.max(0,(sync.labelUntil-t)/160));ctx.fillStyle='#2b2035e8';ctx.strokeStyle='#ead8f4';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x,y,bw,24,8);ctx.fill();ctx.stroke();ctx.fillStyle='#fff5ff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,168,y+12);ctx.restore()}
 }
 const api={directions,gaze8,isBlink,fit,drawIdle,drawWork,builtinBlink};
 if(typeof module!=='undefined')module.exports=api;else window.Motion=api;
})();
