import { app, dialog, type BrowserWindow } from "electron";
import { readFile, stat, mkdir, writeFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { MAX_WALLPAPER_BYTES, wallpaperMime } from "../shared/wallpaper";

const path = () => join(app.getPath("userData"), "new-tab-wallpaper.bin");

function asDataUrl(bytes: Buffer): string {
  const mime = wallpaperMime(bytes);
  if (!mime || bytes.length > MAX_WALLPAPER_BYTES) throw new Error("Escolha uma imagem PNG, JPG ou WebP de até 12 MB.");
  return "data:" + mime + ";base64," + bytes.toString("base64");
}

async function readImage(file: string): Promise<Buffer> {
  const info = await stat(file);
  if (!info.isFile() || info.size > MAX_WALLPAPER_BYTES) throw new Error("A imagem precisa ter até 12 MB.");
  return readFile(file);
}

export async function getWallpaper(): Promise<string | null> {
  try { return asDataUrl(await readImage(path())); } catch { return null; }
}

export async function chooseWallpaper(window: BrowserWindow): Promise<string | null> {
  const result = await dialog.showOpenDialog(window, {
    title: "Escolha o wallpaper da nova guia",
    properties: ["openFile"],
    filters: [{ name: "Imagens PNG, JPG e WebP", extensions: ["png", "jpg", "jpeg", "webp"] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const bytes = await readImage(result.filePaths[0]);
  const dataUrl = asDataUrl(bytes);
  // Copy the image to app data; never expose the user's file path to the UI.
  await mkdir(app.getPath("userData"), { recursive: true });
  const temporary = path() + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temporary, bytes, { flag: "wx" });
    await rename(temporary, path());
  } finally { await rm(temporary, { force: true }); }
  return dataUrl;
}

export async function resetWallpaper(): Promise<void> {
  await rm(path(), { force: true });
}
