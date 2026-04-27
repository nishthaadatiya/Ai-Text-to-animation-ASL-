// ASL Translator Background Service Worker (Manifest V3)
// Refactored to a more robust, non-class-based structure.

// --- State Management ---
let apiKey = '';
const API_ENDPOINT = 'http://localhost:5000/api/text-to-asl-complete'; // Local Flask API (HF Spaces needs file upload)

// --- Initialization ---

// Set up all event listeners when the service worker starts.
function initialize() {
  // Listen for installation to create the context menu.
  chrome.runtime.onInstalled.addListener(handleInstallation);

  // Listen for messages from content scripts or popups.
  chrome.runtime.onMessage.addListener(handleMessage);

  // Listen for clicks on the context menu.
  chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

  // Listen for keyboard shortcut commands.
  chrome.commands.onCommand.addListener(handleCommand);

  // Load the API key from storage at startup.
  loadApiKey();
}

initialize();


// --- Event Handlers ---

// On installation, create the context menu item.
function handleInstallation() {
  console.log('ASL LOG (Background): Extension installed, setting up context menu');
  
  // Remove any existing context menu items first
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'asl-translate',
      title: '🤟 Translate to ASL Video',
      contexts: ['selection'],
      visible: true
    }, () => {
      if (chrome.runtime.lastError) {
        console.error('ASL LOG (Background): Error creating context menu:', chrome.runtime.lastError);
      } else {
        console.log('ASL LOG (Background): Context menu created successfully');
      }
    });
  });
}

// Main message router.
function handleMessage(request, sender, sendResponse) {
  console.log('ASL LOG (Background): Received message:', request);

  if (request.action === 'translateText') {
    handleTranslateText(request.text)
      .then(result => {
        console.log('ASL LOG (Background): Translation completed:', result);
        sendResponse(result);
      })
      .catch(error => {
        console.error('ASL LOG (Background): Translation error:', error);
        sendResponse({
          success: false,
          error: error.message || 'Translation failed'
        });
      });
    
    return true; // Keep message channel open for async response
  }

  if (request.action === 'saveApiKey') {
    chrome.storage.sync.set({ apiKey: request.apiKey }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'getApiKey') {
    chrome.storage.sync.get(['apiKey'], (result) => {
      sendResponse({
        success: true,
        apiKey: result.apiKey || ''
      });
    });
    return true;
  }

  if (request.action === 'getTranslationHistory') {
    getTranslationHistory()
      .then(history => sendResponse({ success: true, history: history }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  // Handle other actions asynchronously
  return false;
}

// Handle clicks from the right-click context menu.
async function handleContextMenuClick(info, tab) {
  console.log('ASL LOG (Background): Context menu clicked', info);
  
  if (info.menuItemId === 'asl-translate' && info.selectionText) {
    console.log('ASL LOG (Background): Translating selected text:', info.selectionText);
    
    try {
      // Send ASL demonstration
      const translationData = {
        videos: [{
          phrase: "ASL Demonstration",
          video_url: chrome.runtime.getURL('downloads/tmp.gif'),
          similarity: 1.0
        }]
      };
      
      // Send result to content script
      chrome.tabs.sendMessage(tab.id, {
        action: 'showTranslation',
        originalText: info.selectionText,
        data: translationData
      });
    } catch (error) {
      console.error('ASL LOG (Background): Translation error:', error);
      
      // Send error to content script
      chrome.tabs.sendMessage(tab.id, {
        action: 'showError',
        message: `Translation failed: ${error.message}`
      });
    }
  }
}

// Handle keyboard shortcuts.
async function handleCommand(command, tab) {
  console.log('ASL LOG (Background): Keyboard shortcut triggered:', command);
  
  if (command === 'translate-selection-shortcut') {
    try {
      // Get selected text from content script
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'translateViaShortcut'
      });
      
      console.log('ASL LOG (Background): Shortcut translation initiated');
    } catch (error) {
      console.error('ASL LOG (Background): Shortcut error:', error);
    }
  }
}


// --- Core Logic ---

// Processes a translation request and saves it to history.
async function handleTranslateText(text) {
  try {
    if (!text || text.trim().length === 0) {
      throw new Error('No text provided for translation');
    }

    console.log(`ASL LOG (Background): Translating text: "${text}"`);
    
    const translationData = await translateText(text);
    
    return {
      success: true,
      data: translationData
    };
    
  } catch (error) {
    console.error('ASL LOG (Background): Translation error:', error);
    return {
      success: false,
      error: error.message || 'Translation failed'
    };
  }
}



// Real translation using Flask API with complete ASL conversion
async function translateText(text) {
  if (!text || text.trim().length === 0) {
    throw new Error('No text provided for translation');
  }

  console.log(`ASL LOG (Background): Translating text via Flask API: "${text}"`);

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: text })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API Error: ${response.status} - ${errorData.error || response.statusText}`);
    }

    const data = await response.json();
    console.log('ASL LOG (Background): Flask API response:', data);

    if (data.success) {
      // Format the response for the content script
      return {
        gloss: data.gloss,
        videos: data.videos || [],
        originalText: data.original_text || text,
        videoCount: data.video_count || 0,
        note: data.videos && data.videos.length > 0 ? 
          `Found ${data.video_count || 0} videos out of ${data.videos.length} phrases` : 
          'No videos available for this translation'
      };
    }

    // Handle error response
    if (!data.success) {
      throw new Error(data.error || 'ASL conversion failed');
    }

    // Fallback for unexpected structure
    throw new Error('Unexpected response format from Flask API');

  } catch (error) {
    console.error('Flask API Error:', error);
    
    // Enhanced fallback with better error information
    if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
      throw new Error('Cannot connect to ASL service. Please check your internet connection and ensure the Flask server is running.');
    }
    
    // Re-throw the original error for other cases
    throw error;
  }
}


// --- Storage Management ---

async function loadApiKey() {
  try {
    const result = await chrome.storage.sync.get(['asl_api_key']);
    apiKey = result.asl_api_key || '';
    console.log('ASL LOG (Background): API key loaded.');
  } catch (error) {
    console.error('Failed to load API key:', error);
  }
}

async function saveApiKey(newApiKey) {
  try {
    await chrome.storage.sync.set({ asl_api_key: newApiKey });
    apiKey = newApiKey;
    console.log('ASL LOG (Background): API key saved.');
  } catch (error) {
    console.error('Failed to save API key:', error);
    throw error;
  }
}

async function getTranslationHistory() {
  try {
    const result = await chrome.storage.local.get(['translation_history']);
    return result.translation_history || [];
  } catch (error) {
    console.error('Failed to get translation history:', error);
    return [];
  }
}

async function saveTranslationHistory(translation) {
  try {
    const history = await getTranslationHistory();
    history.unshift({
      ...translation,
      timestamp: new Date().toISOString()
    });
    // Keep only the last 50 translations.
    const trimmedHistory = history.slice(0, 50);
    await chrome.storage.local.set({ translation_history: trimmedHistory });
  } catch (error) {
    console.error('Failed to save translation history:', error);
  }
}

// Health check and startup
chrome.runtime.onStartup.addListener(() => {
  console.log('ASL LOG (Background): Extension started');
});

console.log('ASL LOG (Background): Background script loaded'); 