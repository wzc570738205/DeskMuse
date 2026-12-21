const DEFAULT={pose:'stand',outfit:'cream',size:270,opacity:100,alwaysOnTop:true,followMouse:true,activity:true,inputSync:false,showKeyHints:false,poseMotion:true,clickThrough:false,custom:[]};
const safeData=/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const cleanText=(s,n=100)=>String(s??'').trim().slice(0,n);
function sanitize(x={}){
 const o={...DEFAULT}, num=(k,min,max)=>Number.isFinite(+x[k])?Math.max(min,Math.min(max,Math.round(+x[k]))):o[k];
 for(const k of ['alwaysOnTop','followMouse','activity','inputSync','showKeyHints','poseMotion','clickThrough'])if(typeof x[k]==='boolean')o[k]=x[k];
 o.size=num('size',140,520);o.opacity=num('opacity',30,100);
 o.custom=Array.isArray(x.custom)?x.custom.slice(0,24).filter(v=>v&&typeof v.id==='string'&&typeof v.image==='string'&&v.image.length<7_000_000&&safeData.test(v.image)).map(v=>({id:cleanText(v.id),name:cleanText(v.name,36),kind:v.kind==='outfit'?'outfit':'pose',image:v.image,pose:cleanText(v.pose,36),outfit:cleanText(v.outfit,36)})):[];
 o.pose=cleanText(x.pose,100)||o.pose;o.outfit=cleanText(x.outfit,100)||o.outfit;
 if(!['stand','sit','w-sit','cross','laptop','side','kneel','squat','read'].includes(o.pose)&&!o.custom.some(v=>v.id===o.pose&&v.kind==='pose'))o.pose='stand';
 if(!['cream','lavender'].includes(o.outfit)&&!o.custom.some(v=>v.id===o.outfit&&v.kind==='outfit'))o.outfit='cream';
 return o;
}
function gazeIndex(dx,dy){return Math.round((Math.atan2(dx,-dy)*180/Math.PI+360)%360/22.5)%16}
function dataImage(s){if(typeof s!=='string'||s.length>7_000_000||!safeData.test(s))throw Error('仅支持 PNG/JPG/WebP/GIF 图片，最大约 5 MB');let [h,b]=s.split(',');return {type:h.slice(5,h.indexOf(';')),bytes:Buffer.from(b,'base64')}}
module.exports={DEFAULT,sanitize,gazeIndex,dataImage};
