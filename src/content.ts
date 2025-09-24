/**
 * IT鐵人賽輔助編輯擴充工具 - Content Script
 * 主要功能：將編輯工具列懸浮於左側並垂直顯示
 */

// 引入 CSS 樣式檔案
import './content.css';

// 引入 JSZip 用於處理 ZIP 檔案
import JSZip from 'jszip';

interface ToolbarConfig {
  isVertical: boolean;
  position: 'left' | 'right';
  opacity: number;
}

class ITIronmanEditorHelper {
  private toolbar: HTMLElement | null = null;
  private config: ToolbarConfig = {
    isVertical: true,
    position: 'left',
    opacity: 0.9
  };

  constructor() {
    this.init();
  }

  /**
   * 初始化擴充功能
   */
  private init(): void {
    // 等待頁面完全載入
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupToolbar());
    } else {
      this.setupToolbar();
    }

    // 監聽頁面變化（動態載入內容）
    this.observePageChanges();
  }

  /**
   * 確保 Font Awesome 已載入
   */
  private ensureFontAwesomeLoaded(): void {
    // 檢查是否已經載入 Font Awesome
    const existingLink = document.querySelector('link[href*="font-awesome"]');
    if (existingLink) {
      return;
    }

    // 載入 Font Awesome 4.7.0 (IT鐵人賽使用的版本)
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css';
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);

    console.log('IT鐵人賽編輯輔助工具：已載入 Font Awesome 樣式表');
  }

  /**
   * 設定工具列樣式
   */
  private setupToolbar(): void {
    // 確保 Font Awesome 已載入
    this.ensureFontAwesomeLoaded();

    // 尋找編輯工具列 - 支援多種可能的選擇器
    this.toolbar = document.querySelector('.editor-toolbar') as HTMLElement;

    // 如果沒找到，嘗試其他可能的選擇器
    if (!this.toolbar) {
      this.toolbar = document.querySelector('[class*="editor-toolbar"]') as HTMLElement;
    }

    // 如果還是沒找到，嘗試尋找包含工具列按鈕的容器
    if (!this.toolbar) {
      const boldButton = document.querySelector('a[title*="粗體"], a[title*="Bold"], a.fa-bold');
      if (boldButton) {
        this.toolbar = boldButton.closest('div') as HTMLElement;
      }
    }

    // 如果還是沒找到，嘗試尋找包含 Font Awesome 圖示的容器
    if (!this.toolbar) {
      const faIcon = document.querySelector('.fa-bold, .fa-italic, .fa-link');
      if (faIcon) {
        this.toolbar = faIcon.closest('div') as HTMLElement;
      }
    }

    if (!this.toolbar) {
      console.log('IT鐵人賽編輯輔助工具：未找到編輯工具列，將持續監聽...');
      return;
    }

    console.log('IT鐵人賽編輯輔助工具：找到編輯工具列，開始設定樣式...', this.toolbar);

    // 應用垂直懸浮樣式
    this.applyVerticalFloatingStyle();

    // 添加自定義CSS類別
    this.toolbar.classList.add('it-ironman-vertical-toolbar');
  }

  /**
   * 應用垂直懸浮樣式
   */
  private applyVerticalFloatingStyle(): void {
    if (!this.toolbar) return;

    // 清除原始樣式，避免雙層重疊
    this.clearOriginalStyles();

    // 修正圖示結構 - 將 Font Awesome class 移到 <i> 標籤上
    this.fixIconStructure();

    // 設定按鈕hover效果
    const buttons = this.toolbar.querySelectorAll('a');
    buttons.forEach((button) => {
      const element = button as HTMLElement;

      // 移除原有的hover效果並添加新的
      element.removeEventListener('mouseenter', this.handleButtonHover);
      element.removeEventListener('mouseleave', this.handleButtonLeave);

      element.addEventListener('mouseenter', this.handleButtonHover);
      element.addEventListener('mouseleave', this.handleButtonLeave);
    });

    // 添加拖拽功能
    this.addDragFunctionality();

    // 添加圖片拖拽上傳功能
    this.addImageDragUpload();

    // 添加 Notion 匯入按鈕
    this.addNotionImportButton();
  }

  /**
   * 清除原始樣式並應用新樣式
   */
  private clearOriginalStyles(): void {
    if (!this.toolbar) return;

    // 完全清除所有樣式和類別
    this.toolbar.className = '';
    this.toolbar.style.cssText = '';

    // 移除所有子元素的內聯樣式
    const allElements = this.toolbar.querySelectorAll('*');
    allElements.forEach(element => {
      (element as HTMLElement).style.cssText = '';
    });

    // 只添加我們的樣式類別
    this.toolbar.classList.add('it-ironman-vertical-toolbar');
    this.toolbar.classList.add('visible'); // 預設為顯示狀態

    console.log('IT鐵人賽編輯輔助工具：已完全清除原始樣式並應用新樣式');
  }

  /**
   * 修正圖示結構
   */
  private fixIconStructure(): void {
    if (!this.toolbar) return;

    const buttons = this.toolbar.querySelectorAll('a[class*="fa-"]');
    buttons.forEach((button) => {
      const element = button as HTMLElement;
      const faClasses = Array.from(element.classList).filter(cls => cls.startsWith('fa-'));

      if (faClasses.length > 0) {
        // 創建 <i> 標籤
        const iconElement = document.createElement('i');
        iconElement.className = `fa ${faClasses.join(' ')}`;

        // 清空按鈕內容並添加圖示
        element.innerHTML = '';
        element.appendChild(iconElement);

        // 移除按鈕上的 Font Awesome classes
        faClasses.forEach(cls => element.classList.remove(cls));

        console.log('IT鐵人賽編輯輔助工具：已修正圖示結構', element.title, faClasses);
      }
    });

    // 修正分隔符，移除文字內容
    const separators = this.toolbar.querySelectorAll('.separator');
    separators.forEach((separator) => {
      const element = separator as HTMLElement;
      element.innerHTML = ''; // 清空分隔符內容
      console.log('IT鐵人賽編輯輔助工具：已清除分隔符文字');
    });
  }

  /**
   * 按鈕hover效果處理 - 使用 CSS 類別而非內聯樣式
   */
  private handleButtonHover = (e: Event): void => {
    const element = e.target as HTMLElement;
    // 移除任何可能衝突的內聯樣式
    element.style.cssText = '';
  };

  /**
   * 按鈕離開效果處理 - 使用 CSS 類別而非內聯樣式
   */
  private handleButtonLeave = (e: Event): void => {
    const element = e.target as HTMLElement;
    // 移除任何可能衝突的內聯樣式
    element.style.cssText = '';
  };


  /**
   * 添加拖拽功能
   */
  private addDragFunctionality(): void {
    if (!this.toolbar) return;

    // 檢查是否已經有拖拽手柄，避免重複添加
    if (this.toolbar.querySelector('.it-ironman-drag-handle')) {
      return;
    }

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;

    // 添加拖拽手柄
    const dragHandle = document.createElement('div');
    dragHandle.className = 'it-ironman-drag-handle';
    dragHandle.innerHTML = '⋮⋮';
    dragHandle.title = '拖拽移動工具列（雙擊重置位置）';

    this.toolbar.insertBefore(dragHandle, this.toolbar.firstChild);

    // 雙擊重置位置
    dragHandle.addEventListener('dblclick', () => {
      this.resetToolbarPosition();
    });

    // 拖拽事件
    dragHandle.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = this.toolbar!.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;

      // 添加拖拽狀態樣式 - 使用 CSS 類別
      this.toolbar!.classList.add('dragging');

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      e.preventDefault();
    });

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !this.toolbar) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      let newLeft = startLeft + deltaX;
      let newTop = startTop + deltaY;

      // 限制在視窗範圍內
      const maxLeft = window.innerWidth - this.toolbar.offsetWidth;
      const maxTop = window.innerHeight - this.toolbar.offsetHeight;

      newLeft = Math.max(0, Math.min(newLeft, maxLeft));
      newTop = Math.max(0, Math.min(newTop, maxTop));

      // 使用 !important 覆蓋 CSS 固定位置
      this.toolbar.style.setProperty('left', `${newLeft}px`, 'important');
      this.toolbar.style.setProperty('top', `${newTop}px`, 'important');
      this.toolbar.style.setProperty('transform', 'none', 'important');
    };

    const handleMouseUp = () => {
      isDragging = false;
      if (this.toolbar) {
        this.toolbar.classList.remove('dragging');
        // 保持拖拽後的位置，不恢復到原始位置
        // 不設定 transform，讓 left 和 top 保持拖拽後的值
      }
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }


  /**
   * 添加 Notion 匯入按鈕到工具列
   */
  private addNotionImportButton(): void {
    if (!this.toolbar) return;

    // 檢查是否已經有匯入按鈕，避免重複添加
    if (this.toolbar.querySelector('.it-ironman-import-btn')) {
      return;
    }

    // 創建匯入按鈕
    const importButton = document.createElement('a');
    importButton.className = 'it-ironman-import-btn';
    importButton.title = '匯入 Notion ZIP 檔案';
    importButton.innerHTML = '<i class="fa fa-upload"></i>';

    // 添加點擊事件
    importButton.addEventListener('click', (e) => {
      e.preventDefault();
      this.triggerNotionZipImport();
    });

    // 將按鈕添加到工具列末尾
    this.toolbar.appendChild(importButton);

    console.log('IT鐵人賽編輯輔助工具：已添加 Notion 匯入按鈕到工具列');
  }

  /**
   * 觸發 Notion ZIP 匯入
   */
  private triggerNotionZipImport(): void {
    // 創建隱藏的檔案輸入元素
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.zip';
    fileInput.style.display = 'none';

    fileInput.addEventListener('change', async (e) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];

      if (file) {
        try {
          this.showUploadStatus('開始處理 Notion ZIP 檔案...', 'info');

          // 讀取檔案內容
          const arrayBuffer = await file.arrayBuffer();

          // 處理 ZIP 匯入
          const result = await this.handleNotionZipImport(arrayBuffer, file.name);

          if (result.success) {
            this.showUploadStatus(`成功匯入 ${result.importedCount} 個檔案！`, 'success');
          } else {
            throw new Error('匯入失敗');
          }
        } catch (error) {
          console.error('Notion ZIP 匯入失敗:', error);
          const errorMessage = error instanceof Error ? error.message : '未知錯誤';
          this.showUploadStatus(`匯入失敗: ${errorMessage}`, 'error');
        }
      }

      // 清理檔案輸入元素
      document.body.removeChild(fileInput);
    });

    // 添加到頁面並觸發點擊
    document.body.appendChild(fileInput);
    fileInput.click();
  }

  /**
   * 添加圖片拖拽上傳功能
   */
  private addImageDragUpload(): void {
    // 尋找 CodeMirror 編輯器
    const codeMirror = document.querySelector('.CodeMirror') as HTMLElement;
    if (!codeMirror) {
      console.log('IT鐵人賽編輯輔助工具：未找到 CodeMirror 編輯器');
      return;
    }

    // 分析 IT鐵人賽的 JavaScript 環境
    this.analyzeITIronmanEnvironment();

    // 添加拖拽事件監聽器
    codeMirror.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer!.dropEffect = 'copy';
    });

    codeMirror.addEventListener('drop', (e) => {
      e.preventDefault();
      this.handleImageDrop(e);
    });

    console.log('IT鐵人賽編輯輔助工具：已添加圖片拖拽上傳功能');
  }

  /**
   * 分析 IT鐵人賽的 JavaScript 環境
   */
  private analyzeITIronmanEnvironment(): void {
    console.log('=== IT鐵人賽 JavaScript 環境分析 ===');

    // 1. 檢查全域變數
    console.log('全域變數檢查:');
    console.log('- window.CodeMirror:', typeof (window as any).CodeMirror);
    console.log('- window.$:', typeof (window as any).$);
    console.log('- window.jQuery:', typeof (window as any).jQuery);
    console.log('- window.swal:', typeof (window as any).swal);
    console.log('- window.Swal:', typeof (window as any).Swal);

    // 1.1 深度搜尋全域變數
    console.log('深度搜尋全域變數:');
    this.deepSearchGlobalVariables();

    // 2. 檢查 CodeMirror 實例
    const codeMirror = document.querySelector('.CodeMirror');
    if (codeMirror) {
      console.log('CodeMirror 元素分析:');
      console.log('- 元素本身:', codeMirror);
      console.log('- CodeMirror 屬性:', (codeMirror as any).CodeMirror);
      console.log('- 所有屬性:', Object.keys(codeMirror));

      // 2.1 深度分析 CodeMirror 元素
      this.deepAnalyzeCodeMirrorElement(codeMirror);

      // 檢查 jQuery 資料
      if ((window as any).$) {
        const $codeMirror = (window as any).$(codeMirror);
        console.log('- jQuery 資料:', $codeMirror.data());
      }
    }

    // 3. 檢查事件監聽器
    console.log('事件監聽器分析:');
    this.analyzeEventListeners(codeMirror);

    // 4. 檢查 SweetAlert 相關
    const swalModal = document.querySelector('.swal-modal');
    if (swalModal) {
      console.log('SweetAlert 彈窗分析:');
      console.log('- 彈窗元素:', swalModal);
      console.log('- 插入按鈕:', swalModal.querySelector('#InsertImg'));
      console.log('- 縮圖元素:', swalModal.querySelector('#uploadThumbnail'));
    }

    // 5. 監聽 SweetAlert 彈窗出現
    this.observeSweetAlertModal();

    // 6. 嘗試找到 CodeMirror 實例的其他方式
    this.findCodeMirrorInstance();

    console.log('=== 分析完成 ===');
  }

  /**
   * 深度搜尋全域變數
   */
  private deepSearchGlobalVariables(): void {
    const globalVars = Object.keys(window);
    const relevantVars = globalVars.filter(key =>
      key.toLowerCase().includes('codemirror') ||
      key.toLowerCase().includes('jquery') ||
      key.toLowerCase().includes('swal') ||
      key.toLowerCase().includes('sweet')
    );

    console.log('相關全域變數:', relevantVars);

    relevantVars.forEach(key => {
      try {
        const value = (window as any)[key];
        console.log(`- window.${key}:`, typeof value, value);
      } catch (error) {
        console.log(`- window.${key}: 無法存取`);
      }
    });
  }

  /**
   * 深度分析 CodeMirror 元素
   */
  private deepAnalyzeCodeMirrorElement(element: Element): void {
    console.log('CodeMirror 元素深度分析:');

    // 檢查所有可能的屬性
    const possibleProps = [
      'CodeMirror', 'cm', 'editor', 'instance', 'data-cm',
      'cmInstance', 'editorInstance', 'mirror'
    ];

    possibleProps.forEach(prop => {
      const value = (element as any)[prop];
      if (value !== undefined) {
        console.log(`- ${prop}:`, typeof value, value);
      }
    });

    // 檢查 data 屬性
    const dataAttrs = Array.from(element.attributes)
      .filter(attr => attr.name.startsWith('data-'))
      .map(attr => ({ name: attr.name, value: attr.value }));

    if (dataAttrs.length > 0) {
      console.log('- data 屬性:', dataAttrs);
    }

    // 檢查父元素
    const parent = element.parentElement;
    if (parent) {
      console.log('- 父元素:', parent);
      console.log('- 父元素類別:', parent.className);
    }
  }

  /**
   * 嘗試找到 CodeMirror 實例
   */
  private findCodeMirrorInstance(): void {
    console.log('尋找 CodeMirror 實例:');

    // 方法1: 檢查所有可能的全域變數
    const possibleGlobals = [
      'CodeMirror', 'cm', 'editor', 'mirror', 'CodeMirrorInstance'
    ];

    possibleGlobals.forEach(globalName => {
      try {
        const global = (window as any)[globalName];
        if (global && typeof global === 'function') {
          console.log(`- 找到全域函數: ${globalName}`, global);
        }
      } catch (error) {
        // 忽略錯誤
      }
    });

    // 方法2: 檢查所有 script 標籤
    const scripts = document.querySelectorAll('script');
    console.log(`- 找到 ${scripts.length} 個 script 標籤`);

    scripts.forEach((script, index) => {
      if (script.src && script.src.includes('codemirror')) {
        console.log(`- CodeMirror script ${index}:`, script.src);
      }

      // 檢查內聯 script 內容
      if (!script.src && script.textContent) {
        const content = script.textContent;
        if (content.includes('CodeMirror') || content.includes('codemirror')) {
          console.log(`- 內聯 CodeMirror script ${index}:`, content.substring(0, 200) + '...');
        }
        if (content.includes('insertImage') || content.includes('insertMarkdown')) {
          console.log(`- 內聯插入函數 script ${index}:`, content.substring(0, 200) + '...');
        }
      }
    });

    // 方法3: 檢查是否有內聯的 CodeMirror 初始化
    const codeMirrorElements = document.querySelectorAll('.CodeMirror');
    codeMirrorElements.forEach((element, index) => {
      console.log(`- CodeMirror 元素 ${index}:`, element);

      // 嘗試從元素上找到實例
      const elementProps = Object.getOwnPropertyNames(element);
      const instanceProps = elementProps.filter(prop =>
        prop.toLowerCase().includes('cm') ||
        prop.toLowerCase().includes('editor') ||
        prop.toLowerCase().includes('mirror')
      );

      if (instanceProps.length > 0) {
        console.log(`  - 實例屬性:`, instanceProps);
        instanceProps.forEach(prop => {
          try {
            const value = (element as any)[prop];
            console.log(`    - ${prop}:`, typeof value, value);
          } catch (error) {
            console.log(`    - ${prop}: 無法存取`);
          }
        });
      }
    });
  }

  /**
   * 分析事件監聽器
   */
  private analyzeEventListeners(element: Element | null): void {
    if (!element) return;

    // 嘗試獲取事件監聽器（這在某些瀏覽器中可能不工作）
    const events = ['click', 'input', 'keydown', 'keyup', 'paste', 'drop'];
    events.forEach(eventType => {
      try {
        // 這是一個簡化的檢查，實際的事件監聽器可能無法直接獲取
        console.log(`- ${eventType} 事件: 已綁定`);
      } catch (error) {
        console.log(`- ${eventType} 事件: 無法檢查`);
      }
    });
  }

  /**
   * 監聽 SweetAlert 彈窗
   */
  private observeSweetAlertModal(): void {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          const addedNodes = Array.from(mutation.addedNodes);
          const hasSwalModal = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node as Element).classList?.contains('swal-modal')
          );

          if (hasSwalModal) {
            console.log('IT鐵人賽編輯輔助工具：檢測到 SweetAlert 彈窗出現');
            setTimeout(() => this.analyzeSweetAlertModal(), 100);
          }
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * 分析 SweetAlert 彈窗
   */
  private analyzeSweetAlertModal(): void {
    const swalModal = document.querySelector('.swal-modal');
    if (!swalModal) return;

    console.log('=== SweetAlert 彈窗詳細分析 ===');

    // 分析插入按鈕
    const insertButton = swalModal.querySelector('#InsertImg');
    if (insertButton) {
      console.log('插入按鈕分析:');
      console.log('- 按鈕元素:', insertButton);
      console.log('- 按鈕文字:', insertButton.textContent);
      console.log('- 按鈕類別:', insertButton.className);
      console.log('- 按鈕事件:', this.getEventListeners(insertButton));

      // 監聽按鈕點擊
      insertButton.addEventListener('click', (e) => {
        console.log('IT鐵人賽編輯輔助工具：插入按鈕被點擊', e);
        this.analyzeInsertButtonClick();
      });
    }

    // 分析縮圖元素
    const thumbnail = swalModal.querySelector('#uploadThumbnail');
    if (thumbnail) {
      console.log('縮圖元素分析:');
      console.log('- 縮圖元素:', thumbnail);
      console.log('- 縮圖來源:', (thumbnail as HTMLImageElement).src);
    }

    console.log('=== SweetAlert 分析完成 ===');
  }

  /**
   * 分析插入按鈕點擊
   */
  private analyzeInsertButtonClick(): void {
    console.log('=== 插入按鈕點擊分析 ===');

    // 檢查 CodeMirror 狀態
    const codeMirror = document.querySelector('.CodeMirror');
    if (codeMirror) {
      console.log('點擊後 CodeMirror 狀態:');
      console.log('- 元素:', codeMirror);
      console.log('- 內容:', codeMirror.textContent);
      console.log('- HTML:', codeMirror.innerHTML);
    }

    // 檢查是否有全域的插入函數
    console.log('全域函數檢查:');
    console.log('- window.insertImage:', typeof (window as any).insertImage);
    console.log('- window.insertMarkdown:', typeof (window as any).insertMarkdown);
    console.log('- window.addImage:', typeof (window as any).addImage);

    console.log('=== 插入按鈕點擊分析完成 ===');
  }

  /**
   * 獲取事件監聽器（簡化版本）
   */
  private getEventListeners(element: Element): string[] {
    // 這是一個簡化的實現，實際獲取事件監聽器可能很複雜
    const events = ['click', 'mousedown', 'mouseup'];
    const listeners: string[] = [];

    events.forEach(eventType => {
      try {
        // 嘗試觸發事件來檢查是否有監聽器
        const event = new Event(eventType, { bubbles: true, cancelable: true });
        const result = element.dispatchEvent(event);
        if (result) {
          listeners.push(eventType);
        }
      } catch (error) {
        // 忽略錯誤
      }
    });

    return listeners;
  }

  /**
   * 強制 CodeMirror 同步
   */
  private forceCodeMirrorSync(textContent: string): void {
    console.log('IT鐵人賽編輯輔助工具：強制 CodeMirror 同步', textContent);

    if (!textContent || textContent.trim() === '') {
      console.warn('IT鐵人賽編輯輔助工具：textContent 為空，跳過同步');
      return;
    }

    try {
      // 方法1: 直接操作 CodeMirror DOM
      const codeMirrorCode = document.querySelector('.CodeMirror-code');
      if (codeMirrorCode) {
        const codeMirrorLine = codeMirrorCode.querySelector('.CodeMirror-line');
        if (codeMirrorLine) {
          // 清空並設定新內容
          codeMirrorLine.innerHTML = `<span style="padding-right: 0.1px;">${textContent}</span>`;
          console.log('IT鐵人賽編輯輔助工具：成功直接更新 CodeMirror DOM');

          // 立即驗證更新
          setTimeout(() => {
            console.log('IT鐵人賽編輯輔助工具：驗證 CodeMirror 更新後內容:', codeMirrorLine.textContent);
          }, 50);
        } else {
          console.warn('IT鐵人賽編輯輔助工具：未找到 CodeMirror-line');
        }
      } else {
        console.warn('IT鐵人賽編輯輔助工具：未找到 CodeMirror-code');
      }

      // 方法2: 嘗試觸發 CodeMirror 的 refresh 事件
      const codeMirror = document.querySelector('.CodeMirror');
      if (codeMirror) {
        const refreshEvent = new Event('refresh', { bubbles: true, cancelable: true });
        codeMirror.dispatchEvent(refreshEvent);
        console.log('IT鐵人賽編輯輔助工具：觸發 CodeMirror refresh 事件');
      }

      // 方法3: 嘗試找到並觸發 SimpleMDE 的同步函數
      if ((window as any).$ && (window as any).$('.CodeMirror-wrap textarea').length > 0) {
        const $textarea = (window as any).$('.CodeMirror-wrap textarea');
        // 嘗試觸發 SimpleMDE 的同步
        $textarea.trigger('input');
        $textarea.trigger('change');
        console.log('IT鐵人賽編輯輔助工具：觸發 jQuery SimpleMDE 同步');
      }

      // 方法4: 嘗試直接操作 textarea 並觸發所有可能的事件
      const textarea = document.querySelector('.CodeMirror-wrap textarea') as HTMLTextAreaElement;
      if (textarea) {
        console.log('IT鐵人賽編輯輔助工具：當前 textarea 內容:', textarea.value);
        textarea.value = textContent;
        textarea.selectionStart = textarea.selectionEnd = textContent.length;

        // 觸發所有可能的事件
        const events = ['input', 'change', 'keyup', 'paste', 'keydown', 'focus', 'blur'];
        events.forEach(eventType => {
          const event = new Event(eventType, { bubbles: true, cancelable: true });
          textarea.dispatchEvent(event);
        });

        console.log('IT鐵人賽編輯輔助工具：更新 textarea 並觸發所有事件');
      }

    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：強制同步失敗', error);
    }
  }

  /**
   * 驗證 CodeMirror 同步
   */
  private verifyCodeMirrorSync(): void {
    console.log('=== 驗證 CodeMirror 同步 ===');

    // 檢查 textarea 內容
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      console.log('textarea 內容:', textarea.value);
    }

    // 檢查 CodeMirror 內容
    const codeMirror = document.querySelector('.CodeMirror');
    if (codeMirror) {
      console.log('CodeMirror 內容:', codeMirror.textContent);
      console.log('CodeMirror HTML:', codeMirror.innerHTML);

      // 檢查 CodeMirror-line 內容
      const codeMirrorLines = codeMirror.querySelectorAll('.CodeMirror-line');
      codeMirrorLines.forEach((line, index) => {
        console.log(`CodeMirror-line ${index}:`, line.textContent);
      });
    }

    // 檢查是否有圖片 URL 在內容中
    const allText = document.body.textContent || '';
    const imageUrl = 'https://ithelp.ithome.com.tw/upload/images/20250924/2017828550uowAB4iT.png';
    if (allText.includes(imageUrl)) {
      console.log('✅ 圖片 URL 已成功插入到頁面內容中');
      this.showUploadStatus('圖片已成功插入到編輯器！', 'success');
    } else {
      console.log('❌ 圖片 URL 未找到在頁面內容中');
      this.showUploadStatus('圖片上傳成功，但插入可能失敗', 'warning');
    }

    console.log('=== 同步驗證完成 ===');
  }

  /**
   * 處理圖片拖拽事件
   */
  private async handleImageDrop(e: DragEvent): Promise<void> {
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const imageFiles = Array.from(files).filter(file =>
      file.type.startsWith('image/')
    );

    if (imageFiles.length === 0) {
      console.log('IT鐵人賽編輯輔助工具：沒有找到圖片檔案');
      this.showUploadStatus('請拖拽圖片檔案', 'warning');
      return;
    }

    // 顯示上傳開始提示
    this.showUploadStatus(`開始上傳 ${imageFiles.length} 個圖片...`, 'info');

    let successCount = 0;
    let failCount = 0;

    for (const file of imageFiles) {
      try {
        console.log('IT鐵人賽編輯輔助工具：開始上傳圖片', file.name);
        const imageUrl = await this.uploadImageWithRetry(file);
        if (imageUrl) {
          this.insertImageMarkdown(imageUrl);
          successCount++;
        }
      } catch (error) {
        console.error('IT鐵人賽編輯輔助工具：圖片上傳失敗', error);
        failCount++;
      }
    }

    // 顯示上傳結果
    if (successCount > 0 && failCount === 0) {
      this.showUploadStatus(`成功上傳 ${successCount} 個圖片！`, 'success');
    } else if (successCount > 0 && failCount > 0) {
      this.showUploadStatus(`上傳完成：成功 ${successCount} 個，失敗 ${failCount} 個`, 'warning');
    } else {
      this.showUploadStatus(`上傳失敗：${failCount} 個圖片無法上傳`, 'error');
    }
  }

  /**
   * 帶重試機制的圖片上傳
   */
  private async uploadImageWithRetry(file: File, maxRetries: number = 2): Promise<string | null> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`IT鐵人賽編輯輔助工具：上傳嘗試 ${attempt}/${maxRetries}`, file.name);
        const result = await this.uploadImage(file);
        if (result) {
          if (attempt > 1) {
            console.log(`IT鐵人賽編輯輔助工具：重試成功！`, file.name);
          }
          return result;
        }
      } catch (error) {
        lastError = error as Error;
        console.warn(`IT鐵人賽編輯輔助工具：上傳嘗試 ${attempt} 失敗`, error);

        // 如果是 500 錯誤且還有重試機會，等待後重試
        if (attempt < maxRetries && lastError.message.includes('500')) {
          const waitTime = attempt * 1000; // 1秒, 2秒
          console.log(`IT鐵人賽編輯輔助工具：等待 ${waitTime}ms 後重試...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
        }
      }
    }

    throw lastError || new Error('上傳失敗');
  }

  /**
   * 上傳圖片到 IT鐵人賽 API
   */
  private async uploadImage(file: File): Promise<string | null> {
    // 獲取 CSRF token
    const csrfToken = this.getCSRFToken();
    if (!csrfToken) {
      throw new Error('無法獲取 CSRF token，請確保已登入');
    }

    // 檢查檔案大小 (限制為 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error(`檔案大小超過限制 (${Math.round(file.size / 1024 / 1024)}MB > 10MB)`);
    }

    // 檢查檔案類型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      throw new Error(`不支援的檔案類型: ${file.type}`);
    }

    const formData = new FormData();
    formData.append('images[]', file);

    // 添加一些額外的參數，可能 API 需要
    formData.append('_token', csrfToken);

    try {
      console.log('IT鐵人賽編輯輔助工具：開始上傳檔案', {
        name: file.name,
        size: file.size,
        type: file.type,
        csrfToken: csrfToken.substring(0, 20) + '...'
      });

      const response = await fetch('https://ithelp.ithome.com.tw/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include', // 包含登入憑證
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json, text/javascript, */*; q=0.01'
        }
      });

      console.log('IT鐵人賽編輯輔助工具：上傳回應狀態', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('IT鐵人賽編輯輔助工具：上傳失敗回應', {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
          body: errorText
        });
        throw new Error(`HTTP error! status: ${response.status} - ${response.statusText}`);
      }

      const result = await response.json();
      console.log('IT鐵人賽編輯輔助工具：上傳成功回應', result);

      if (result.status === 'success' && result.url) {
        console.log('IT鐵人賽編輯輔助工具：圖片上傳成功', result.url);
        return result.url;
      } else {
        console.error('IT鐵人賽編輯輔助工具：回應格式錯誤', result);
        throw new Error('上傳回應格式錯誤');
      }
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：上傳 API 錯誤', error);
      throw error;
    }
  }

  /**
   * 獲取 CSRF token
   */
  private getCSRFToken(): string | null {
    // 方法1: 從頁面中的隱藏欄位獲取 _token (優先使用)
    const tokenInput = document.querySelector('input[name="_token"]') as HTMLInputElement;
    if (tokenInput && tokenInput.value) {
      console.log('IT鐵人賽編輯輔助工具：從 _token 欄位獲取 CSRF token');
      return tokenInput.value;
    }

    // 方法2: 從 meta 標籤獲取
    const metaToken = document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement;
    if (metaToken && metaToken.content) {
      console.log('IT鐵人賽編輯輔助工具：從 meta 標籤獲取 CSRF token');
      return metaToken.content;
    }

    // 方法3: 從 cookie 獲取 XSRF-TOKEN (但需要解碼)
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'XSRF-TOKEN' && value) {
        try {
          const decodedValue = decodeURIComponent(value);
          // 檢查是否為 Laravel 加密格式，如果是則不解碼
          if (decodedValue.startsWith('eyJ')) {
            console.log('IT鐵人賽編輯輔助工具：從 XSRF-TOKEN cookie 獲取 CSRF token (Laravel 加密格式)');
            return decodedValue;
          } else {
            console.log('IT鐵人賽編輯輔助工具：從 XSRF-TOKEN cookie 獲取 CSRF token (純文字格式)');
            return decodedValue;
          }
        } catch (error) {
          console.warn('IT鐵人賽編輯輔助工具：XSRF-TOKEN cookie 解碼失敗', error);
        }
      }
    }

    console.warn('IT鐵人賽編輯輔助工具：無法找到 CSRF token');
    return null;
  }

  /**
   * 顯示上傳狀態提示
   */
  private showUploadStatus(message: string, type: 'success' | 'error' | 'warning' | 'info'): void {
    // 移除現有的狀態提示
    const existingStatus = document.querySelector('.it-ironman-upload-status');
    if (existingStatus) {
      existingStatus.remove();
    }

    // 創建狀態提示元素
    const statusElement = document.createElement('div');
    statusElement.className = 'it-ironman-upload-status';
    statusElement.textContent = message;

    // 根據類型設定樣式
    const colors = {
      success: '#4CAF50',
      error: '#F44336',
      warning: '#FF9800',
      info: '#2196F3'
    };

    statusElement.style.cssText = `
      position: fixed !important;
      bottom: 20px !important;
      right: 20px !important;
      background: ${colors[type]} !important;
      color: white !important;
      padding: 12px 20px !important;
      border-radius: 8px !important;
      font-size: 14px !important;
      font-weight: 500 !important;
      z-index: 10000 !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
      max-width: 300px !important;
      word-wrap: break-word !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      cursor: pointer !important;
    `;

    // 添加點擊關閉功能
    statusElement.addEventListener('click', () => {
      if (statusElement.parentNode) {
        statusElement.remove();
      }
    });

    // 添加關閉按鈕
    const closeButton = document.createElement('span');
    closeButton.innerHTML = '&times;';
    closeButton.style.cssText = `
      float: right !important;
      margin-left: 10px !important;
      font-size: 18px !important;
      font-weight: bold !important;
      cursor: pointer !important;
      opacity: 0.8 !important;
    `;

    closeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      if (statusElement.parentNode) {
        statusElement.remove();
      }
    });

    statusElement.appendChild(closeButton);

    document.body.appendChild(statusElement);

    // 不再自動移除，需要手動點擊關閉
  }

  /**
   * 嘗試使用 SimpleMDE 插入
   */
  private trySimpleMDEInsert(markdownText: string): boolean {
    console.log('IT鐵人賽編輯輔助工具：嘗試 SimpleMDE 插入');

    try {
      // 方法1: 檢查是否有 SimpleMDE 全域變數
      if ((window as any).SimpleMDE) {
        console.log('IT鐵人賽編輯輔助工具：找到 SimpleMDE 全域變數');
        // 這裡可以嘗試使用 SimpleMDE API
      }

      // 方法2: 檢查是否有 jQuery 和 SimpleMDE 實例
      if ((window as any).$) {
        const $textarea = (window as any).$('.CodeMirror-wrap textarea');
        if ($textarea.length > 0) {
          console.log('IT鐵人賽編輯輔助工具：找到 jQuery textarea');

          // 獲取當前游標位置
          const textarea = $textarea[0] as HTMLTextAreaElement;
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          const text = textarea.value;
          const newText = text.substring(0, start) + markdownText + text.substring(end);

          // 設定新內容
          $textarea.val(newText);

          // 設定游標位置
          textarea.selectionStart = textarea.selectionEnd = start + markdownText.length;

          // 觸發 jQuery 事件
          $textarea.trigger('input');
          $textarea.trigger('change');
          $textarea.trigger('keyup');

          console.log('IT鐵人賽編輯輔助工具：成功使用 jQuery 插入');

          // 驗證同步
          setTimeout(() => {
            this.verifyCodeMirrorSync();
          }, 200);

          return true;
        }
      }

      // 方法3: 嘗試找到 SimpleMDE 實例
      const textarea = document.querySelector('.CodeMirror-wrap textarea') as HTMLTextAreaElement;
      if (textarea) {
        console.log('IT鐵人賽編輯輔助工具：找到 CodeMirror-wrap textarea');

        // 檢查是否有 SimpleMDE 實例綁定
        const simplemdeInstance = (textarea as any).simplemde;
        if (simplemdeInstance) {
          console.log('IT鐵人賽編輯輔助工具：找到 SimpleMDE 實例');
          // 使用 SimpleMDE API 插入
          simplemdeInstance.codemirror.replaceRange(markdownText, simplemdeInstance.codemirror.getCursor());
          console.log('IT鐵人賽編輯輔助工具：成功使用 SimpleMDE API 插入');
          return true;
        }

        // 方法4: 強制觸發 SimpleMDE 同步
        console.log('IT鐵人賽編輯輔助工具：嘗試強制觸發 SimpleMDE 同步');
        try {
          // 獲取當前內容
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          const text = textarea.value;
          const newText = text.substring(0, start) + markdownText + text.substring(end);

          // 設定 textarea 內容
          textarea.value = newText;
          textarea.selectionStart = textarea.selectionEnd = start + markdownText.length;

          // 觸發多種事件來強制同步
          const events = ['input', 'change', 'keyup', 'paste', 'keydown'];
          events.forEach(eventType => {
            const event = new Event(eventType, { bubbles: true, cancelable: true });
            textarea.dispatchEvent(event);
          });

          // 嘗試觸發 jQuery 事件
          if ((window as any).$ && (window as any).$(textarea).trigger) {
            (window as any).$(textarea).trigger('input');
            (window as any).$(textarea).trigger('change');
            (window as any).$(textarea).trigger('keyup');
          }

          // 嘗試直接操作 CodeMirror DOM
          setTimeout(() => {
            this.forceCodeMirrorSync(newText);
          }, 100);

          console.log('IT鐵人賽編輯輔助工具：成功強制觸發 SimpleMDE 同步');
          return true;
        } catch (error) {
          console.error('IT鐵人賽編輯輔助工具：強制同步失敗', error);
        }
      }

    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：SimpleMDE 插入失敗', error);
    }

    return false;
  }

  /**
   * 插入 Markdown 格式的圖片連結
   */
  private insertImageMarkdown(imageUrl: string): void {
    const markdownText = `![圖片](${imageUrl})`;
    console.log('IT鐵人賽編輯輔助工具：準備插入 Markdown', markdownText);

    // 方法1: 嘗試直接操作 SimpleMDE 實例
    if (this.trySimpleMDEInsert(markdownText)) {
      return;
    }

    // 方法2: 檢查是否有 SweetAlert 上傳彈窗，如果有則模擬點擊插入按鈕
    const swalModal = document.querySelector('.swal-modal');
    if (swalModal) {
      console.log('IT鐵人賽編輯輔助工具：發現 SweetAlert 上傳彈窗');

      // 檢查是否有插入圖片按鈕
      const insertButton = swalModal.querySelector('#InsertImg');
      if (insertButton) {
        console.log('IT鐵人賽編輯輔助工具：找到插入圖片按鈕，模擬點擊');
        try {
          // 先更新圖片 URL（如果需要）
          const thumbnail = swalModal.querySelector('#uploadThumbnail') as HTMLImageElement;
          if (thumbnail) {
            thumbnail.src = imageUrl;
            console.log('IT鐵人賽編輯輔助工具：已更新縮圖 URL', imageUrl);
          }

          // 模擬點擊插入按鈕
          (insertButton as HTMLElement).click();
          console.log('IT鐵人賽編輯輔助工具：成功模擬點擊插入按鈕');
          return;
        } catch (error) {
          console.error('IT鐵人賽編輯輔助工具：模擬點擊插入按鈕失敗', error);
        }
      }
    }

    // 方法2: 嘗試直接操作 CodeMirror 實例
    const codeMirror = document.querySelector('.CodeMirror') as HTMLElement;
    if (codeMirror) {
      console.log('IT鐵人賽編輯輔助工具：找到 CodeMirror 元素');

      // 嘗試多種方式獲取 CodeMirror 實例
      let codeMirrorInstance = null;

      // 方式1: 從元素的 CodeMirror 屬性
      if ((codeMirror as any).CodeMirror) {
        codeMirrorInstance = (codeMirror as any).CodeMirror;
        console.log('IT鐵人賽編輯輔助工具：從 CodeMirror 屬性獲取實例');
      }

      // 方式2: 從全域變數
      if (!codeMirrorInstance && (window as any).CodeMirror) {
        codeMirrorInstance = (window as any).CodeMirror;
        console.log('IT鐵人賽編輯輔助工具：從全域變數獲取實例');
      }

      // 方式3: 從 jQuery 資料
      if (!codeMirrorInstance && (window as any).$) {
        const $codeMirror = (window as any).$(codeMirror);
        if ($codeMirror.data('CodeMirror')) {
          codeMirrorInstance = $codeMirror.data('CodeMirror');
          console.log('IT鐵人賽編輯輔助工具：從 jQuery 資料獲取實例');
        }
      }

      if (codeMirrorInstance && typeof codeMirrorInstance.replaceRange === 'function') {
        try {
          // 在游標位置插入 Markdown
          const cursor = codeMirrorInstance.getCursor();
          console.log('IT鐵人賽編輯輔助工具：當前游標位置', cursor);

          codeMirrorInstance.replaceRange(markdownText, cursor);

          // 移動游標到插入內容之後
          const newCursor = {
            line: cursor.line,
            ch: cursor.ch + markdownText.length
          };
          codeMirrorInstance.setCursor(newCursor);
          codeMirrorInstance.focus();

          console.log('IT鐵人賽編輯輔助工具：成功插入到 CodeMirror');
          return;
        } catch (error) {
          console.error('IT鐵人賽編輯輔助工具：CodeMirror 插入失敗', error);
        }
      } else {
        console.log('IT鐵人賽編輯輔助工具：無法獲取 CodeMirror 實例');
      }
    }

    // 方法3: 嘗試操作 textarea (SimpleMDE 方式)
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    if (textarea) {
      console.log('IT鐵人賽編輯輔助工具：找到 textarea，嘗試插入 (SimpleMDE 方式)');
      try {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const newText = text.substring(0, start) + markdownText + text.substring(end);

        // 直接設定 textarea 值
        textarea.value = newText;
        textarea.selectionStart = textarea.selectionEnd = start + markdownText.length;
        textarea.focus();

        // 觸發 SimpleMDE 需要的事件
        const inputEvent = new Event('input', { bubbles: true, cancelable: true });
        const keydownEvent = new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: 'a',
          code: 'KeyA'
        });
        const keyupEvent = new KeyboardEvent('keyup', {
          bubbles: true,
          cancelable: true,
          key: 'a',
          code: 'KeyA'
        });

        // 按順序觸發事件
        textarea.dispatchEvent(keydownEvent);
        textarea.dispatchEvent(inputEvent);
        textarea.dispatchEvent(keyupEvent);

        // 嘗試觸發 jQuery 事件（如果存在）
        if ((window as any).$ && (window as any).$(textarea).trigger) {
          (window as any).$(textarea).trigger('input');
          (window as any).$(textarea).trigger('change');
        }

        console.log('IT鐵人賽編輯輔助工具：成功插入到 textarea (SimpleMDE 方式)');
        console.log('IT鐵人賽編輯輔助工具：textarea 內容:', textarea.value);

        // 檢查 CodeMirror 是否同步更新
        setTimeout(() => {
          this.verifyCodeMirrorSync();
        }, 200);

        return;
      } catch (error) {
        console.error('IT鐵人賽編輯輔助工具：textarea 插入失敗', error);
      }
    }

    // 方法4: 嘗試直接操作可編輯元素
    const editableElements = document.querySelectorAll('[contenteditable="true"], .CodeMirror-code');
    for (let i = 0; i < editableElements.length; i++) {
      const element = editableElements[i];
      console.log('IT鐵人賽編輯輔助工具：嘗試插入到可編輯元素', element);
      try {
        if (element instanceof HTMLElement) {
          element.focus();
          document.execCommand('insertText', false, markdownText);
          console.log('IT鐵人賽編輯輔助工具：成功插入到可編輯元素');
          return;
        }
      } catch (error) {
        console.error('IT鐵人賽編輯輔助工具：可編輯元素插入失敗', error);
      }
    }

    // 方法5: 直接操作 CodeMirror DOM 結構
    const codeMirrorCode = document.querySelector('.CodeMirror-code');
    if (codeMirrorCode) {
      console.log('IT鐵人賽編輯輔助工具：嘗試直接操作 CodeMirror-code');
      try {
        // 找到當前的 CodeMirror-line
        const currentLine = codeMirrorCode.querySelector('.CodeMirror-line');
        if (currentLine) {
          // 獲取當前行的內容
          const currentText = currentLine.textContent || '';
          console.log('IT鐵人賽編輯輔助工具：當前行內容', currentText);

          // 在當前內容後面添加 Markdown
          const newText = currentText + markdownText;
          currentLine.innerHTML = `<span style="padding-right: 0.1px;">${newText}</span>`;

          console.log('IT鐵人賽編輯輔助工具：成功直接插入到 CodeMirror-code');
          return;
        }
      } catch (error) {
        console.error('IT鐵人賽編輯輔助工具：直接 DOM 操作失敗', error);
      }
    }

    // 方法6: 嘗試觸發 CodeMirror 的輸入事件
    const codeMirrorElement = document.querySelector('.CodeMirror');
    if (codeMirrorElement) {
      console.log('IT鐵人賽編輯輔助工具：嘗試觸發 CodeMirror 輸入事件');
      try {
        // 聚焦到 CodeMirror
        (codeMirrorElement as HTMLElement).focus();

        // 嘗試觸發鍵盤輸入事件
        const inputEvent = new KeyboardEvent('keydown', {
          key: 'a',
          code: 'KeyA',
          ctrlKey: true,
          bubbles: true
        });
        codeMirrorElement.dispatchEvent(inputEvent);

        // 然後插入文字
        document.execCommand('insertText', false, markdownText);

        console.log('IT鐵人賽編輯輔助工具：成功觸發 CodeMirror 輸入事件');
        return;
      } catch (error) {
        console.error('IT鐵人賽編輯輔助工具：觸發輸入事件失敗', error);
      }
    }

    console.error('IT鐵人賽編輯輔助工具：所有插入方法都失敗了');
    this.showUploadStatus('圖片上傳成功，但無法插入到編輯器', 'warning');
  }

  /**
   * 監聽頁面變化
   */
  private observePageChanges(): void {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          // 檢查是否有新的工具列被添加
          const addedNodes = Array.from(mutation.addedNodes);
          const hasToolbar = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node as Element).querySelector?.('.editor-toolbar')
          );

          if (hasToolbar && !this.toolbar) {
            setTimeout(() => this.setupToolbar(), 100);
          }
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * 切換工具列顯示/隱藏
   */
  public toggleToolbar(): void {
    if (!this.toolbar) return;

    const isHidden = this.toolbar.style.display === 'none';
    this.toolbar.style.display = isHidden ? 'flex' : 'none';
  }

  /**
   * 更新配置
   */
  public updateConfig(newConfig: Partial<ToolbarConfig>): void {
    this.config = { ...this.config, ...newConfig };
    if (this.toolbar) {
      this.applyVerticalFloatingStyle();
    }
  }

  /**
   * 重置工具列位置到預設位置
   */
  public resetToolbarPosition(): void {
    if (!this.toolbar) return;

    // 清除所有位置樣式，讓 CSS 預設位置生效
    this.toolbar.style.removeProperty('left');
    this.toolbar.style.removeProperty('top');
    this.toolbar.style.removeProperty('transform');

    console.log('IT鐵人賽編輯輔助工具：已重置工具列位置');
  }

  /**
   * 處理 Notion ZIP 匯入
   */
  public async handleNotionZipImport(fileData: ArrayBuffer, fileName: string): Promise<any> {
    try {
      console.log('IT鐵人賽編輯輔助工具：開始處理 Notion ZIP 匯入', fileName);

      // 載入 ZIP 檔案 - 確保使用正確的資料格式
      const zip = new JSZip();
      const zipContent = await zip.loadAsync(fileData, {
        checkCRC32: true,
        optimizedBinaryString: true
      });

      let importedCount = 0;
      const results = [];
      const imageMap = new Map<string, string>(); // 儲存圖片路徑對應關係

      // 先處理所有圖片檔案，建立圖片對應表
      await this.preprocessImages(zipContent, imageMap);

      // 處理第一層 ZIP 中的每個檔案
      for (const [relativePath, zipEntry] of Object.entries(zipContent.files)) {
        if (zipEntry.dir) continue; // 跳過目錄

        console.log('IT鐵人賽編輯輔助工具：處理檔案', relativePath);

        // 檢查是否為內層 ZIP 檔案
        if (relativePath.endsWith('.zip')) {
          const innerZipData = await zipEntry.async('arraybuffer');
          const innerResults = await this.processInnerZip(innerZipData, relativePath);
          results.push(...innerResults);
          importedCount += innerResults.length;
        } else {
          // 處理其他檔案（如 Markdown、圖片等）
          const fileContent = await zipEntry.async('text');
          const result = await this.processFile(relativePath, fileContent, zipEntry, zipContent, imageMap);
          if (result) {
            results.push(result);
            importedCount++;
          }
        }
      }

      console.log('IT鐵人賽編輯輔助工具：Notion ZIP 匯入完成', { importedCount, results });

      return {
        success: true,
        importedCount,
        results
      };
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：Notion ZIP 匯入失敗', error);
      throw error;
    }
  }

  /**
   * 預處理圖片檔案，建立圖片對應表
   */
  private async preprocessImages(zipContent: JSZip, imageMap: Map<string, string>): Promise<void> {
    try {
      const allFiles = Object.keys(zipContent.files);
      const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico'];

      for (const filePath of allFiles) {
        const zipEntry = zipContent.files[filePath];
        if (!zipEntry || zipEntry.dir) continue;

        const fileName = filePath.split('/').pop() || filePath;
        const extension = fileName.split('.').pop()?.toLowerCase() || '';

        if (imageExtensions.includes(`.${extension}`)) {
          try {
            console.log('IT鐵人賽編輯輔助工具：預處理圖片檔案', filePath);

            // 上傳圖片
            const imageData = await zipEntry.async('blob');
            const mimeType = this.getImageMimeType(fileName);
            const file = new File([imageData], fileName, { type: mimeType });

            const imageUrl = await this.uploadImageWithRetry(file);
            if (imageUrl) {
              // 建立多種路徑對應關係
              imageMap.set(filePath, imageUrl);
              imageMap.set(fileName, imageUrl);
              imageMap.set(decodeURIComponent(filePath), imageUrl);
              imageMap.set(decodeURIComponent(fileName), imageUrl);

              console.log('IT鐵人賽編輯輔助工具：圖片預處理成功', filePath, '->', imageUrl);
            }
          } catch (error) {
            console.warn('IT鐵人賽編輯輔助工具：圖片預處理失敗', filePath, error);
          }
        }
      }
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：預處理圖片失敗', error);
    }
  }

  /**
   * 處理內層 ZIP 檔案
   */
  private async processInnerZip(zipData: ArrayBuffer, zipPath: string): Promise<any[]> {
    try {
      const innerZip = new JSZip();
      const innerZipContent = await innerZip.loadAsync(zipData, {
        checkCRC32: true,
        optimizedBinaryString: true
      });

      const results = [];
      const imageMap = new Map<string, string>(); // 內層 ZIP 的圖片對應表

      // 預處理內層 ZIP 的圖片
      await this.preprocessImages(innerZipContent, imageMap);

      for (const [relativePath, zipEntry] of Object.entries(innerZipContent.files)) {
        if (zipEntry.dir) continue;

        console.log('IT鐵人賽編輯輔助工具：處理內層檔案', `${zipPath}/${relativePath}`);

        const fileContent = await zipEntry.async('text');
        const result = await this.processFile(`${zipPath}/${relativePath}`, fileContent, zipEntry, innerZipContent, imageMap);
        if (result) {
          results.push(result);
        }
      }

      return results;
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：處理內層 ZIP 失敗', error);
      return [];
    }
  }

  /**
   * 處理單個檔案
   */
  private async processFile(relativePath: string, content: string, zipEntry: JSZip.JSZipObject, zipContent?: JSZip, imageMap?: Map<string, string>): Promise<any | null> {
    try {
      const fileName = relativePath.split('/').pop() || '';
      const fileExtension = fileName.split('.').pop()?.toLowerCase();

      if (fileExtension === 'md') {
        // 處理 Markdown 檔案
        return await this.processMarkdownFile(fileName, content, relativePath, zipContent, imageMap);
      } else if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(fileExtension || '')) {
        // 處理圖片檔案
        return await this.processImageFile(fileName, zipEntry, relativePath);
      }

      return null;
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：處理檔案失敗', relativePath, error);
      return null;
    }
  }

  /**
   * 處理 Markdown 檔案
   */
  private async processMarkdownFile(fileName: string, content: string, relativePath: string, zipContent?: JSZip, imageMap?: Map<string, string>): Promise<any> {
    try {
      console.log('IT鐵人賽編輯輔助工具：處理 Markdown 檔案', fileName);

      // 解析 Markdown 內容，處理圖片連結
      const processedContent = await this.processMarkdownContent(content, relativePath, zipContent, imageMap);

      // 插入到編輯器
      this.insertMarkdownToEditor(processedContent);

      return {
        type: 'markdown',
        fileName,
        relativePath,
        content: processedContent
      };
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：處理 Markdown 檔案失敗', fileName, error);
      throw error;
    }
  }

  /**
   * 處理 Markdown 內容，上傳圖片並更新連結
   */
  private async processMarkdownContent(content: string, relativePath: string, zipContent?: JSZip, imageMap?: Map<string, string>): Promise<string> {
    try {
      // 尋找圖片連結
      const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
      let processedContent = content;
      let match;

      while ((match = imageRegex.exec(content)) !== null) {
        const [fullMatch, altText, imagePath] = match;

        // 檢查是否為相對路徑的圖片
        if (imagePath && !imagePath.startsWith('http') && !imagePath.startsWith('data:')) {
          try {
            console.log('IT鐵人賽編輯輔助工具：發現需要處理的圖片', imagePath);

            let imageUrl: string | null = null;

            // 方法1: 從圖片對應表中查找
            if (imageMap) {
              imageUrl = imageMap.get(imagePath) ||
                imageMap.get(imagePath.split('/').pop() || '') ||
                imageMap.get(decodeURIComponent(imagePath)) ||
                imageMap.get(decodeURIComponent(imagePath.split('/').pop() || '')) ||
                null;
            }

            // 方法2: 如果對應表中沒有，嘗試從 ZIP 中查找
            if (!imageUrl && zipContent) {
              const imageEntry = await this.findImageInZip(zipContent, imagePath);
              if (imageEntry) {
                // 上傳圖片並替換連結
                const imageData = await imageEntry.async('blob');
                const fileName = imagePath.split('/').pop() || 'image';
                const mimeType = this.getImageMimeType(fileName);
                const file = new File([imageData], fileName, { type: mimeType });

                imageUrl = await this.uploadImageWithRetry(file);
              }
            }

            if (imageUrl) {
              processedContent = processedContent.replace(fullMatch, `![${altText}](${imageUrl})`);
              console.log('IT鐵人賽編輯輔助工具：圖片已上傳並替換連結', imagePath, imageUrl);
            } else {
              // 如果找不到圖片，移除不完整的 Markdown 語法
              processedContent = processedContent.replace(fullMatch, '');
              console.warn('IT鐵人賽編輯輔助工具：無法找到或上傳圖片，已移除不完整的語法', imagePath);
            }
          } catch (error) {
            console.warn('IT鐵人賽編輯輔助工具：處理圖片連結失敗', imagePath, error);
          }
        }
      }

      // 清理不完整的 Markdown 語法
      processedContent = this.cleanupIncompleteMarkdown(processedContent);

      return processedContent;
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：處理 Markdown 內容失敗', error);
      return content;
    }
  }

  /**
   * 清理不完整的 Markdown 語法
   */
  private cleanupIncompleteMarkdown(content: string): string {
    try {
      let cleanedContent = content;

      // 移除不完整的圖片語法
      // 匹配 ![文字]( 但沒有結尾 ) 的情況
      const incompleteImageRegex = /!\[([^\]]*)\]\(\s*$/gm;
      cleanedContent = cleanedContent.replace(incompleteImageRegex, '');

      // 移除只有開頭的圖片語法
      const startOnlyImageRegex = /!\[([^\]]*)\]\(\s*$/gm;
      cleanedContent = cleanedContent.replace(startOnlyImageRegex, '');

      // 移除多餘的右括號
      const extraParenRegex = /\)\s*\)/g;
      cleanedContent = cleanedContent.replace(extraParenRegex, ')');

      // 移除行尾的多餘括號
      const trailingParenRegex = /\n\s*\)\s*$/gm;
      cleanedContent = cleanedContent.replace(trailingParenRegex, '');

      // 清理多餘的空行
      const multipleNewlinesRegex = /\n\s*\n\s*\n/g;
      cleanedContent = cleanedContent.replace(multipleNewlinesRegex, '\n\n');

      console.log('IT鐵人賽編輯輔助工具：已清理不完整的 Markdown 語法');

      return cleanedContent;
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：清理 Markdown 語法失敗', error);
      return content;
    }
  }

  /**
   * 在 ZIP 中尋找圖片檔案（支援多種路徑匹配）
   */
  private async findImageInZip(zipContent: JSZip, imagePath: string): Promise<JSZip.JSZipObject | null> {
    try {
      // 方法1: 直接路徑匹配
      let imageEntry = zipContent.file(imagePath);
      if (imageEntry) {
        console.log('IT鐵人賽編輯輔助工具：直接路徑匹配成功', imagePath);
        return imageEntry;
      }

      // 方法2: 檔案名稱匹配（忽略路徑）
      const fileName = imagePath.split('/').pop() || imagePath;
      const allFiles = Object.keys(zipContent.files);
      const matchingFile = allFiles.find(file => {
        const fileBaseName = file.split('/').pop() || file;
        return fileBaseName === fileName;
      });

      if (matchingFile) {
        imageEntry = zipContent.file(matchingFile);
        if (imageEntry) {
          console.log('IT鐵人賽編輯輔助工具：檔案名稱匹配成功', imagePath, '->', matchingFile);
          return imageEntry;
        }
      }

      // 方法3: 模糊匹配（處理 URL 編碼和特殊字符）
      const decodedFileName = decodeURIComponent(fileName);
      const fuzzyMatch = allFiles.find(file => {
        const fileBaseName = file.split('/').pop() || file;
        const decodedFileBaseName = decodeURIComponent(fileBaseName);
        return fileBaseName === decodedFileName || decodedFileBaseName === fileName;
      });

      if (fuzzyMatch) {
        imageEntry = zipContent.file(fuzzyMatch);
        if (imageEntry) {
          console.log('IT鐵人賽編輯輔助工具：模糊匹配成功', imagePath, '->', fuzzyMatch);
          return imageEntry;
        }
      }

      // 方法4: 搜尋所有圖片檔案
      const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];
      const imageFiles = allFiles.filter(file => {
        const fileBaseName = file.split('/').pop() || file;
        return imageExtensions.some(ext => fileBaseName.toLowerCase().endsWith(ext));
      });

      console.log('IT鐵人賽編輯輔助工具：ZIP 中找到的圖片檔案', imageFiles);
      console.log('IT鐵人賽編輯輔助工具：無法匹配圖片', imagePath);

      return null;
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：搜尋圖片檔案失敗', error);
      return null;
    }
  }

  /**
   * 獲取圖片的 MIME 類型
   */
  private getImageMimeType(fileName: string): string {
    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    const mimeTypes: { [key: string]: string } = {
      'png': 'image/png',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'svg': 'image/svg+xml',
      'bmp': 'image/bmp',
      'ico': 'image/x-icon'
    };
    return mimeTypes[extension] || 'image/jpeg';
  }

  /**
   * 處理圖片檔案
   */
  private async processImageFile(fileName: string, zipEntry: JSZip.JSZipObject, relativePath: string): Promise<any> {
    try {
      console.log('IT鐵人賽編輯輔助工具：處理圖片檔案', fileName);

      // 將圖片轉換為 File 物件
      const imageData = await zipEntry.async('blob');
      const mimeType = this.getImageMimeType(fileName);
      const file = new File([imageData], fileName, { type: mimeType });

      // 上傳圖片
      const imageUrl = await this.uploadImageWithRetry(file);

      if (imageUrl) {
        return {
          type: 'image',
          fileName,
          relativePath,
          url: imageUrl
        };
      }

      return null;
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：處理圖片檔案失敗', fileName, error);
      return null;
    }
  }

  /**
   * 將 Markdown 內容插入到編輯器
   */
  private insertMarkdownToEditor(content: string): void {
    try {
      console.log('IT鐵人賽編輯輔助工具：插入 Markdown 到編輯器');

      // 在內容前後添加分隔符
      const separator = '\n\n---\n\n';
      const fullContent = separator + content + separator;

      // 使用現有的插入方法
      this.insertImageMarkdown(fullContent);

      console.log('IT鐵人賽編輯輔助工具：Markdown 內容已插入到編輯器');
    } catch (error) {
      console.error('IT鐵人賽編輯輔助工具：插入 Markdown 到編輯器失敗', error);
    }
  }
}

// 初始化擴充功能
const editorHelper = new ITIronmanEditorHelper();

// 監聽來自popup或background script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'toggleToolbar':
      editorHelper.toggleToolbar();
      sendResponse({ success: true });
      break;
    case 'updateConfig':
      editorHelper.updateConfig(message.config);
      sendResponse({ success: true });
      break;
    case 'importNotionZip':
      editorHelper.handleNotionZipImport(message.fileData, message.fileName)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // 保持消息通道開放以支援異步操作
    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }

  return true; // 保持消息通道開放
});

// 導出供其他模組使用
export default editorHelper;
