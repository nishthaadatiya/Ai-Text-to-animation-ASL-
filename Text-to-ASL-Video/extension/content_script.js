// Content script for ASL Translator extension
class ASLTranslator {
  constructor() {
    this.floatingButton = null;
    this.selectedText = '';
    this.isButtonVisible = false;
    this.lastSelectionRect = null; // Store position of the last text selection
    this.currentPopup = null;

    this.init();
  }

  init() {
    // Listen for text selection
    document.addEventListener('mouseup', this.handleTextSelection.bind(this));
    document.addEventListener('keyup', this.handleTextSelection.bind(this));
    
    // Listen for clicks outside to hide button
    document.addEventListener('click', this.handleClickOutside.bind(this));
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));

    // Add context menu for ASL translation
    this.createContextMenu();
  }

  createContextMenu() {
    // This will be handled by background script
    console.log('ASL LOG: Content script initialized for ASL translations');
  }

  handleTextSelection(event) {
    const selection = window.getSelection();
    
    // Store selection rect if there is a selection
    if (selection.rangeCount > 0 && selection.toString().trim()) {
      this.lastSelectionRect = selection.getRangeAt(0).getBoundingClientRect();
    }

    const selectedText = selection.toString().trim();

    // Remove existing button if no text is selected
    if (!selectedText) {
      this.hideFloatingButton();
      return;
    }

    // Only show button if there's meaningful text (more than 2 characters)
    if (selectedText.length > 2) {
      this.selectedText = selectedText;
      this.showFloatingButton(event);
    }
  }

  showFloatingButton(event) {
    // Remove existing button if present
    this.hideFloatingButton();

    // Create floating button
    this.floatingButton = document.createElement('div');
    this.floatingButton.id = 'asl-translate-button';
    this.floatingButton.innerHTML = `
      <button class="asl-translate-btn">
        <span class="asl-icon">🤟</span>
        ASL
      </button>
    `;

    // Position the button near the selection
    const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
    this.floatingButton.style.position = 'fixed';
    this.floatingButton.style.left = `${rect.left}px`;
    this.floatingButton.style.top = `${rect.bottom + 5}px`;
    this.floatingButton.style.zIndex = '10000';

    // Add click handler
    this.floatingButton.querySelector('.asl-translate-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      console.log('ASL LOG: Floating button clicked.');
      this.translateText();
    });

    // Add to page
    document.body.appendChild(this.floatingButton);
    this.isButtonVisible = true;
  }

  hideFloatingButton() {
    if (this.floatingButton && this.isButtonVisible) {
      this.floatingButton.remove();
      this.floatingButton = null;
      this.isButtonVisible = false;
    }
  }

  handleClickOutside(event) {
    if (this.floatingButton && !this.floatingButton.contains(event.target)) {
      this.hideFloatingButton();
    }
  }

  async translateText() {
    console.log(`ASL LOG: translateText() called with: "${this.selectedText}"`);
    if (!this.selectedText) {
      console.log('ASL LOG: No selected text, exiting.');
      return;
    }

    try {
      console.log('ASL LOG: Sending message to background script...');
      // Send message to background script to handle API call
      const response = await chrome.runtime.sendMessage({
        action: 'translateText',
        text: this.selectedText
      });

      console.log('ASL LOG: Received translation response:', response);
      
      if (response.success) {
        this.showTranslationPopup(response.data);
      } else {
        this.showError((response && response.error) || 'Translation failed. Please try again.');
      }
    } catch (error) {
      console.error('Translation error:', error);
      this.showError('Translation failed. Please try again.');
    }
  }

  showTranslationPopup(translationData) {
    // Remove any existing popup first to avoid duplicates
    this.closeCurrentPopup();

    // Create popup container
    const popup = document.createElement('div');
    popup.id = 'asl-translation-popup';
    
    // Load ASL demo video
    const demoVideoUrl = chrome.runtime.getURL('downloads/tmp.gif');
    console.log('ASL LOG: Loading ASL demonstration:', demoVideoUrl);
    
    const videoContent = `
      <div class="asl-video-section">
        <div class="asl-video-grid">
          <div class="asl-video-item">
            <div class="asl-video-header">
              <span class="asl-video-phrase">ASL Demonstration</span>
              <span class="asl-similarity">✓</span>
            </div>
            ${createASLVideoElement(demoVideoUrl)}
          </div>
        </div>
      </div>
    `;

    popup.innerHTML = `
      <div class="asl-popup-content">
        <div class="asl-popup-header">
          <h3>ASL Translation</h3>
          <button class="asl-close-btn" id="asl-close-popup">×</button>
        </div>
        <div class="asl-popup-body">
          <div class="asl-original-text">
            <strong>Selected Text:</strong> "${this.escapeHtml(this.selectedText)}"
          </div>
          ${videoContent}
          ${translationData.note ? `
            <div class="asl-note">
              <em>${this.escapeHtml(translationData.note)}</em>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    // Position the popup near the original text selection
    if (this.lastSelectionRect) {
      popup.style.position = 'absolute';
      popup.style.top = `${this.lastSelectionRect.bottom + window.scrollY + 10}px`;
      popup.style.left = `${this.lastSelectionRect.left + window.scrollX}px`;
      popup.style.zIndex = '10001';
    }

    // Add to page
    document.body.appendChild(popup);
    this.currentPopup = popup;

    // Make the popup draggable
    this.makeDraggable(popup);

    // Add close functionality
    popup.querySelector('#asl-close-popup').addEventListener('click', () => {
      this.closeCurrentPopup();
    });

    // Close on outside click
    popup.addEventListener('click', (e) => {
      if (e.target === popup) {
        this.closeCurrentPopup();
      }
    });

    // Auto-close after 60 seconds
    setTimeout(() => {
      this.closeCurrentPopup();
    }, 60000);

    // Initialize enhanced video loading
    initializeVideoElements();
  }

  closeCurrentPopup() {
    if (this.currentPopup && this.currentPopup.parentNode) {
      this.currentPopup.remove();
      this.currentPopup = null;
    }
  }

  makeDraggable(element) {
    const header = element.querySelector('.asl-popup-header');
    if (!header) return;

    let isDragging = false;
    let currentX;
    let currentY;
    let initialX;
    let initialY;
    let xOffset = 0;
    let yOffset = 0;

    header.addEventListener('mousedown', dragStart);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', dragEnd);

    function dragStart(e) {
      initialX = e.clientX - xOffset;
      initialY = e.clientY - yOffset;

      if (e.target === header || header.contains(e.target)) {
        isDragging = true;
        header.style.cursor = 'grabbing';
      }
    }

    function drag(e) {
      if (isDragging) {
        e.preventDefault();
        currentX = e.clientX - initialX;
        currentY = e.clientY - initialY;

        xOffset = currentX;
        yOffset = currentY;

        element.style.transform = `translate(${currentX}px, ${currentY}px)`;
      }
    }

    function dragEnd() {
      initialX = currentX;
      initialY = currentY;
      isDragging = false;
      header.style.cursor = 'move';
    }
  }

  showError(message) {
    // Remove existing error if any
    const existingError = document.getElementById('asl-error-message');
    if (existingError) {
      existingError.remove();
    }

    const errorDiv = document.createElement('div');
    errorDiv.id = 'asl-error-message';
    errorDiv.innerHTML = `
      <div class="asl-error-content">
        <span>${this.escapeHtml(message)}</span>
        <button class="asl-error-close">×</button>
      </div>
    `;

    document.body.appendChild(errorDiv);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (errorDiv.parentNode) {
        errorDiv.remove();
      }
    }, 5000);

    // Add close button functionality
    errorDiv.querySelector('.asl-error-close').addEventListener('click', () => {
      errorDiv.remove();
    });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  handleMessage(request, sender, sendResponse) {
    if (request.action === 'getSelectedText') {
      sendResponse({ text: this.selectedText });
      return;
    }

    if (request.action === 'translateViaShortcut') {
      const selection = window.getSelection();
      const selectedText = selection.toString().trim();
      if (selectedText) {
        this.selectedText = selectedText;
        if (selection.rangeCount > 0) {
          this.lastSelectionRect = selection.getRangeAt(0).getBoundingClientRect();
        }
        this.translateText(); // This re-uses the existing translation flow perfectly
      }
      sendResponse({ success: true });
      return true;
    }
    
    if (request.action === 'showTranslation') {
      // Set the selected text so the popup can display it
      this.selectedText = request.originalText;
      
      // Get the rect for positioning - use current selection or last known position
      const selection = window.getSelection();
      if (selection.rangeCount > 0 && selection.toString().trim()) {
        this.lastSelectionRect = selection.getRangeAt(0).getBoundingClientRect();
      }
      
      this.showTranslationPopup(request.data);
      sendResponse({ success: true });
      return;
    }

    if (request.action === 'showError') {
      this.showError(request.message);
      sendResponse({ success: true });
    }
  }
}

// ASL demonstration GIF element
function createASLVideoElement(gifUrl) {
  // Fallback to a loading placeholder if GIF fails
  const fallbackImageUrl = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFTTCBWaWRlbzwvdGV4dD48L3N2Zz4=";
  
  return `
    <div class="video-container asl-video-container">
      <img 
        class="asl-gif" 
        src="${gifUrl}"
        alt="ASL Sign Language Video"
        style="width: 100%; max-width: 300px; height: auto; border-radius: 0.5rem;"
        onload="console.log('✅ ASL video loaded successfully')"
        onerror="console.error('❌ ASL video loading error'); this.src='${fallbackImageUrl}'"
      />
    </div>
  `;
}

function createVideoElement(videoData) {
  if (videoData.video_url) {
    return `
      <div class="video-container" data-video-url="${videoData.video_url}">
        <div class="video-loading" style="display: flex;">
          <div class="loading-spinner"></div>
          <div class="loading-text">Loading video...</div>
        </div>
        <video 
          class="asl-video" 
          controls 
          preload="metadata" 
          crossorigin="anonymous"
          playsinline
          style="display: none;"
        >
          <source src="${videoData.video_url}" type="video/mp4">
          <source src="${videoData.video_url}" type="video/webm">
          <source src="${videoData.video_url}" type="video/mov">
          Your browser does not support the video tag.
        </video>
        <div class="video-error" style="display: none;">
          <div class="error-icon">⚠️</div>
          <div class="error-message">Unable to load video</div>
          <div class="error-actions">
            <button class="retry-btn" onclick="retryVideoLoad(this)">Retry</button>
            <a href="${videoData.video_url}" target="_blank" class="open-link-btn">Open in new tab</a>
          </div>
        </div>
        ${videoData.matching_word || videoData.similarity ? `
          <div class="video-metadata">
            ${videoData.matching_word ? `<div class="metadata-item">Matched: ${videoData.matching_word}</div>` : ''}
            ${videoData.similarity ? `<div class="metadata-item">Similarity: ${Math.round(videoData.similarity * 100)}%</div>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  } else {
    return `
      <div class="no-video">
        <div class="no-video-icon">📹</div>
        <div class="no-video-text">No video available</div>
      </div>
    `;
  }
}

// Enhanced video loading with multiple strategies
function initializeVideoElements() {
  const videoContainers = document.querySelectorAll('.video-container[data-video-url]');
  
  videoContainers.forEach(container => {
    const videoUrl = container.dataset.videoUrl;
    const video = container.querySelector('.asl-video');
    const loadingDiv = container.querySelector('.video-loading');
    const errorDiv = container.querySelector('.video-error');
    
    let loadAttempt = 1;
    let currentBlobUrl = null;
    
    const tryLoadVideo = async (attempt = 1) => {
      try {
        loadingDiv.style.display = 'flex';
        errorDiv.style.display = 'none';
        video.style.display = 'none';
        
        // Add faster timeout for better UX
        const fastTimeout = setTimeout(() => {
          if (video.readyState === 0) {
            // Video hasn't started loading, likely CORS issue
            loadingDiv.style.display = 'none';
            errorDiv.style.display = 'block';
          }
        }, 2000); // 2 seconds instead of 5+
        
        // Clear timeout if video starts loading
        video.addEventListener('loadstart', () => {
          clearTimeout(fastTimeout);
        }, { once: true });
        
        if (attempt === 1) {
          // Strategy 1: Direct loading
          video.src = videoUrl;
        } else if (attempt === 2) {
          // Strategy 2: Fetch with CORS and create blob URL
          try {
            const response = await fetch(videoUrl, {
              mode: 'cors',
              cache: 'force-cache'
            });
            
            if (response.ok) {
              const blob = await response.blob();
              const blobUrl = URL.createObjectURL(blob);
              video.src = blobUrl;
              currentBlobUrl = blobUrl;
            } else {
              throw new Error(`HTTP ${response.status}`);
            }
          } catch (fetchError) {
            console.warn('CORS fetch failed, trying no-cors:', fetchError);
            throw fetchError;
          }
                 } else if (attempt === 3) {
           // Strategy 3: Use backend proxy
           try {
             const proxyUrl = `http://localhost:5001/api/video-proxy?url=${encodeURIComponent(videoUrl)}`;
             video.src = proxyUrl;
           } catch (proxyError) {
             console.warn('Proxy method failed:', proxyError);
             throw proxyError;
           }
         }
        
      } catch (error) {
        console.error(`Video loading attempt ${attempt} failed:`, error);
        
        if (attempt < 3) {
          setTimeout(() => tryLoadVideo(attempt + 1), 1000);
        } else {
          loadingDiv.style.display = 'none';
          errorDiv.style.display = 'block';
        }
      }
    };
    
    // Video event handlers
    video.addEventListener('loadstart', () => {
      loadingDiv.style.display = 'flex';
    });
    
    video.addEventListener('loadedmetadata', () => {
      loadingDiv.style.display = 'none';
      video.style.display = 'block';
    });
    
    video.addEventListener('canplay', () => {
      loadingDiv.style.display = 'none';
      video.style.display = 'block';
    });
    
    video.addEventListener('error', (e) => {
      console.error('Video playback error:', e);
      
      const error = video.error;
      let shouldRetry = false;
      
      if (error && error.code === error.MEDIA_ERR_NETWORK && loadAttempt < 3) {
        shouldRetry = true;
        loadAttempt++;
        setTimeout(() => tryLoadVideo(loadAttempt), 2000);
      }
      
      if (!shouldRetry) {
        loadingDiv.style.display = 'none';
        errorDiv.style.display = 'block';
        
        // Update error message based on error type
        const errorMessage = errorDiv.querySelector('.error-message');
        if (error) {
          switch (error.code) {
            case error.MEDIA_ERR_NETWORK:
              errorMessage.textContent = 'Network error loading video';
              break;
            case error.MEDIA_ERR_DECODE:
              errorMessage.textContent = 'Video format not supported';
              break;
            case error.MEDIA_ERR_SRC_NOT_SUPPORTED:
              errorMessage.textContent = 'Video source not supported';
              break;
            default:
              errorMessage.textContent = 'Unable to load video';
          }
        }
      }
    });
    
    // Cleanup blob URLs when page unloads
    window.addEventListener('beforeunload', () => {
      if (currentBlobUrl) {
        URL.revokeObjectURL(currentBlobUrl);
      }
    });
    
    // Start loading
    tryLoadVideo(1);
  });
}

// Global retry function for video loading
window.retryVideoLoad = function(buttonElement) {
  const videoContainer = buttonElement.closest('.video-container');
  const video = videoContainer.querySelector('.asl-video');
  const videoUrl = videoContainer.dataset.videoUrl;
  
  if (video && videoUrl) {
    video.src = videoUrl;
    video.load();
  }
};

// Initialize the translator when the content script loads
new ASLTranslator(); 