// ===== YOUTUBE FOCUS MODE =====
// This content script hides distracting YouTube elements:
// - Comments section
// - Shorts shelf
// - Sidebar recommendations
//
// Uses MutationObserver to handle YouTube's dynamic DOM updates (YouTube is a SPA)
// Listens to chrome.storage.local changes to toggle hiding on/off

// ===== STEP 1: Define CSS selectors for each hidden element =====
const HIDDEN_ELEMENTS = {
  comments: [
    '#comments',
    'ytd-comments#comments'
  ],
  shortsShelf: [
    '.reel-shelf-renderer',
    'ytd-reel-shelf-renderer'
  ],
  sidebar: [
    '#secondary',
    'ytd-secondary-column-renderer'
  ]
};

// ===== STEP 2: Global variable to track current focus mode state =====
let isFocusModeEnabled = true; // Default to true

// ===== STEP 3: Function to hide all targeted elements =====
function hideDistractions() {
  const allSelectors = Object.values(HIDDEN_ELEMENTS).flat();
  allSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      element.style.display = 'none';
    });
  });
}

// ===== STEP 4: Function to show all previously hidden elements =====
function showDistractions() {
  const allSelectors = Object.values(HIDDEN_ELEMENTS).flat();
  allSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      element.style.display = '';
    });
  });
}

// ===== STEP 5: Function to conditionally apply hiding based on state =====
function applyFocusMode() {
  if (isFocusModeEnabled) {
    hideDistractions();
  } else {
    showDistractions();
  }
}

// ===== STEP 6: Load saved state from storage on page load =====
chrome.storage.local.get('focusSettings', function(result) {
  // Default to true if not set
  isFocusModeEnabled = result.focusSettings?.youtubeEnabled !== false;
  applyFocusMode();
  console.log(`✅ YouTube Focus Mode loaded: ${isFocusModeEnabled ? 'ENABLED' : 'DISABLED'}`);
});

// ===== STEP 7: Listen for messages from popup =====
// When user toggles the switch in popup, this message arrives
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'updateFocusMode') {
    isFocusModeEnabled = request.enabled;
    applyFocusMode();
    console.log(`🔄 YouTube Focus Mode toggled: ${isFocusModeEnabled ? 'ENABLED' : 'DISABLED'}`);
  }
});

// ===== STEP 8: Listen for storage changes =====
// If another tab changes focusSettings, this updates immediately
chrome.storage.onChanged.addListener(function(changes, areaName) {
  if (areaName === 'local' && changes.focusSettings) {
    const newSettings = changes.focusSettings.newValue || {};
    isFocusModeEnabled = newSettings.youtubeEnabled !== false;
    applyFocusMode();
    console.log(`📡 YouTube Focus Mode synced: ${isFocusModeEnabled ? 'ENABLED' : 'DISABLED'}`);
  }
});

// ===== STEP 9: Set up MutationObserver to handle dynamic content =====
// YouTube is a Single Page Application (SPA). When users click videos or search,
// the DOM updates dynamically. MutationObserver watches for these changes and
// re-applies our focus mode if it's enabled.

const observerConfig = {
  childList: true,
  subtree: true,
  attributes: false,
  characterData: false
};

const mutationObserver = new MutationObserver(function(mutations) {
  applyFocusMode();
});

mutationObserver.observe(document.body, observerConfig);

console.log('✅ YouTube Focus Mode script initialized');

