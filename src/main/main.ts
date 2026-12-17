import { app, BrowserWindow, ipcMain, session, type IpcMainInvokeEvent } from "electron";
import { BrowserController } from "./browser-window";
import { getWallpaper, chooseWallpaper, resetWallpaper } from "./wallpaper";
import { join } from "node:path";

let controller: BrowserController | null = null;
app.enableSandbox();
if (process.platform === "win32") app.setAppUserModelId("com.quasecerto.browser");

function createWindow(): void {
  controller = new BrowserController(() => { controller = null; });
}

function trusted(event: IpcMainInvokeEvent): BrowserController {
  if (!controller || controller.window.isDestroyed()
      || event.sender !== controller.window.webContents
      || !event.senderFrame
      || event.senderFrame.routingId !== controller.window.webContents.mainFrame.routingId
      || event.senderFrame.processId !== controller.window.webContents.mainFrame.processId) {
    throw new Error("IPC sender not authorized");
  }
  return controller;
}

app.whenReady().then(() => {
  if (process.platform === "darwin") app.dock?.setIcon(join(app.getAppPath(), "assets", "icon.png"));
  const web = session.fromPartition("persist:qc-web");
  // Experimental browser: deny capabilities until permission/download UIs exist.
  web.setPermissionRequestHandler((_content, _permission, callback) => callback(false));
  web.setPermissionCheckHandler(() => false);
  web.on("will-download", (event) => event.preventDefault());
  ipcMain.handle("qc:get-state", (event) => trusted(event).snapshot());
  ipcMain.handle("qc:get-wallpaper", (event) => { trusted(event); return getWallpaper(); });
  ipcMain.handle("qc:choose-wallpaper", (event) => chooseWallpaper(trusted(event).window));
  ipcMain.handle("qc:reset-wallpaper", (event) => { trusted(event); return resetWallpaper(); });
  ipcMain.handle("qc:action", (event, action: unknown) => trusted(event).handle(action));
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
}).catch(console.error);

app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
