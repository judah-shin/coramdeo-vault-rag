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
  resultCount: 5
};
var CoramdeoRAGPlugin = class extends import_obsidian.Plugin {
  onload() {
    return __async(this, null, function* () {
      yield this.loadSettings();
      this.addRibbonIcon("search", "Coramdeo RAG \uAC80\uC0C9", () => {
        new SearchModal(this.app, this.settings).open();
      });
      this.addCommand({
        id: "open-rag-search",
        name: "Vault RAG \uAC80\uC0C9 \uC5F4\uAE30",
        callback: () => {
          new SearchModal(this.app, this.settings).open();
        }
      });
      this.addSettingTab(new RAGSettingTab(this.app, this));
      console.log("Coramdeo Vault RAG \uD50C\uB7EC\uADF8\uC778 \uB85C\uB4DC \uC644\uB8CC");
    });
  }
  onunload() {
    console.log("Coramdeo Vault RAG \uD50C\uB7EC\uADF8\uC778 \uC885\uB8CC");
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
  constructor(app, settings) {
    super(app);
    this.query = "";
    this.results = [];
    this.settings = settings;
  }
  onOpen() {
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
    const btnEl = contentEl.createEl("button", { text: "\uAC80\uC0C9" });
    btnEl.style.marginBottom = "16px";
    btnEl.style.padding = "8px 16px";
    const resultEl = contentEl.createEl("div");
    const doSearch = () => __async(this, null, function* () {
      this.query = inputEl.value.trim();
      if (!this.query) {
        new import_obsidian.Notice("\uAC80\uC0C9\uC5B4\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694.");
        return;
      }
      resultEl.empty();
      resultEl.createEl("p", { text: "\uAC80\uC0C9 \uC911..." });
      try {
        const response = yield fetch(`${this.settings.serverUrl}/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: this.query,
            n_results: this.settings.resultCount
          })
        });
        if (!response.ok) {
          throw new Error(`\uC11C\uBC84 \uC624\uB958: ${response.status}`);
        }
        const data = yield response.json();
        this.renderResults(resultEl, data);
      } catch (e) {
        resultEl.empty();
        resultEl.createEl("p", {
          text: `\u274C \uC11C\uBC84 \uC5F0\uACB0 \uC2E4\uD328. Python \uC11C\uBC84\uAC00 \uC2E4\uD589 \uC911\uC778\uC9C0 \uD655\uC778\uD558\uC138\uC694. (${this.settings.serverUrl})`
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
    container.empty();
    if (!data.results || data.results.length === 0) {
      container.createEl("p", { text: "\uAC80\uC0C9 \uACB0\uACFC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4." });
      return;
    }
    if (data.summary) {
      const summaryBox = container.createEl("div");
      summaryBox.style.background = "var(--background-secondary)";
      summaryBox.style.padding = "12px";
      summaryBox.style.borderRadius = "8px";
      summaryBox.style.marginBottom = "12px";
      summaryBox.createEl("strong", { text: "\u{1F916} AI \uC694\uC57D" });
      summaryBox.createEl("p", { text: data.summary });
    }
    container.createEl("strong", { text: `\u{1F4C4} \uAD00\uB828 \uB178\uD2B8 ${data.results.length}\uAC1C` });
    data.results.forEach((result, index) => {
      const card = container.createEl("div");
      card.style.border = "1px solid var(--background-modifier-border)";
      card.style.borderRadius = "6px";
      card.style.padding = "10px";
      card.style.marginTop = "8px";
      card.createEl("strong", { text: `${index + 1}. ${result.file || "\uC54C \uC218 \uC5C6\uB294 \uD30C\uC77C"}` });
      card.createEl("p", { text: result.content || "" });
      if (result.score !== void 0) {
        card.createEl("small", { text: `\uC720\uC0AC\uB3C4: ${(result.score * 100).toFixed(1)}%` });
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
  }
};
