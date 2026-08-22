var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => CoramdeoRAGPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var DEFAULT_SETTINGS = {
  serverUrl: "http://localhost:8000",
  resultCount: 5,
  autoStartServer: true,
  pythonPath: "python",
  vaultRagPath: "T:\\Antigravity\\vault_rag"
};
var CoramdeoRAGPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.serverStarting = false;
    this.serverProcess = null;
  }
  onload() {
    return __async(this, null, function* () {
      yield this.loadSettings();
      if (this.settings.autoStartServer) {
        setTimeout(() => this.startServerIfNeeded(), 2e3);
      }
      this.addRibbonIcon("search", "Coramdeo RAG \uAC80\uC0C9", () => {
        new SearchModal(this.app, this).open();
      });
      this.addCommand({
        id: "open-rag-search",
        name: "Vault RAG \uAC80\uC0C9 \uC5F4\uAE30",
        callback: () => {
          new SearchModal(this.app, this).open();
        }
      });
      this.addCommand({
        id: "start-rag-server",
        name: "RAG \uC11C\uBC84 \uC218\uB3D9 \uC2DC\uC791",
        callback: () => this.startServerIfNeeded()
      });
      this.addSettingTab(new RAGSettingTab(this.app, this));
      console.log("Coramdeo Vault RAG \uD50C\uB7EC\uADF8\uC778 \uB85C\uB4DC \uC644\uB8CC");
    });
  }
  onunload() {
    console.log("Coramdeo Vault RAG \uD50C\uB7EC\uADF8\uC778 \uC885\uB8CC");
    if (this.serverProcess && this.serverProcess.pid) {
      console.log("Coramdeo RAG: \uC11C\uBC84 \uD504\uB85C\uC138\uC2A4 \uC885\uB8CC \uC911 (PID:", this.serverProcess.pid, ")");
      try {
        const { exec } = require("child_process");
        exec(`taskkill /F /PID ${this.serverProcess.pid}`, (err) => {
          if (err) {
            console.error("Coramdeo RAG: taskkill \uC2E4\uD328, \uC77C\uBC18 kill \uC2DC\uB3C4:", err);
            try {
              process.kill(this.serverProcess.pid);
            } catch (_) {
            }
          } else {
            console.log("Coramdeo RAG: \uC11C\uBC84 \uD504\uB85C\uC138\uC2A4 \uC885\uB8CC \uC644\uB8CC");
          }
        });
      } catch (e) {
        console.error("Coramdeo RAG: \uD504\uB85C\uC138\uC2A4 \uC885\uB8CC \uCC98\uB9AC \uC911 \uC608\uC678 \uBC1C\uC0DD:", e);
      }
    }
  }
  startServerIfNeeded() {
    return __async(this, null, function* () {
      if (this.serverStarting) return;
      try {
        const res = yield (0, import_obsidian.requestUrl)({ url: `${this.settings.serverUrl}/` });
        if (res.status === 200) {
          console.log("Coramdeo RAG: \uC11C\uBC84\uAC00 \uC774\uBBF8 \uC2E4\uD589 \uC911\uC785\uB2C8\uB2E4.");
          new import_obsidian.Notice("\u2705 Coramdeo RAG \uC11C\uBC84 \uC2E4\uD589 \uC911");
          return;
        }
      } catch (e) {
      }
      this.serverStarting = true;
      new import_obsidian.Notice("\u{1F680} Coramdeo RAG \uC11C\uBC84 \uC2DC\uC791 \uC911... (\uBAA8\uB378 \uB85C\uB529 30~60\uCD08 \uC18C\uC694)");
      try {
        const { spawn } = require("child_process");
        const proc = spawn(
          this.settings.pythonPath,
          ["-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"],
          {
            cwd: this.settings.vaultRagPath,
            detached: true,
            windowsHide: true,
            stdio: "ignore"
          }
        );
        this.serverProcess = proc;
        proc.unref();
        console.log("Coramdeo RAG: \uC11C\uBC84 \uD504\uB85C\uC138\uC2A4 \uC2DC\uC791\uB428 (PID:", proc.pid, ")");
        this.pollUntilReady();
      } catch (e) {
        new import_obsidian.Notice("\u274C RAG \uC11C\uBC84 \uC2DC\uC791 \uC2E4\uD328. \uC124\uC815\uC5D0\uC11C Python \uACBD\uB85C\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
        console.error("Coramdeo RAG: \uC11C\uBC84 \uC2DC\uC791 \uC624\uB958:", e);
        this.serverStarting = false;
      }
    });
  }
  pollUntilReady(maxAttempts = 30, intervalMs = 3e3) {
    return __async(this, null, function* () {
      for (let i = 0; i < maxAttempts; i++) {
        yield new Promise((r) => setTimeout(r, intervalMs));
        try {
          const res = yield (0, import_obsidian.requestUrl)({ url: `${this.settings.serverUrl}/` });
          if (res.status === 200) {
            new import_obsidian.Notice("\u2705 Coramdeo RAG \uC11C\uBC84 \uC900\uBE44 \uC644\uB8CC! \uAC80\uC0C9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
            this.serverStarting = false;
            return;
          }
        } catch (e) {
        }
      }
      new import_obsidian.Notice("\u26A0\uFE0F \uC11C\uBC84 \uC751\uB2F5\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. Python \uACBD\uB85C\uC640 \uC11C\uBC84 \uD3F4\uB354 \uC124\uC815\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
      this.serverStarting = false;
    });
  }
  loadSettings() {
    return __async(this, null, function* () {
      this.settings = Object.assign({}, DEFAULT_SETTINGS, yield this.loadData());
    });
  }
  saveSettings() {
    return __async(this, null, function* () {
      yield this.saveData(this.settings);
    });
  }
};
var SearchModal = class extends import_obsidian.Modal {
  constructor(app, plugin) {
    super(app);
    this.query = "";
    this.results = [];
    this.plugin = plugin;
  }
  get settings() {
    return this.plugin.settings;
  }
  onOpen() {
    this.modalEl.style.width = "min(820px, 92vw)";
    this.modalEl.style.maxWidth = "min(820px, 92vw)";
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("rag-modal");
    contentEl.createEl("h2", { text: "\u{1F50D} Coramdeo Vault \uAC80\uC0C9" });
    const inputEl = contentEl.createEl("input", {
      type: "text",
      placeholder: "\uAC80\uC0C9\uC5B4\uB97C \uC785\uB825\uD558\uC138\uC694..."
    });
    inputEl.style.width = "100%";
    inputEl.style.padding = "8px";
    inputEl.style.marginBottom = "8px";
    inputEl.style.fontSize = "16px";
    inputEl.style.boxSizing = "border-box";
    const btnEl = contentEl.createEl("button", { text: "\uAC80\uC0C9" });
    btnEl.style.marginBottom = "16px";
    btnEl.style.padding = "8px 16px";
    const resultEl = contentEl.createEl("div");
    resultEl.addClass("rag-results");
    this.actionEl = contentEl.createEl("div");
    this.actionEl.addClass("rag-action");
    const doSearch = () => __async(this, null, function* () {
      this.query = inputEl.value.trim();
      if (!this.query) {
        new import_obsidian.Notice("\uAC80\uC0C9\uC5B4\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694.");
        return;
      }
      resultEl.empty();
      this.actionEl.empty();
      resultEl.createEl("p", { text: "\uAC80\uC0C9 \uC911..." });
      try {
        const response = yield (0, import_obsidian.requestUrl)({
          url: `${this.settings.serverUrl}/search`,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: this.query,
            n_results: this.settings.resultCount
          }),
          throw: false
        });
        if (response.status !== 200) {
          throw new Error(`\uC11C\uBC84 \uC624\uB958: ${response.status}`);
        }
        const data = response.json;
        yield this.renderResults(resultEl, data);
      } catch (e) {
        resultEl.empty();
        this.actionEl.empty();
        resultEl.createEl("p", { text: "\u274C \uC11C\uBC84\uC5D0 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
        resultEl.createEl("p", {
          text: `\uC8FC\uC18C: ${this.settings.serverUrl}`
        }).style.color = "var(--text-muted)";
        const btnRow = resultEl.createEl("div");
        btnRow.style.display = "flex";
        btnRow.style.gap = "8px";
        btnRow.style.marginTop = "12px";
        const retryBtn = btnRow.createEl("button", { text: "\u{1F504} \uB2E4\uC2DC \uC2DC\uB3C4" });
        retryBtn.addEventListener("click", doSearch);
        const startBtn = btnRow.createEl("button", { text: "\u{1F680} \uC11C\uBC84 \uC2DC\uC791" });
        startBtn.addEventListener("click", () => {
          this.plugin.startServerIfNeeded();
        });
      }
    });
    btnEl.addEventListener("click", doSearch);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch();
    });
    inputEl.focus();
  }
  renderResults(container, data) {
    return __async(this, null, function* () {
      container.empty();
      this.actionEl.empty();
      if (!data.results || data.results.length === 0) {
        container.createEl("p", { text: "\uAC80\uC0C9 \uACB0\uACFC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4." });
        return;
      }
      const summaryBox = container.createEl("div");
      summaryBox.style.background = "var(--background-secondary)";
      summaryBox.style.padding = "12px 16px";
      summaryBox.style.borderRadius = "8px";
      summaryBox.style.marginBottom = "16px";
      summaryBox.createEl("strong", { text: "\u{1F916} AI \uCDE8\uD569 \uC694\uC57D" });
      const summaryText = summaryBox.createEl("div");
      summaryText.style.marginTop = "8px";
      summaryText.style.fontSize = "14px";
      summaryText.style.lineHeight = "1.7";
      if (data.summary) {
        yield import_obsidian.MarkdownRenderer.render(
          this.app,
          data.summary,
          summaryText,
          "/",
          this.plugin
        );
      } else {
        summaryText.createEl("p", { text: "\uC694\uC57D\uC744 \uC0DD\uC131\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. Ollama \uC11C\uBC84 \uC0C1\uD0DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694." });
        summaryText.style.color = "var(--text-muted)";
        summaryText.style.fontStyle = "italic";
      }
      container.createEl("strong", { text: `\u{1F4C4} \uAD00\uB828 \uB178\uD2B8 ${data.results.length}\uAC1C (\uC720\uC0AC\uB3C4 50% \uC774\uC0C1)` });
      data.results.forEach((result, index) => {
        const card = container.createEl("div");
        card.style.border = "1px solid var(--background-modifier-border)";
        card.style.borderRadius = "6px";
        card.style.padding = "10px";
        card.style.marginTop = "8px";
        const header = card.createEl("div");
        header.style.display = "flex";
        header.style.justifyContent = "space-between";
        header.style.marginBottom = "4px";
        header.createEl("strong", { text: `${index + 1}. ${result.file || "\uC54C \uC218 \uC5C6\uB294 \uD30C\uC77C"}` });
        if (result.score !== void 0) {
          const badge = header.createEl("span", { text: `${(result.score * 100).toFixed(1)}%` });
          badge.style.color = "var(--text-accent)";
          badge.style.fontSize = "12px";
        }
        card.createEl("p", { text: result.content || "" });
      });
      const saveBtn = this.actionEl.createEl("button", { text: "\u{1F4DD} \uD30C\uC77C\uB85C \uC800\uC7A5" });
      saveBtn.addClass("rag-save-btn");
      saveBtn.addEventListener("click", () => this.saveResultsToVault(data));
    });
  }
  saveResultsToVault(data) {
    return __async(this, null, function* () {
      var _a;
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const safeQuery = this.query.replace(/[\\/:*?"<>|]/g, "_");
      const fileName = `${today} ${safeQuery}.md`;
      const folderPath = "600 READING/670 \uC635\uC2DC\uB514\uC5B8 \uCDE8\uD569 \uC790\uB8CC";
      const filePath = `${folderPath}/${fileName}`;
      const seenTitles = /* @__PURE__ */ new Set();
      const sourceLinks = [];
      data.results.forEach((item) => {
        var _a2;
        const title = item.file || "\uC54C \uC218 \uC5C6\uB294 \uD30C\uC77C";
        if (!seenTitles.has(title)) {
          seenTitles.add(title);
          const name = title.includes("/") || title.includes("\\") ? ((_a2 = title.split(/[/\\]/).pop()) == null ? void 0 : _a2.replace(/\.md$/, "")) || title : title.replace(/\.md$/, "");
          sourceLinks.push(`[[${name}]]`);
        }
      });
      const rawAiTags = Array.isArray(data.tags) ? data.tags : [];
      const aiTags = rawAiTags.flatMap((t) => typeof t === "string" ? t.split(/\n/) : []).map((t) => t.replace(/^[\s\-•🏷#\d.]+/, "").trim()).filter((t) => t.length > 0).slice(0, 10);
      const allTagsList = ["\uCDE8\uD569\uC790\uB8CC", "AI\uC0DD\uC131", ...aiTags];
      const tagsYaml = allTagsList.map((t) => `  - ${t}`).join("\n");
      let resultsTableRows = "";
      data.results.forEach((item, index) => {
        var _a2;
        const title = item.file || "\uC54C \uC218 \uC5C6\uB294 \uD30C\uC77C";
        const name = title.includes("/") || title.includes("\\") ? ((_a2 = title.split(/[/\\]/).pop()) == null ? void 0 : _a2.replace(/\.md$/, "")) || title : title.replace(/\.md$/, "");
        const relevance = item.score !== void 0 ? `${(item.score * 100).toFixed(1)}%` : "0.0%";
        resultsTableRows += `| ${index + 1} | [[${name}]] | ${relevance} |
`;
      });
      let excerptsText = "";
      const seenForExcerpt = /* @__PURE__ */ new Set();
      let excerptCount = 0;
      for (const item of data.results) {
        const title = item.file || "\uC54C \uC218 \uC5C6\uB294 \uD30C\uC77C";
        if (seenForExcerpt.has(title)) continue;
        seenForExcerpt.add(title);
        const name = title.includes("/") || title.includes("\\") ? ((_a = title.split(/[/\\]/).pop()) == null ? void 0 : _a.replace(/\.md$/, "")) || title : title.replace(/\.md$/, "");
        const excerpt = (item.content || "").slice(0, 300).trim().replace(/\n/g, " ");
        excerptsText += `### [[${name}]]

> ${excerpt}\u2026

`;
        excerptCount++;
        if (excerptCount >= 8) break;
      }
      const now = /* @__PURE__ */ new Date();
      const formattedDateTime = `${now.getFullYear()}\uB144 ${String(now.getMonth() + 1).padStart(2, "0")}\uC6D4 ${String(now.getDate()).padStart(2, "0")}\uC77C ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const formattedFooterTime = `${now.getFullYear()}\uB144 ${String(now.getMonth() + 1).padStart(2, "0")}\uC6D4 ${String(now.getDate()).padStart(2, "0")}\uC77C ${String(now.getHours()).padStart(2, "0")}\uC2DC ${String(now.getMinutes()).padStart(2, "0")}\uBD84`;
      const summaryModel = "gravity-fast:latest";
      const content = `---
title: "${this.query} \u2014 \uCDE8\uD569 \uC790\uB8CC"
date: ${today}
type: \uCDE8\uD569\uC790\uB8CC
\uAC80\uC0C9\uC5B4: "${this.query}"
\uAD00\uB828\uD30C\uC77C\uC218: ${seenTitles.size}
tags:
${tagsYaml}
---

# ${this.query} \u2014 \uCDE8\uD569 \uC790\uB8CC

---

## \u{1F4CA} \uAC80\uC0C9 \uC815\uBCF4

| \uD56D\uBAA9 | \uB0B4\uC6A9 |
|------|------|
| \uAC80\uC0C9\uC5B4 | ${this.query} |
| \uAC80\uC0C9 \uC77C\uC2DC | ${formattedDateTime} |
| \uAD00\uB828 \uD30C\uC77C \uC218 | ${seenTitles.size}\uAC1C |
| \uBD84\uC11D \uCCAD\uD06C \uC218 | ${data.results.length}\uAC1C |
| \uC694\uC57D \uBAA8\uB378 | Ollama (${summaryModel}) |

---

## \u{1F916} AI \uCDE8\uD569 \uC694\uC57D

${data.summary || "\uC694\uC57D \uB0B4\uC6A9\uC774 \uC5C6\uC2B5\uB2C8\uB2E4."}

---

## \u{1F4DA} \uAD00\uB828 \uC790\uB8CC \uBAA9\uB85D

| \uC21C\uC704 | \uB178\uD2B8 | \uAD00\uB828\uB3C4 |
|------|------|--------|
${resultsTableRows}
---

## \u{1F4DD} \uC6D0\uBB38 \uBC1C\uCDCC

${excerptsText}---

## \u{1F517} \uCD9C\uCC98 \uB9C1\uD06C

${sourceLinks.join(" \xB7 ")}

---
*${formattedFooterTime} \uC790\uB3D9 \uC0DD\uC131 (Ollama ${summaryModel})*
`;
      try {
        if (!this.app.vault.getAbstractFileByPath(folderPath)) {
          try {
            yield this.app.vault.createFolder(folderPath);
          } catch (_) {
          }
        }
        const existing = this.app.vault.getAbstractFileByPath(filePath);
        let savedFile;
        if (existing instanceof import_obsidian.TFile) {
          yield this.app.vault.modify(existing, content);
          savedFile = existing;
        } else {
          savedFile = yield this.app.vault.create(filePath, content);
        }
        new import_obsidian.Notice(`\u2705 \uC800\uC7A5 \uC644\uB8CC: ${fileName}`);
        const leaf = this.app.workspace.getLeaf(false);
        if (leaf) yield leaf.openFile(savedFile);
        this.close();
      } catch (e) {
        console.error("RAG \uC800\uC7A5 \uC624\uB958:", e);
        new import_obsidian.Notice(`\u274C \uC800\uC7A5 \uC2E4\uD328: ${e}`);
      }
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var RAGSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Coramdeo Vault RAG \uC124\uC815" });
    containerEl.createEl("h3", { text: "\uC11C\uBC84 \uC5F0\uACB0" });
    new import_obsidian.Setting(containerEl).setName("\uC11C\uBC84 \uC8FC\uC18C").setDesc("Python FastAPI \uC11C\uBC84 \uC8FC\uC18C (\uAE30\uBCF8\uAC12: http://localhost:8000)").addText(
      (text) => text.setValue(this.plugin.settings.serverUrl).onChange((value) => __async(this, null, function* () {
        this.plugin.settings.serverUrl = value;
        yield this.plugin.saveSettings();
      }))
    );
    new import_obsidian.Setting(containerEl).setName("\uAC80\uC0C9 \uACB0\uACFC \uC218").setDesc("\uD55C \uBC88\uC5D0 \uD45C\uC2DC\uD560 \uAC80\uC0C9 \uACB0\uACFC \uAC1C\uC218 (\uAE30\uBCF8\uAC12: 5)").addSlider(
      (slider) => slider.setLimits(1, 20, 1).setValue(this.plugin.settings.resultCount).setDynamicTooltip().onChange((value) => __async(this, null, function* () {
        this.plugin.settings.resultCount = value;
        yield this.plugin.saveSettings();
      }))
    );
    containerEl.createEl("h3", { text: "\uC790\uB3D9 \uC11C\uBC84 \uC2DC\uC791" });
    new import_obsidian.Setting(containerEl).setName("\uC635\uC2DC\uB514\uC5B8 \uC2DC\uC791 \uC2DC \uC11C\uBC84 \uC790\uB3D9 \uC2E4\uD589").setDesc("\uC635\uC2DC\uB514\uC5B8\uC774 \uCF1C\uC9C8 \uB54C RAG \uC11C\uBC84\uB97C \uC790\uB3D9\uC73C\uB85C \uC2DC\uC791\uD569\uB2C8\uB2E4.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.autoStartServer).onChange((value) => __async(this, null, function* () {
        this.plugin.settings.autoStartServer = value;
        yield this.plugin.saveSettings();
      }))
    );
    new import_obsidian.Setting(containerEl).setName("Python \uACBD\uB85C").setDesc("Python \uC2E4\uD589 \uD30C\uC77C \uACBD\uB85C (\uC608: python, python3, C:\\Python312\\python.exe)").addText(
      (text) => text.setPlaceholder("python").setValue(this.plugin.settings.pythonPath).onChange((value) => __async(this, null, function* () {
        this.plugin.settings.pythonPath = value;
        yield this.plugin.saveSettings();
      }))
    );
    new import_obsidian.Setting(containerEl).setName("\uC11C\uBC84 \uC2A4\uD06C\uB9BD\uD2B8 \uD3F4\uB354 \uACBD\uB85C").setDesc("vault_rag \uD3F4\uB354 \uACBD\uB85C \u2014 server.py\uAC00 \uC788\uB294 \uD3F4\uB354").addText(
      (text) => text.setPlaceholder("T:\\Antigravity\\vault_rag").setValue(this.plugin.settings.vaultRagPath).onChange((value) => __async(this, null, function* () {
        this.plugin.settings.vaultRagPath = value;
        yield this.plugin.saveSettings();
      }))
    );
    new import_obsidian.Setting(containerEl).setName("\uC218\uB3D9 \uC11C\uBC84 \uC2DC\uC791").setDesc("\uC9C0\uAE08 \uC989\uC2DC \uC11C\uBC84\uB97C \uC2DC\uC791\uD569\uB2C8\uB2E4.").addButton(
      (btn) => btn.setButtonText("\uC11C\uBC84 \uC2DC\uC791").onClick(() => this.plugin.startServerIfNeeded())
    );
  }
};
