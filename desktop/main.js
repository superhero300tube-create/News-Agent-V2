const { app, BrowserWindow, shell } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
let server, win;
function createWindow() {
  win = new BrowserWindow({width: 1500,height: 950,webPreferences:{contextIsolation:true,nodeIntegration:false}});
  win.loadURL("http://127.0.0.1:8000");
  win.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url);return {action:"deny"}});
}
app.whenReady().then(()=>{
  const root=path.resolve(__dirname,"..");
  server=spawn(process.platform==="win32"?"cmd":"python",process.platform==="win32"?["/c","python","-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000"]:["-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000"],{cwd:root,stdio:"ignore"});
  setTimeout(createWindow,1800);
});
app.on("window-all-closed",()=>{if(server)server.kill();if(process.platform!=="darwin")app.quit()});
