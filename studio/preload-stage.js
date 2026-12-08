// المسرح (خارج الشاشة) ← البرنامج: صوت المكسر (PCM)، المقاييس، الحالة
const { contextBridge, ipcRenderer } = require("electron");
const q = new URLSearchParams(location.search), cv = q.get("canvas") === "v" ? "v" : "h", role = q.get("role") || "program";
let cb = null; ipcRenderer.on("b6", (_e, t, d) => { if (cb) cb(t, d); });
contextBridge.exposeInMainWorld("b6stage", { send: (t, d) => ipcRenderer.send("stage:msg", cv, role, t, d), on: (f) => { cb = f; } });
