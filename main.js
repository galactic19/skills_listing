const { app, BrowserWindow, ipcMain, dialog, clipboard } = require("electron");
const fs = require("fs/promises");
const path = require("path");

function uniqueExistingDirs(paths) {
  const seen = new Set();
  return paths
    .filter(Boolean)
    .map((p) => path.resolve(p))
    .filter((p) => {
      if (seen.has(p)) return false;
      seen.add(p);
      return true;
    });
}

async function existsDir(dirPath) {
  try {
    const st = await fs.stat(dirPath);
    return st.isDirectory();
  } catch {
    return false;
  }
}

function firstContentLine(fileText) {
  const lines = fileText.split(/\r?\n/);
  let inFrontMatter = false;
  let frontMatterOpened = false;

  for (const raw of lines.slice(0, 120)) {
    const line = raw.trim();

    if (line === "---" && !frontMatterOpened) {
      frontMatterOpened = true;
      inFrontMatter = true;
      continue;
    }
    if (line === "---" && inFrontMatter) {
      inFrontMatter = false;
      continue;
    }
    if (inFrontMatter) continue;
    if (!line) continue;
    if (line === "---") continue;
    if (line.startsWith("#")) continue;
    if (line.startsWith("```")) continue;
    return line;
  }

  return "(no description)";
}

async function walkSkillMd(rootDir) {
  const result = [];
  const stack = [rootDir];
  const skipNames = new Set(["node_modules", ".git", ".next", "dist", "out", "build"]);

  while (stack.length > 0) {
    const current = stack.pop();
    let entries = [];
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (entry.name === "." || entry.name === "..") continue;
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        if (skipNames.has(entry.name)) continue;
        stack.push(full);
        continue;
      }

      if (!entry.isFile() || entry.name !== "SKILL.md") continue;
      const skillDir = path.dirname(full);
      const skillName = path.basename(skillDir);

      let description = "(no description)";
      try {
        const text = await fs.readFile(full, "utf8");
        description = firstContentLine(text);
      } catch {
        description = "(read failed)";
      }

      result.push({
        name: skillName,
        description,
        path: skillDir
      });
    }
  }

  return result;
}

async function listSkills(projectRootRaw) {
  const userHome = process.env.USERPROFILE || process.env.HOME || "";
  const codexHome = process.env.CODEX_HOME || "";
  const projectRoot = projectRootRaw ? path.resolve(projectRootRaw) : process.cwd();

  const globalCandidates = uniqueExistingDirs([
    codexHome ? path.join(codexHome, "skills") : null,
    userHome ? path.join(userHome, ".codex", "skills") : null,
    userHome ? path.join(userHome, ".agents", "skills") : null
  ]);
  const projectCandidates = uniqueExistingDirs([
    path.join(projectRoot, ".codex", "skills"),
    path.join(projectRoot, ".agents", "skills"),
    path.join(projectRoot, "skills")
  ]);

  const globalRoots = [];
  for (const p of globalCandidates) {
    if (await existsDir(p)) globalRoots.push(p);
  }
  const projectRoots = [];
  for (const p of projectCandidates) {
    if (await existsDir(p)) projectRoots.push(p);
  }

  const globalSkills = [];
  for (const r of globalRoots) {
    const items = await walkSkillMd(r);
    globalSkills.push(...items);
  }

  const projectSkills = [];
  for (const r of projectRoots) {
    const items = await walkSkillMd(r);
    projectSkills.push(...items);
  }

  const sortByName = (a, b) => {
    if (a.name === b.name) return a.path.localeCompare(b.path);
    return a.name.localeCompare(b.name);
  };

  globalSkills.sort(sortByName);
  projectSkills.sort(sortByName);

  return {
    projectRoot,
    scannedAt: new Date().toISOString(),
    globalRoots,
    projectRoots,
    globalSkills,
    projectSkills
  };
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 760,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile(path.join(__dirname, "src", "index.html"));
}

ipcMain.handle("skills:list", async (_evt, payload) => {
  const projectRoot = payload?.projectRoot || process.cwd();
  return listSkills(projectRoot);
});

ipcMain.handle("system:pickProjectRoot", async () => {
  const out = await dialog.showOpenDialog({
    properties: ["openDirectory", "createDirectory", "dontAddToRecent"]
  });
  if (out.canceled || out.filePaths.length === 0) return null;
  return out.filePaths[0];
});

ipcMain.handle("clipboard:write", async (_evt, text) => {
  clipboard.writeText(text || "");
  return { ok: true };
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
