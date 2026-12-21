const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktop',{
 load:()=>ipcRenderer.invoke('get-config'),save:p=>ipcRenderer.invoke('set-config',p),
 onConfig:cb=>{ipcRenderer.on('config',(_e,v)=>cb(v))},
 onActivity:cb=>{ipcRenderer.on('activity',(_e,v)=>cb(v))},
 action:v=>ipcRenderer.invoke('desktop-action',v),
 generate:v=>ipcRenderer.invoke('generate',v)
});
