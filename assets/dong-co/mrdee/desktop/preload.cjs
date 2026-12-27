const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktop',{pick:()=>ipcRenderer.invoke('document:pick')});
