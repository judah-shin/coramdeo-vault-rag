// Coramdeo Vault RAG 플러그인 메인 진입점
import { App, Plugin, PluginSettingTab, Setting, Notice, Modal, TFile, requestUrl, MarkdownRenderer } from "obsidian";

interface RAGPluginSettings {
  serverUrl: string;
  resultCount: number;
  autoStartServer: boolean;
  pythonPath: string;
  vaultRagPath: string;
}

const DEFAULT_SETTINGS: RAGPluginSettings = {
  serverUrl: "http://localhost:8000",
  resultCount: 5,
  autoStartServer: true,
  pythonPath: "python",
  vaultRagPath: "T:\\Antigravity\\vault_rag",
};

export default class CoramdeoRAGPlugin extends Plugin {
  settings: RAGPluginSettings;
  private serverStarting = false;
  private serverProcess: any = null;

  async onload() {
    await this.loadSettings();

    if (this.settings.autoStartServer) {
      // 약간 지연 후 시작 (Obsidian UI 로딩 완료 대기)
      setTimeout(() => this.startServerIfNeeded(), 2000);
    }

    // 리본 아이콘 추가
    this.addRibbonIcon("search", "Coramdeo RAG 검색", () => {
      new SearchModal(this.app, this).open();
    });

    // 커맨드 팔레트 명령 추가
    this.addCommand({
      id: "open-rag-search",
      name: "Vault RAG 검색 열기",
      callback: () => {
        new SearchModal(this.app, this).open();
      },
    });

    this.addCommand({
      id: "start-rag-server",
      name: "RAG 서버 수동 시작",
      callback: () => this.startServerIfNeeded(),
    });

    // 설정 탭 추가
    this.addSettingTab(new RAGSettingTab(this.app, this));

    console.log("Coramdeo Vault RAG 플러그인 로드 완료");
  }

  onunload() {
    console.log("Coramdeo Vault RAG 플러그인 종료");
    if (this.serverProcess && this.serverProcess.pid) {
      console.log("Coramdeo RAG: 서버 프로세스 종료 중 (PID:", this.serverProcess.pid, ")");
      try {
        const { exec } = require("child_process");
        // Windows 환경에서 프로세스 트리와 함께 확실히 종료
        exec(`taskkill /F /PID ${this.serverProcess.pid}`, (err: any) => {
          if (err) {
            console.error("Coramdeo RAG: taskkill 실패, 일반 kill 시도:", err);
            try {
              process.kill(this.serverProcess.pid);
            } catch (_) {}
          } else {
            console.log("Coramdeo RAG: 서버 프로세스 종료 완료");
          }
        });
      } catch (e) {
        console.error("Coramdeo RAG: 프로세스 종료 처리 중 예외 발생:", e);
      }
    }
  }

  async startServerIfNeeded() {
    if (this.serverStarting) return;

    // 이미 실행 중인지 확인
    try {
      const res = await requestUrl({ url: `${this.settings.serverUrl}/` });
      if (res.status === 200) {
        console.log("Coramdeo RAG: 서버가 이미 실행 중입니다.");
        new Notice("✅ Coramdeo RAG 서버 실행 중");
        return;
      }
    } catch {
      // 서버 미실행 → 시작 진행
    }

    this.serverStarting = true;
    new Notice("🚀 Coramdeo RAG 서버 시작 중... (모델 로딩 30~60초 소요)");

    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { spawn } = require("child_process");
      const proc = spawn(
        this.settings.pythonPath,
        ["-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"],
        {
          cwd: this.settings.vaultRagPath,
          detached: true,
          windowsHide: true,
          stdio: "ignore",
        }
      );
      this.serverProcess = proc;
      proc.unref();
      console.log("Coramdeo RAG: 서버 프로세스 시작됨 (PID:", proc.pid, ")");

      // 서버가 준비될 때까지 폴링 (최대 90초)
      this.pollUntilReady();
    } catch (e) {
      new Notice("❌ RAG 서버 시작 실패. 설정에서 Python 경로를 확인해 주세요.");
      console.error("Coramdeo RAG: 서버 시작 오류:", e);
      this.serverStarting = false;
    }
  }

  private async pollUntilReady(maxAttempts = 30, intervalMs = 3000) {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, intervalMs));
      try {
        const res = await requestUrl({ url: `${this.settings.serverUrl}/` });
        if (res.status === 200) {
          new Notice("✅ Coramdeo RAG 서버 준비 완료! 검색할 수 있습니다.");
          this.serverStarting = false;
          return;
        }
      } catch {
        // 아직 준비 중
      }
    }
    new Notice("⚠️ 서버 응답이 없습니다. Python 경로와 서버 폴더 설정을 확인해 주세요.");
    this.serverStarting = false;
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
  plugin: CoramdeoRAGPlugin;
  query: string = "";
  results: any[] = [];
  actionEl: HTMLElement;

  constructor(app: App, plugin: CoramdeoRAGPlugin) {
    super(app);
    this.plugin = plugin;
  }

  get settings() {
    return this.plugin.settings;
  }

  onOpen() {
    // 모달 너비 직접 설정
    this.modalEl.style.width = "min(820px, 92vw)";
    this.modalEl.style.maxWidth = "min(820px, 92vw)";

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
    inputEl.style.boxSizing = "border-box";

    // 검색 버튼
    const btnEl = contentEl.createEl("button", { text: "검색" });
    btnEl.style.marginBottom = "16px";
    btnEl.style.padding = "8px 16px";

    // 결과 영역 (스크롤 가능)
    const resultEl = contentEl.createEl("div");
    resultEl.addClass("rag-results");

    // 하단 액션 영역 (저장 버튼 고정 영역)
    this.actionEl = contentEl.createEl("div");
    this.actionEl.addClass("rag-action");

    const doSearch = async () => {
      this.query = inputEl.value.trim();
      if (!this.query) {
        new Notice("검색어를 입력해 주세요.");
        return;
      }

      resultEl.empty();
      this.actionEl.empty();
      resultEl.createEl("p", { text: "검색 중..." });

      try {
        const response = await requestUrl({
          url: `${this.settings.serverUrl}/search`,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: this.query,
            n_results: this.settings.resultCount,
          }),
          throw: false,
        });

        if (response.status !== 200) {
          throw new Error(`서버 오류: ${response.status}`);
        }

        const data = response.json;
        await this.renderResults(resultEl, data);
      } catch (e) {
        resultEl.empty();
        this.actionEl.empty();

        resultEl.createEl("p", { text: "❌ 서버에 연결할 수 없습니다." });
        resultEl.createEl("p", {
          text: `주소: ${this.settings.serverUrl}`,
        }).style.color = "var(--text-muted)";

        const btnRow = resultEl.createEl("div");
        btnRow.style.display = "flex";
        btnRow.style.gap = "8px";
        btnRow.style.marginTop = "12px";

        const retryBtn = btnRow.createEl("button", { text: "🔄 다시 시도" });
        retryBtn.addEventListener("click", doSearch);

        const startBtn = btnRow.createEl("button", { text: "🚀 서버 시작" });
        startBtn.addEventListener("click", () => {
          this.plugin.startServerIfNeeded();
        });
      }
    };

    btnEl.addEventListener("click", doSearch);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSearch();
    });

    inputEl.focus();
  }

  async renderResults(container: HTMLElement, data: any) {
    container.empty();
    this.actionEl.empty();

    if (!data.results || data.results.length === 0) {
      container.createEl("p", { text: "검색 결과가 없습니다." });
      return;
    }

    // AI 요약 — 마크다운 렌더링
    const summaryBox = container.createEl("div");
    summaryBox.style.background = "var(--background-secondary)";
    summaryBox.style.padding = "12px 16px";
    summaryBox.style.borderRadius = "8px";
    summaryBox.style.marginBottom = "16px";
    summaryBox.createEl("strong", { text: "🤖 AI 취합 요약" });
    const summaryText = summaryBox.createEl("div");
    summaryText.style.marginTop = "8px";
    summaryText.style.fontSize = "14px";
    summaryText.style.lineHeight = "1.7";
    if (data.summary) {
      await MarkdownRenderer.render(
        this.app,
        data.summary,
        summaryText,
        "/",
        this.plugin
      );
    } else {
      summaryText.createEl("p", { text: "요약을 생성하지 못했습니다. Ollama 서버 상태를 확인해 주세요." });
      summaryText.style.color = "var(--text-muted)";
      summaryText.style.fontStyle = "italic";
    }

    // 관련 노트 목록
    container.createEl("strong", { text: `📄 관련 노트 ${data.results.length}개 (유사도 50% 이상)` });

    data.results.forEach((result: any, index: number) => {
      const card = container.createEl("div");
      card.style.border = "1px solid var(--background-modifier-border)";
      card.style.borderRadius = "6px";
      card.style.padding = "10px";
      card.style.marginTop = "8px";

      const header = card.createEl("div");
      header.style.display = "flex";
      header.style.justifyContent = "space-between";
      header.style.marginBottom = "4px";
      header.createEl("strong", { text: `${index + 1}. ${result.file || "알 수 없는 파일"}` });
      if (result.score !== undefined) {
        const badge = header.createEl("span", { text: `${(result.score * 100).toFixed(1)}%` });
        badge.style.color = "var(--text-accent)";
        badge.style.fontSize = "12px";
      }
      card.createEl("p", { text: result.content || "" });
    });

    // 파일 저장 버튼 (하단 고정 영역에 렌더링)
    const saveBtn = this.actionEl.createEl("button", { text: "📝 파일로 저장" });
    saveBtn.addClass("rag-save-btn");
    saveBtn.addEventListener("click", () => this.saveResultsToVault(data));
  }

  async saveResultsToVault(data: any) {
    const today = new Date().toISOString().slice(0, 10);
    const safeQuery = this.query.replace(/[\\/:*?"<>|]/g, "_");
    const fileName = `${today} ${safeQuery}.md`;
    const folderPath = "600 READING/670 옵시디언 취합 자료";
    const filePath = `${folderPath}/${fileName}`;

    // 1. 관련 파일 수 계산 및 고유 링크 조립
    const seenTitles = new Set<string>();
    const sourceLinks: string[] = [];
    (data.results as any[]).forEach((item) => {
      const title = item.file || "알 수 없는 파일";
      if (!seenTitles.has(title)) {
        seenTitles.add(title);
        const name = title.includes("/") || title.includes("\\") 
          ? title.split(/[/\\]/).pop()?.replace(/\.md$/, "") || title
          : title.replace(/\.md$/, "");
        sourceLinks.push(`[[${name}]]`);
      }
    });

    // 2. AI 생성 태그 구성 (줄바꿈·불릿 등 YAML 파괴 문자 제거)
    const rawAiTags: string[] = Array.isArray(data.tags) ? data.tags : [];
    const aiTags = rawAiTags
      .flatMap((t: string) => (typeof t === "string" ? t.split(/\n/) : []))
      .map((t: string) => t.replace(/^[\s\-•🏷#\d.]+/, "").trim())
      .filter((t: string) => t.length > 0)
      .slice(0, 10);
    const allTagsList = ["취합자료", "AI생성", ...aiTags];
    const tagsYaml = allTagsList.map((t) => `  - ${t}`).join("\n");

    // 3. 관련 자료 목록 테이블 행 구성
    let resultsTableRows = "";
    (data.results as any[]).forEach((item, index) => {
      const title = item.file || "알 수 없는 파일";
      const name = title.includes("/") || title.includes("\\") 
        ? title.split(/[/\\]/).pop()?.replace(/\.md$/, "") || title
        : title.replace(/\.md$/, "");
      const relevance = item.score !== undefined ? `${(item.score * 100).toFixed(1)}%` : "0.0%";
      resultsTableRows += `| ${index + 1} | [[${name}]] | ${relevance} |\n`;
    });

    // 4. 원문 발췌 구성 (최대 8개로 제한)
    let excerptsText = "";
    const seenForExcerpt = new Set<string>();
    let excerptCount = 0;
    for (const item of (data.results as any[])) {
      const title = item.file || "알 수 없는 파일";
      if (seenForExcerpt.has(title)) continue;
      seenForExcerpt.add(title);
      
      const name = title.includes("/") || title.includes("\\") 
        ? title.split(/[/\\]/).pop()?.replace(/\.md$/, "") || title
        : title.replace(/\.md$/, "");
        
      const excerpt = (item.content || "").slice(0, 300).trim().replace(/\n/g, " ");
      excerptsText += `### [[${name}]]\n\n> ${excerpt}…\n\n`;
      
      excerptCount++;
      if (excerptCount >= 8) break;
    }

    // 5. 검색 일시 및 푸터 시간 포맷팅
    const now = new Date();
    const formattedDateTime = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, "0")}월 ${String(now.getDate()).padStart(2, "0")}일 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const formattedFooterTime = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, "0")}월 ${String(now.getDate()).padStart(2, "0")}일 ${String(now.getHours()).padStart(2, "0")}시 ${String(now.getMinutes()).padStart(2, "0")}분`;

    // 6. 요약 모델 정보
    const summaryModel = "gravity-fast:latest";

    // 7. 전체 마크다운 내용 조립 (search.py의 양식과 100% 동일화)
    const content = `---
title: "${this.query} — 취합 자료"
date: ${today}
type: 취합자료
검색어: "${this.query}"
관련파일수: ${seenTitles.size}
tags:
${tagsYaml}
---

# ${this.query} — 취합 자료

---

## 📊 검색 정보

| 항목 | 내용 |
|------|------|
| 검색어 | ${this.query} |
| 검색 일시 | ${formattedDateTime} |
| 관련 파일 수 | ${seenTitles.size}개 |
| 분석 청크 수 | ${(data.results as any[]).length}개 |
| 요약 모델 | Ollama (${summaryModel}) |

---

## 🤖 AI 취합 요약

${data.summary || "요약 내용이 없습니다."}

---

## 📚 관련 자료 목록

| 순위 | 노트 | 관련도 |
|------|------|--------|
${resultsTableRows}
---

## 📝 원문 발췌

${excerptsText}---

## 🔗 출처 링크

${sourceLinks.join(" · ")}

---
*${formattedFooterTime} 자동 생성 (Ollama ${summaryModel})*
`;

    try {
      // 폴더 확인 — adapter.exists 대신 getAbstractFileByPath 사용 (더 신뢰성 높음)
      if (!this.app.vault.getAbstractFileByPath(folderPath)) {
        try {
          await this.app.vault.createFolder(folderPath);
        } catch (_) {
          // 이미 존재하는 경우 무시
        }
      }

      // 파일 생성 또는 덮어쓰기
      const existing = this.app.vault.getAbstractFileByPath(filePath);
      let savedFile: TFile;
      if (existing instanceof TFile) {
        await this.app.vault.modify(existing, content);
        savedFile = existing;
      } else {
        savedFile = await this.app.vault.create(filePath, content);
      }

      new Notice(`✅ 저장 완료: ${fileName}`);

      // 파일 열기 후 모달 닫기
      const leaf = this.app.workspace.getLeaf(false);
      if (leaf) await leaf.openFile(savedFile);
      this.close();
    } catch (e) {
      console.error("RAG 저장 오류:", e);
      new Notice(`❌ 저장 실패: ${e}`);
    }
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

    containerEl.createEl("h3", { text: "서버 연결" });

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

    containerEl.createEl("h3", { text: "자동 서버 시작" });

    new Setting(containerEl)
      .setName("옵시디언 시작 시 서버 자동 실행")
      .setDesc("옵시디언이 켜질 때 RAG 서버를 자동으로 시작합니다.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoStartServer)
          .onChange(async (value) => {
            this.plugin.settings.autoStartServer = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Python 경로")
      .setDesc("Python 실행 파일 경로 (예: python, python3, C:\\Python312\\python.exe)")
      .addText((text) =>
        text
          .setPlaceholder("python")
          .setValue(this.plugin.settings.pythonPath)
          .onChange(async (value) => {
            this.plugin.settings.pythonPath = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("서버 스크립트 폴더 경로")
      .setDesc("vault_rag 폴더 경로 — server.py가 있는 폴더")
      .addText((text) =>
        text
          .setPlaceholder("T:\\Antigravity\\vault_rag")
          .setValue(this.plugin.settings.vaultRagPath)
          .onChange(async (value) => {
            this.plugin.settings.vaultRagPath = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("수동 서버 시작")
      .setDesc("지금 즉시 서버를 시작합니다.")
      .addButton((btn) =>
        btn
          .setButtonText("서버 시작")
          .onClick(() => this.plugin.startServerIfNeeded())
      );
  }
}
