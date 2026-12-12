/** جسر آمن بين واجهة البرنامج والعملية الرئيسية — بدون أي وصول مباشر لـ Node */
import { contextBridge, ipcRenderer } from 'electron';

const arg = process.argv.find((a) => a.startsWith('--batoot='));
const cfg = arg ? (JSON.parse(arg.slice('--batoot='.length)) as { hubUrl: string; token: string; sourceToken: string; version: string }) : null;

const ALLOWED = new Set([
  'metrics', 'pairing.create', 'connectors.get', 'connectors.set', 'sourceToken', 'mods.detect', 'mods.list', 'mods.installBridge',
  'mods.uninstallBridge', 'mods.connectBridge', 'mods.verify', 'mods.repair', 'updates.check', 'settings.get', 'settings.set', 'openExternal',
]);

contextBridge.exposeInMainWorld('batootDesktop', {
  hubUrl: cfg?.hubUrl ?? '',
  token: cfg?.token ?? '',
  sourceToken: cfg?.sourceToken ?? '',
  version: cfg?.version ?? '',
  invoke: (cmd: string, args?: unknown) => {
    if (!ALLOWED.has(cmd)) return Promise.reject(new Error('not allowed'));
    return ipcRenderer.invoke('batoot', cmd, args);
  },
});
