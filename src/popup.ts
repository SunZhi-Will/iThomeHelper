/**
 * Sun Code Studio 贊助頁面 - Popup Script
 * 處理贊助頁面的互動邏輯
 */

class PopupController {

  private elements = {
    buyMeCoffeeBtn: null as HTMLButtonElement | null,
    followThreadsBtn: null as HTMLButtonElement | null,
    statusMessage: null as HTMLDivElement | null
  };

  constructor() {
    this.init();
  }

  /**
   * 初始化popup控制器
   */
  private async init(): Promise<void> {
    // 等待DOM載入完成
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupElements());
    } else {
      this.setupElements();
    }
  }

  /**
   * 設定DOM元素引用
   */
  private setupElements(): void {
    this.elements = {
      buyMeCoffeeBtn: document.getElementById('buyMeCoffeeBtn') as HTMLButtonElement,
      followThreadsBtn: document.getElementById('followThreadsBtn') as HTMLButtonElement,
      statusMessage: document.getElementById('statusMessage') as HTMLDivElement
    };

    this.setupEventListeners();
  }

  /**
   * 設定事件監聽器
   */
  private setupEventListeners(): void {
    // Buy Me a Coffee 按鈕
    this.elements.buyMeCoffeeBtn?.addEventListener('click', () => {
      this.openBuyMeCoffee();
    });

    // Threads 追蹤按鈕
    this.elements.followThreadsBtn?.addEventListener('click', () => {
      this.openThreads();
    });
  }

  /**
   * 開啟 Buy Me a Coffee 頁面
   */
  private openBuyMeCoffee(): void {
    chrome.tabs.create({ url: 'https://buymeacoffee.com/suncodestudio' });
    this.showStatus('正在開啟 Buy Me a Coffee...', 'success');
  }

  /**
   * 開啟 Threads 追蹤頁面
   */
  private openThreads(): void {
    chrome.tabs.create({ url: 'https://www.threads.com/@bing_sunzhi' });
    this.showStatus('正在開啟 Threads...', 'success');
  }

  /**
   * 顯示狀態訊息
   */
  private showStatus(message: string, type: 'success' | 'error'): void {
    if (!this.elements.statusMessage) return;

    this.elements.statusMessage.textContent = message;
    this.elements.statusMessage.className = `status ${type}`;
    this.elements.statusMessage.classList.remove('hidden');

    // 3秒後自動隱藏
    setTimeout(() => {
      this.elements.statusMessage?.classList.add('hidden');
    }, 3000);
  }

}

// 初始化popup控制器
const popupController = new PopupController();

// 導出供測試使用
export default popupController;
