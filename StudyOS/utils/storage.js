// ===== STORAGE UTILITY FUNCTIONS =====
// Helper functions for managing data in chrome.storage.local

/**
 * Get focusSettings object from storage
 * Returns default values if not found
 */
async function getFocusSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get('focusSettings', (result) => {
      const defaultSettings = {
        youtubeEnabled: true,
        hideComments: true,
        hideShorts: true,
        hideSidebar: true
      };
      resolve(result.focusSettings || defaultSettings);
    });
  });
}

/**
 * Update focusSettings in storage
 * Merges with existing settings (doesn't overwrite)
 */
async function updateFocusSettings(updates) {
  const current = await getFocusSettings();
  const updated = { ...current, ...updates };
  return new Promise((resolve) => {
    chrome.storage.local.set({ focusSettings: updated }, () => {
      resolve(updated);
    });
  });
}

console.log('✅ Storage utilities loaded');

