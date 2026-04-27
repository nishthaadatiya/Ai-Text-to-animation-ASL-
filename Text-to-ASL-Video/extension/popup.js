// Popup script for ASL Translator extension
class ASLPopup {
  constructor() {
    this.elements = {};
    this.init();
  }

  init() {
    this.cacheElements();
    this.bindEvents();
    this.loadInitialData();
  }

  cacheElements() {
    this.elements = {
      // Input elements
      quickTranslateInput: document.getElementById('quick-translate-input'),
      translateBtn: document.getElementById('translate-btn'),
      apiKeyInput: document.getElementById('api-key-input'),
      saveApiKeyBtn: document.getElementById('save-api-key'),
      
      // Display elements
      translationHistory: document.getElementById('translation-history'),
      statusMessage: document.getElementById('status-message'),
      
      // Buttons
      clearHistoryBtn: document.getElementById('clear-history'),
      closeModalBtn: document.getElementById('close-modal'),
      
      // Modal
      translationModal: document.getElementById('translation-modal'),
      modalContent: document.getElementById('modal-content'),
      
      // Links
      helpLink: document.getElementById('help-link'),
      feedbackLink: document.getElementById('feedback-link')
    };
  }

  bindEvents() {
    // Translation events
    this.elements.translateBtn.addEventListener('click', this.handleTranslate.bind(this));
    this.elements.quickTranslateInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && e.ctrlKey) {
        this.handleTranslate();
      }
    });

    // API key events
    this.elements.saveApiKeyBtn.addEventListener('click', this.handleSaveApiKey.bind(this));

    // History events
    this.elements.clearHistoryBtn.addEventListener('click', this.handleClearHistory.bind(this));

    // Modal events
    this.elements.closeModalBtn.addEventListener('click', this.closeModal.bind(this));
    this.elements.translationModal.addEventListener('click', (e) => {
      if (e.target === this.elements.translationModal) {
        this.closeModal();
      }
    });

    // Link events
    this.elements.helpLink.addEventListener('click', this.handleHelp.bind(this));
    this.elements.feedbackLink.addEventListener('click', this.handleFeedback.bind(this));
  }

  async loadInitialData() {
    try {
      // Load API key
      const apiKeyResponse = await this.sendMessage({ action: 'getApiKey' });
      if (apiKeyResponse.success) {
        this.elements.apiKeyInput.value = apiKeyResponse.apiKey || '';
      }

      // Load translation history
      await this.loadTranslationHistory();
    } catch (error) {
      console.error('Failed to load initial data:', error);
      this.showStatus('Failed to load settings', 'error');
    }
  }

  async handleTranslate() {
    const text = this.elements.quickTranslateInput.value.trim();
    
    if (!text) {
      this.showStatus('Please enter text to translate', 'warning');
      return;
    }

    this.showStatus('Translating...', 'info');
    this.elements.translateBtn.disabled = true;

    try {
      const response = await this.sendMessage({
        action: 'translateText',
        text: text
      });

      if (response.success) {
        this.showTranslationResult(text, response.data);
        this.elements.quickTranslateInput.value = '';
        this.showStatus('Translation completed', 'success');
      } else {
        this.showStatus('Translation failed: ' + (response.error || 'Unknown error'), 'error');
      }
    } catch (error) {
      console.error('Translation error:', error);
      this.showStatus('Translation failed. Please try again.', 'error');
    } finally {
      this.elements.translateBtn.disabled = false;
    }
  }

  async handleSaveApiKey() {
    const apiKey = this.elements.apiKeyInput.value.trim();
    
    if (!apiKey) {
      this.showStatus('Please enter an API key', 'warning');
      return;
    }

    try {
      const response = await this.sendMessage({
        action: 'saveApiKey',
        apiKey: apiKey
      });

      if (response.success) {
        this.showStatus('API key saved successfully', 'success');
      } else {
        this.showStatus('Failed to save API key', 'error');
      }
    } catch (error) {
      console.error('Save API key error:', error);
      this.showStatus('Failed to save API key', 'error');
    }
  }

  async loadTranslationHistory() {
    try {
      const response = await this.sendMessage({ action: 'getTranslationHistory' });
      
      if (response.success) {
        this.renderTranslationHistory(response.history);
      } else {
        this.elements.translationHistory.innerHTML = '<div class="error">Failed to load history</div>';
      }
    } catch (error) {
      console.error('Load history error:', error);
      this.elements.translationHistory.innerHTML = '<div class="error">Failed to load history</div>';
    }
  }

  renderTranslationHistory(history) {
    if (!history || history.length === 0) {
      this.elements.translationHistory.innerHTML = '<div class="empty-state">No translations yet</div>';
      return;
    }

    const historyHTML = history.slice(0, 5).map(item => `
      <div class="history-item" data-text="${this.escapeHtml(item.text || '')}">
        <div class="history-text">${this.escapeHtml(item.text || '')}</div>
        <div class="history-gloss">${this.escapeHtml(item.gloss || '')}</div>
        <div class="history-time">${this.formatTime(item.timestamp)}</div>
      </div>
    `).join('');

    this.elements.translationHistory.innerHTML = historyHTML;

    // Add click handlers to history items
    this.elements.translationHistory.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', () => {
        const text = item.dataset.text;
        this.elements.quickTranslateInput.value = text;
        this.handleTranslate();
      });
    });
  }

  async handleClearHistory() {
    if (confirm('Are you sure you want to clear all translation history?')) {
      try {
        await chrome.storage.local.remove(['translation_history']);
        this.loadTranslationHistory();
        this.showStatus('History cleared', 'success');
      } catch (error) {
        console.error('Clear history error:', error);
        this.showStatus('Failed to clear history', 'error');
      }
    }
  }

  showTranslationResult(originalText, translationData) {
    const modalContent = `
      <div class="translation-result">
        <div class="original-text">
          <strong>Original:</strong>
          <p>"${this.escapeHtml(originalText)}"</p>
        </div>
        
        <div class="asl-gloss">
          <strong>ASL Gloss:</strong>
          <p>${this.escapeHtml(translationData.gloss || 'Translation not available')}</p>
        </div>
        
        ${translationData.videoUrl ? `
          <div class="video-section">
            <strong>Sign Video:</strong>
            <video controls class="asl-video">
              <source src="${this.escapeHtml(translationData.videoUrl)}" type="video/mp4">
              Your browser does not support the video tag.
            </video>
          </div>
        ` : ''}
        
        ${translationData.gifUrl ? `
          <div class="gif-section">
            <strong>Sign GIF:</strong>
            <img src="${this.escapeHtml(translationData.gifUrl)}" alt="ASL Sign" class="asl-gif">
          </div>
        ` : ''}
        
        ${translationData.note ? `
          <div class="translation-note">
            <em>${this.escapeHtml(translationData.note)}</em>
          </div>
        ` : ''}
      </div>
    `;

    this.elements.modalContent.innerHTML = modalContent;
    this.elements.translationModal.style.display = 'flex';
  }

  closeModal() {
    this.elements.translationModal.style.display = 'none';
  }

  showStatus(message, type = 'info') {
    this.elements.statusMessage.textContent = message;
    this.elements.statusMessage.className = `status-message status-${type}`;
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      this.elements.statusMessage.textContent = '';
      this.elements.statusMessage.className = 'status-message';
    }, 3000);
  }

  handleHelp() {
    // Open help page or show help modal
    chrome.tabs.create({ url: 'https://github.com/your-repo/asl-translator#readme' });
  }

  handleFeedback() {
    // Open feedback form or email
    chrome.tabs.create({ url: 'mailto:feedback@example.com?subject=ASL%20Translator%20Feedback' });
  }

  sendMessage(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  formatTime(timestamp) {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new ASLPopup();
}); 