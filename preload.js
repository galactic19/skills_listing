const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("skillsApi", {
  list: (projectRoot) => ipcRenderer.invoke("skills:list", { projectRoot }),
  pickProjectRoot: () => ipcRenderer.invoke("system:pickProjectRoot"),
  copyToClipboard: (text) => ipcRenderer.invoke("clipboard:write", text)
});
