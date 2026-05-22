// Coramdeo Vault RAG 플러그인 메인 진입점
import { App, Plugin, PluginSettingTab, Setting, Notice, Modal } from "obsidian";

interface RAGPluginSettings {
  serverUrl: string;
  resultCount: number;
}

const DEFAULT_SETTINGS: RAGPluginSettings = {
  serverUrl: "http://localhost:8000",
  resultCount: 5,
};

export default class CoramdeoRAGPlugin extends Plugin {
  settings: RAGPluginSettings;

  async onload() {
    await this.loadSettings();

    // 리본 아이콘 추가
    this.addRibbonIcon("search", "Coramdeo RAG 검색", () => {
      new SearchModal(this.app, this.settings).open();
    });

    // 커맨드 팔레트 명령 추가
    this.addCommand({
      id: "open-rag-search",
      name: "Vault RAG 검색 열기",
      callback: () => {
        new SearchModal(this.app, this.settings).open();
      },
    });

    // 설정 탭 추가
    this.addSettingTab(new RAGSettingTab(this.app, this));

    console.log("Coramdeo Vault RAG 플러그인 로드 완료");
  }

  onunload() {
    console.log("Coramdeo Vault RAG 플러그인 종료");
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

// 검색 모달
class SearchModal extends Modal {
  settings: RAGPluginSettings;
  query: string = "";
  results: any[] = [];

  constructor(app: App, settings: RAGPluginSettings) {
    super(app);
    this.settings = settings;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("rag-modal");

    contentEl.createEl("h2", { text: "🔍 Coramdeo Vault 검색" });

    // 검색 입력창
    const inputEl = contentEl.createEl("input", {
      type: "text",
      placeholder: "검색어를 입력하세요...",
    });
    inputEl.style.width = "100%";
    inputEl.style.padding = "8px";
    inputEl.style.marginBottom = "8px";
    inputEl.style.fontSize = "16px";

    // 검색 버튼
    const btnEl = contentEl.createEl("button", { text: "검색" });
    btnEl.style.marginBottom = "16px";
    btnEl.style.padding = "8px 16px";

    // 결과 영역
    const resultEl = contentEl.createEl("div");

    const doSearch = async () => {
      this.query = inputEl.value.trim();
      if (!this.query) {
        new Notice("검색어를 입력해 주세요.");
        return;
      }

      resultEl.empty();
      resultEl.createEl("p", { text: "검색 중..." });

      try {
        const response = await fetch(`${this.settings.serverUrl}/search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: this.query,
            n_results: this.settings.resultCount,
          }),
        });

        if (!response.ok) {
          throw new Error(`서버 오류: ${response.status}`);
        }

        const data = await response.json();
        this.renderResults(resultEl, data);
      } catch (e) {
        resultEl.empty();
        resultEl.createEl("p", {
          text: `❌ 서버 연결 실패. Python 서버가 실행 중인지 확인하세요. (${this.settings.serverUrl})`,
        });
      }
    };

    btnEl.addEventListener("click", doSearch);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch();
    });

    inputEl.focus();
  }

  renderResults(container: HTMLElement, data: any) {
    container.empty();

    if (!data.results || data.results.length === 0) {
      container.createEl("p", { text: "검색 결과가 없습니다." });
      return;
    }

    // AI 요약이 있으면 표시
    if (data.summary) {
      const summaryBox = container.createEl("div");
      summaryBox.style.background = "var(--background-secondary)";
      summaryBox.style.padding = "12px";
      summaryBox.style.borderRadius = "8px";
      summaryBox.style.marginBottom = "12px";
      summaryBox.createEl("strong", { text: "🤖 AI 요약" });
      summaryBox.createEl("p", { text: data.summary });
    }

    container.createEl("strong", { text: `📄 관련 노트 ${data.results.length}개` });

    data.results.forEach((result: any, index: number) => {
      const card = container.createEl("div");
      card.style.border = "1px solid var(--background-modifier-border)";
      card.style.borderRadius = "6px";
      card.style.padding = "10px";
      card.style.marginTop = "8px";

      card.createEl("strong", { text: `${index + 1}. ${result.file || "알 수 없는 파일"}` });
      card.createEl("p", { text: result.content || "" });

      if (result.score !== undefined) {
        card.createEl("small", { text: `유사도: ${(result.score * 100).toFixed(1)}%` });
      }
    });
  }

  onClose() {
    this.contentEl.empty();
  }
}

// 설정 탭
class RAGSettingTab extends PluginSettingTab {
  plugin: CoramdeoRAGPlugin;

  constructor(app: App, plugin: CoramdeoRAGPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Coramdeo Vault RAG 설정" });

    new Setting(containerEl)
      .setName("서버 주소")
      .setDesc("Python FastAPI 서버 주소 (기본값: http://localhost:8000)")
      .addText((text) =>
        text
          .setValue(this.plugin.settings.serverUrl)
          .onChange(async (value) => {
            this.plugin.settings.serverUrl = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("검색 결과 수")
      .setDesc("한 번에 표시할 검색 결과 개수 (기본값: 5)")
      .addSlider((slider) =>
        slider
          .setLimits(1, 20, 1)
          .setValue(this.plugin.settings.resultCount)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.resultCount = value;
            await this.plugin.saveSettings();
          })
      );
  }
}
