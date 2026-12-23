// واجهة بطوط ستوديو ← قدرات البرنامج المحلية (نطاق محدود، فقط لصفحات المنصة نفسها)
const { contextBridge, ipcRenderer } = require("electron");
const inv = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
const subs = {};
for (const ch of ["preview", "stats", "live", "stage", "hotkey", "update", "encoders", "enccaps", "privacy", "chatwin", "avin", "deck", "display", "deeplink"]) ipcRenderer.on(ch, (_e, d) => (subs[ch] || []).forEach((f) => { try { f(d); } catch (e) {} }));
contextBridge.exposeInMainWorld("b6native", {
  isStudio: true,
  on: (ch, f) => { (subs[ch] = subs[ch] || []).push(f); },
  info: inv("studio:info"), config: inv("studio:config"), stage: inv("studio:stage"), studioMode: inv("studio:studioMode"), sources: inv("studio:sources"),
  pickFile: inv("studio:pickFile"), pickDir: inv("studio:pickDir"), keys: inv("studio:keys"), stream: inv("studio:stream"), record: inv("studio:record"), openRec: inv("studio:openRec"),
  hotkeys: inv("studio:hotkeys"), obs: inv("studio:obs"), update: inv("studio:update"), previewCfg: inv("studio:previewCfg"), protect: inv("studio:protect"), syncTest: inv("studio:synctest"), showFile: inv("studio:showfile"), privacy: inv("studio:privacy"), privacyInfo: inv("studio:privacyInfo"), chatWin: inv("studio:chatwin"), displays: inv("studio:displays"), avInput: inv("studio:avinput"), deck: inv("studio:deck"), deckState: inv("studio:deckState"), health: inv("studio:health"), allowFiles: inv("studio:allowFiles"),
});
