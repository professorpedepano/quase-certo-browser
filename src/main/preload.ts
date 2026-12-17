import { contextBridge, ipcRenderer } from "electron";
import type { BrowserAPI, BrowserState, BrowserAction } from "../shared/browser";

// Expose only a small, fixed interface. Remote pages never load this preload.
const api: BrowserAPI = {
  getState: () => ipcRenderer.invoke("qc:get-state"),
  getWallpaper: () => ipcRenderer.invoke("qc:get-wallpaper"),
  chooseWallpaper: () => ipcRenderer.invoke("qc:choose-wallpaper"),
  resetWallpaper: () => ipcRenderer.invoke("qc:reset-wallpaper"),
  act: (action: BrowserAction) => ipcRenderer.invoke("qc:action", action),
  onState: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, state: BrowserState) => callback(state);
    ipcRenderer.on("qc:state", listener);
    return () => ipcRenderer.removeListener("qc:state", listener);
  },
  onFocusAddress: (callback) => {
    const listener = () => callback();
    ipcRenderer.on("qc:focus-address", listener);
    return () => ipcRenderer.removeListener("qc:focus-address", listener);
  }
};
contextBridge.exposeInMainWorld("quaseCerto", api);
