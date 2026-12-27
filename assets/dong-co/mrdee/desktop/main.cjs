const {app,BrowserWindow,dialog,ipcMain,Menu}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../../..'),test=process.argv.includes('--studio-test');
const qa=path.join(root,'luu-tam/v14');
if(test){fs.mkdirSync(qa,{recursive:true});app.setPath('userData',path.join(qa,'electron-session'))}
app.setName('MrDee Studio');
app.setAppUserModelId('MrDee.Studio.14');
let child,win,base,exiting=false,asking=false,allow=false;
function report(message){
 if(test)fs.appendFileSync(path.join(qa,'desktop.log'),message+'\n');
 else console.log(message);
}
function failed(error){
 if(exiting)return;
 exiting=true;report(String(error));
 if(!test)dialog.showErrorBox('MrDee Studio',String(error).slice(0,700));
 app.exit(1);
}
function idFromFile(file){
 if(!file||path.basename(file)!=='project.mrdee'||!fs.existsSync(file))return null;
 const dir=path.dirname(fs.realpathSync(file));
 if(path.dirname(dir)!==fs.realpathSync(path.join(root,'VIDEO')))return null;
 return 'VIDEO/'+path.basename(dir);
}
async function start(url){
 base=new URL(url);
 if(base.hostname!=='127.0.0.1'||base.protocol!=='http:')throw Error('Sai địa chỉ Studio');
 const id=idFromFile(process.argv.find(v=>v.endsWith('.mrdee')));
 const addr=()=>base.origin+(id?'/?id='+encodeURIComponent(id):'/');
 Menu.setApplicationMenu(null);
 win=new BrowserWindow({show:false,paintWhenInitiallyHidden:true,title:'MrDee Studio',width:1440,height:928,minWidth:1000,minHeight:700,
   backgroundColor:'#111117',icon:path.join(__dirname,'studio.ico'),
   webPreferences:{backgroundThrottling:!test,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,preload:path.join(__dirname,'preload.cjs')}});
 const c=win.webContents;
 c.setWindowOpenHandler(()=>({action:'deny'}));
 c.on('will-navigate',(event,url)=>{if(new URL(url).origin!==base.origin)event.preventDefault()});
 c.session.setPermissionRequestHandler((_wc,_permission,done)=>done(false));
 c.on('will-prevent-unload',ev=>{
   if(dialog.showMessageBoxSync(win,{type:'warning',buttons:['Ở lại','Bỏ thay đổi'],defaultId:0,cancelId:0,message:'Bản chỉnh chưa được lưu. Rời dự án?'} )===1)ev.preventDefault();
   else allow=false;
 });
 ipcMain.handle('document:pick',async event=>{
   if(event.sender!==c||event.senderFrame!==c.mainFrame||new URL(event.senderFrame.url).origin!==base.origin)return null;
   const r=await dialog.showOpenDialog(win,{title:'Mở một dự án MrDee',defaultPath:path.join(root,'VIDEO'),
      properties:['openFile'],filters:[{name:'Dự án MrDee',extensions:['mrdee']}]});
   if(r.canceled)return null;
   return idFromFile(r.filePaths[0])||'invalid';
 });
 win.on('close',e=>{
   if(test||exiting||allow)return;
   e.preventDefault();if(asking)return;asking=true;child.send('status');
 });
 win.on('closed',()=>{exiting=true;app.quit()});
 await win.loadURL(addr());
 if(test){
   const shots=await c.executeJavaScript(`(async()=>{
     for(let i=0;i<80&&!document.querySelector('article');i++)await new Promise(r=>setTimeout(r,100));
     await Promise.all([...document.images].map(img=>img.decode()));
     return [...document.images].map(i=>[i.src,i.width,i.height]);
   })()`);
   report(JSON.stringify(shots));
   if(shots.length<4)throw Error('Thiếu bìa');
   await new Promise(r=>setTimeout(r,1200));
   c.invalidate();
   await c.executeJavaScript('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
   await c.capturePage();
   await new Promise(r=>setTimeout(r,500));
   const img=await c.capturePage();
   fs.writeFileSync(path.join(qa,'desktop.png'),img.toPNG());
   if(c.getTitle()!=='MrDee Studio · Dự án'||img.isEmpty())throw Error('Không có ảnh màn hình V14');
   report('PASS · '+c.getTitle()+' · '+process.versions.electron);
   win.close();
 }else{win.maximize();win.show()}
}
function run(){
 const node=path.join(process.env.ProgramFiles||'C:/Program Files','nodejs','node.exe');
 child=spawn(fs.existsSync(node)?node:'node.exe',['dong-co/mrdee/server.mjs'],{
   cwd:root,windowsHide:true,env:{...process.env,MRDEE_PORT:'0'},stdio:['ignore','pipe','pipe','ipc']});
 report('PID '+process.pid+' · Node '+child.pid);
 let last='';
 child.stdout.on('data',b=>report(b.toString().trim()));
 child.stderr.on('data',b=>{last=(last+b).slice(-2500);report(b.toString())});
 child.on('error',failed);
 child.on('exit',()=>{if(!exiting)failed(last||'Máy chủ cục bộ đã dừng.')});
 child.on('message',m=>{
   if(m.url)start(m.url).catch(failed);
   if(asking&&'running' in m){
     asking=false;
     if(m.running)return dialog.showMessageBox(win,{message:'Studio đang xuất hình. Đợi xuất xong trước khi đóng.'});
     allow=true;win.close();
   }
 });
}
if(!app.requestSingleInstanceLock()){app.quit()}
else{
 app.on('second-instance',()=>{if(win){win.restore();win.show();win.focus()}});
 app.on('before-quit',()=>{if(!win||win.isDestroyed())exiting=true});
 app.on('will-quit',()=>{exiting=true;if(child?.connected)child.send('stop')});
 app.whenReady().then(run).catch(failed);
}
