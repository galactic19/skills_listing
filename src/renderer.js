const projectRootInput = document.getElementById("projectRootInput");
const categoryInput = document.getElementById("categoryInput");
const promptInput = document.getElementById("promptInput");
const statusEl = document.getElementById("status");
const selectedInfoEl = document.getElementById("selectedInfo");
const selectedSkillsEl = document.getElementById("selectedSkills");
const globalCountEl = document.getElementById("globalCount");
const projectCountEl = document.getElementById("projectCount");
const globalRootsEl = document.getElementById("globalRoots");
const projectRootsEl = document.getElementById("projectRoots");
const globalTbody = document.getElementById("globalTbody");
const projectTbody = document.getElementById("projectTbody");
const btnRefresh = document.getElementById("btnRefresh");
const btnPickRoot = document.getElementById("btnPickRoot");
const btnSelectAll = document.getElementById("btnSelectAll");
const btnClearSelection = document.getElementById("btnClearSelection");
const btnCopyTask = document.getElementById("btnCopyTask");

let lastData = null;
const selectedMap = new Map();

function setStatus(msg) {
  statusEl.textContent = msg;
}

function esc(text) {
  const s = text ?? "";
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function quoteTaskString(value) {
  const s = value ?? "";
  return s
    .replaceAll("\\", "\\\\")
    .replaceAll('"', '\\"')
    .replaceAll("\n", "\\n")
    .replaceAll("\r", "\\r")
    .replaceAll("\t", "\\t");
}

function makeKey(skill) {
  return `${skill.scope}::${skill.path}::${skill.name}`;
}

function selectedSkillNames() {
  const out = [];
  const seen = new Set();
  for (const value of selectedMap.values()) {
    if (seen.has(value.name)) continue;
    seen.add(value.name);
    out.push(value.name);
  }
  return out;
}

function updateSelectedInfo() {
  const names = selectedSkillNames();
  selectedInfoEl.textContent = `Selected: ${names.length}`;
  selectedSkillsEl.textContent = names.length
    ? `load_skills: [${names.join(", ")}]`
    : "No skills selected.";

  document.querySelectorAll("button.select-toggle").forEach((btn) => {
    const key = btn.dataset.key;
    const active = selectedMap.has(key);
    btn.classList.toggle("active", active);
    btn.textContent = active ? "Selected" : "Select";
  });
}

function buildTaskText(skillNames) {
  const category = categoryInput.value.trim();
  const prompt = promptInput.value.trim();
  const skillsLine = skillNames.map((n) => `"${quoteTaskString(n)}"`).join(", ");

  return [
    "task(",
    `  category=\"${quoteTaskString(category)}\",`,
    `  load_skills=[${skillsLine}],`,
    `  prompt=\"${quoteTaskString(prompt)}\"`,
    ")"
  ].join("\n");
}

async function copyTask() {
  const names = selectedSkillNames();
  if (!names.length) {
    setStatus("Select at least one skill first.");
    return;
  }

  const text = buildTaskText(names);
  await window.skillsApi.copyToClipboard(text);
  setStatus(`Copied task template with ${names.length} skill(s).`);
}

function toggleSkill(skill) {
  const key = makeKey(skill);
  if (selectedMap.has(key)) {
    selectedMap.delete(key);
  } else {
    selectedMap.set(key, skill);
  }
  updateSelectedInfo();
}

function asRows(skills, tbody, scope) {
  tbody.innerHTML = "";
  if (!skills.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="4" class="empty">No skills found.</td>`;
    tbody.appendChild(tr);
    return;
  }

  skills.forEach((s) => {
    const item = { ...s, scope };
    const key = makeKey(item);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${esc(item.name)}</td>
      <td>${esc(item.description)}</td>
      <td class="path">${esc(item.path)}</td>
      <td><button class="select-toggle" data-key="${esc(key)}">Select</button></td>
    `;

    const btn = tr.querySelector("button.select-toggle");
    btn.addEventListener("click", () => {
      toggleSkill(item);
    });

    tbody.appendChild(tr);
  });
}

function rootsText(roots) {
  if (!roots || roots.length === 0) return "Roots: (none)";
  return `Roots: ${roots.join(" ; ")}`;
}

function allVisibleSkills() {
  if (!lastData) return [];
  const g = lastData.globalSkills.map((s) => ({ ...s, scope: "global" }));
  const p = lastData.projectSkills.map((s) => ({ ...s, scope: "project" }));
  return [...g, ...p];
}

async function load() {
  const root = projectRootInput.value.trim();
  setStatus("Loading...");
  try {
    const data = await window.skillsApi.list(root);
    lastData = data;
    selectedMap.clear();
    projectRootInput.value = data.projectRoot;

    globalCountEl.textContent = `${data.globalSkills.length} items`;
    projectCountEl.textContent = `${data.projectSkills.length} items`;
    globalRootsEl.textContent = rootsText(data.globalRoots);
    projectRootsEl.textContent = rootsText(data.projectRoots);
    asRows(data.globalSkills, globalTbody, "global");
    asRows(data.projectSkills, projectTbody, "project");
    updateSelectedInfo();

    setStatus(`Done: Global ${data.globalSkills.length}, Project ${data.projectSkills.length}`);
  } catch (err) {
    setStatus(`Error: ${err?.message || err}`);
  }
}

btnRefresh.addEventListener("click", load);

btnPickRoot.addEventListener("click", async () => {
  const picked = await window.skillsApi.pickProjectRoot();
  if (!picked) return;
  projectRootInput.value = picked;
  await load();
});

btnSelectAll.addEventListener("click", () => {
  selectedMap.clear();
  for (const s of allVisibleSkills()) {
    selectedMap.set(makeKey(s), s);
  }
  updateSelectedInfo();
});

btnClearSelection.addEventListener("click", () => {
  selectedMap.clear();
  updateSelectedInfo();
});

btnCopyTask.addEventListener("click", copyTask);

projectRootInput.value = ".";
load();
