/**
 * IT鐵人賽輔助編輯擴充工具 - Background Script
 * 處理擴充功能的核心邏輯和狀態管理
 */

interface ExtensionState {
  isEnabled: boolean;
  toolbarPosition: 'left' | 'right';
  opacity: number;
  lastActiveTab?: number;
}

class BackgroundService {
  private state: ExtensionState = {
    isEnabled: true,
    toolbarPosition: 'left',
    opacity: 0.9
  };

  constructor() {
    this.init();
  }

  /**
   * 初始化背景服務
   */
  private init(): void {
    // 監聽擴充功能安裝
    chrome.runtime.onInstalled.addListener((details) => {
      this.handleInstall(details);
    });

    // 監聽標籤頁更新
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdate(tabId, changeInfo, tab);
    });

    // 監聽來自content script和popup的消息
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // 保持消息通道開放
    });

    // 監聽快捷鍵
    chrome.commands.onCommand.addListener((command) => {
      this.handleCommand(command);
    });

    console.log('IT鐵人賽編輯輔助工具：背景服務已啟動');
  }

  /**
   * 處理擴充功能安裝
   */
  private handleInstall(details: chrome.runtime.InstalledDetails): void {
    if (details.reason === 'install') {
      console.log('IT鐵人賽編輯輔助工具：首次安裝');

      // 設定預設配置
      chrome.storage.sync.set({
        isEnabled: true,
        toolbarPosition: 'left',
        opacity: 0.9
      });

      // 開啟歡迎頁面
      chrome.tabs.create({
        url: chrome.runtime.getURL('popup.html')
      });
    } else if (details.reason === 'update') {
      console.log('IT鐵人賽編輯輔助工具：已更新');
    }
  }

  /**
   * 處理標籤頁更新
   */
  private handleTabUpdate(
    tabId: number,
    changeInfo: chrome.tabs.TabChangeInfo,
    tab: chrome.tabs.Tab
  ): void {
    // 檢查是否為IT鐵人賽編輯頁面
    if (changeInfo.status === 'complete' && tab.url) {
      const isITIronmanPage = this.isITIronmanPage(tab.url);

      if (isITIronmanPage) {
        this.state.lastActiveTab = tabId;
        console.log('IT鐵人賽編輯輔助工具：檢測到IT鐵人賽頁面');

        // 通知content script頁面已準備就緒
        chrome.tabs.sendMessage(tabId, {
          action: 'pageReady',
          config: this.state
        }).catch(() => {
          // 忽略錯誤，content script可能尚未載入
        });
      }
    }
  }

  /**
   * 處理消息
   */
  private handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): void {
    switch (message.action) {
      case 'getConfig':
        this.getConfig(sendResponse);
        break;
      case 'updateConfig':
        this.updateConfig(message.config, sendResponse);
        break;
      case 'toggleToolbar':
        this.toggleToolbar(sendResponse);
        break;
      case 'getState':
        sendResponse({ state: this.state });
        break;
      case 'importNotionZip':
        this.handleNotionZipImport(message, sender, sendResponse);
        break;
      default:
        sendResponse({ success: false, error: 'Unknown action' });
    }
  }

  /**
   * 處理快捷鍵命令
   */
  private handleCommand(command: string): void {
    switch (command) {
      case 'toggle-toolbar':
        this.toggleToolbar();
        break;
      case 'toggle-extension':
        this.toggleExtension();
        break;
    }
  }

  /**
   * 獲取配置
   */
  private getConfig(sendResponse: (response: any) => void): void {
    chrome.storage.sync.get(['isEnabled', 'toolbarPosition', 'opacity'], (result) => {
      const config = {
        isEnabled: result.isEnabled ?? true,
        toolbarPosition: result.toolbarPosition ?? 'left',
        opacity: result.opacity ?? 0.9
      };

      this.state = { ...this.state, ...config };
      sendResponse({ config });
    });
  }

  /**
   * 更新配置
   */
  private updateConfig(
    newConfig: Partial<ExtensionState>,
    sendResponse: (response: any) => void
  ): void {
    const updatedConfig = { ...this.state, ...newConfig };

    chrome.storage.sync.set(updatedConfig, () => {
      this.state = updatedConfig;

      // 通知所有相關的content script
      this.notifyContentScripts({
        action: 'configUpdated',
        config: this.state
      });

      sendResponse({ success: true, config: this.state });
    });
  }

  /**
   * 切換工具列顯示
   */
  private toggleToolbar(sendResponse?: (response: any) => void): void {
    if (this.state.lastActiveTab) {
      chrome.tabs.sendMessage(this.state.lastActiveTab, {
        action: 'toggleToolbar'
      }, (response) => {
        if (sendResponse) {
          sendResponse({ success: true, response });
        }
      });
    } else {
      if (sendResponse) {
        sendResponse({ success: false, error: 'No active tab' });
      }
    }
  }

  /**
   * 切換擴充功能啟用狀態
   */
  private toggleExtension(): void {
    this.state.isEnabled = !this.state.isEnabled;

    chrome.storage.sync.set({ isEnabled: this.state.isEnabled }, () => {
      this.notifyContentScripts({
        action: 'extensionToggled',
        isEnabled: this.state.isEnabled
      });
    });
  }

  /**
   * 通知所有content script
   */
  private notifyContentScripts(message: any): void {
    chrome.tabs.query({ url: 'https://ithelp.ithome.com.tw/*' }, (tabs) => {
      tabs.forEach(tab => {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, message).catch(() => {
            // 忽略錯誤
          });
        }
      });
    });
  }

  /**
   * 處理 Notion ZIP 匯入
   */
  private handleNotionZipImport(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): void {
    // 轉發給 content script 處理
    if (this.state.lastActiveTab) {
      chrome.tabs.sendMessage(this.state.lastActiveTab, {
        action: 'importNotionZip',
        fileData: message.fileData,
        fileName: message.fileName
      }, (response) => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse(response);
        }
      });
    } else {
      sendResponse({ success: false, error: 'No active tab' });
    }
  }

  /**
   * 檢查是否為IT鐵人賽頁面
   */
  private isITIronmanPage(url: string): boolean {
    const patterns = [
      /https:\/\/ithelp\.ithome\.com\.tw\/articles\/.*\/draft/,
      /https:\/\/ithelp\.ithome\.com\.tw\/articles\/.*\/edit/
    ];

    return patterns.some(pattern => pattern.test(url));
  }
}

// 初始化背景服務
const backgroundService = new BackgroundService();

// 導出供測試使用
export default backgroundService;
