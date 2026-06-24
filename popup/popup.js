// ===== POPUP SCRIPT =====
// Manages tab switching, focus mode toggle state, and Pomodoro timer state.
// Uses chrome.storage.local so the timer persists even when the popup closes.

const WORK_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
let pomodoroState = {
  isRunning: false,
  mode: 'work',
  timeLeft: WORK_SECONDS,
  target: null,
  sessionsCompleted: 0
};
let timerInterval = null;

function normalizePomodoroState(state) {
  return {
    isRunning: Boolean(state?.isRunning),
    mode: state?.mode === 'break' ? 'break' : 'work',
    timeLeft: typeof state?.timeLeft === 'number' ? state.timeLeft : WORK_SECONDS,
    target: typeof state?.target === 'number' ? state.target : null,
    sessionsCompleted: typeof state?.sessionsCompleted === 'number' ? state.sessionsCompleted : 0
  };
}

function getRemainingSeconds(state) {
  if (state.isRunning && state.target) {
    return Math.max(0, Math.round((state.target - Date.now()) / 1000));
  }
  return state.timeLeft;
}

function renderPomodoroState(state) {
  const remainingSeconds = getRemainingSeconds(state);
  const timerLabel = document.getElementById('pomodoro-timer');
  const statusLabel = document.getElementById('pomodoro-status');
  const sessionsLabel = document.getElementById('pomodoro-sessions');
  const startButton = document.getElementById('pomodoro-start');
  const pauseButton = document.getElementById('pomodoro-pause');

  if (timerLabel) {
    timerLabel.textContent = formatTime(remainingSeconds);
  }
  if (statusLabel) {
    statusLabel.textContent = state.isRunning ? 'Running' : 'Paused';
  }
  if (sessionsLabel) {
    sessionsLabel.textContent = state.sessionsCompleted;
  }
  if (startButton) {
    startButton.disabled = state.isRunning;
  }
  if (pauseButton) {
    pauseButton.disabled = !state.isRunning;
  }
}

function savePomodoroState(updates) {

  pomodoroState = normalizePomodoroState({ ...pomodoroState, ...updates });
  chrome.storage.local.set({ pomodoroState });
  renderPomodoroState(pomodoroState);
}

function loadPomodoroState() {
  chrome.storage.local.get('pomodoroState', function(result) {
    if (result.pomodoroState) {
      pomodoroState = normalizePomodoroState(result.pomodoroState);
    } else {
      savePomodoroState(pomodoroState);
    }
    renderPomodoroState(pomodoroState);
  });
}

function startPomodoro() {
  // Ask the background service worker to start the timer.
  chrome.runtime.sendMessage({ action: 'startPomodoro' }, function(resp) {
    // UI will update via storage.onChanged listener
  });
}

function pausePomodoro() {
  chrome.runtime.sendMessage({ action: 'pausePomodoro' }, function(resp) {
    // UI will update via storage.onChanged listener
  });
}

function resetPomodoro() {
  chrome.runtime.sendMessage({ action: 'resetPomodoro' }, function(resp) {
    // UI will update via storage.onChanged listener
  });
}

function startDisplayLoop() {
  if (timerInterval) {
    return;
  }

  timerInterval = setInterval(() => {
    if (!pomodoroState.isRunning) {
      return;
    }

    const remainingSeconds = getRemainingSeconds(pomodoroState);
    renderPomodoroState({ ...pomodoroState, timeLeft: remainingSeconds });
  }, 1000);
}

// Clean up when popup unloads to be deterministic in dev tools
window.addEventListener('unload', function() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
});

function setupPomodoroControls() {
  const startButton = document.getElementById('pomodoro-start');
  const pauseButton = document.getElementById('pomodoro-pause');
  const resetButton = document.getElementById('pomodoro-reset');

  if (startButton) {
    startButton.addEventListener('click', startPomodoro);
  }
  if (pauseButton) {
    pauseButton.addEventListener('click', pausePomodoro);
  }
  if (resetButton) {
    resetButton.addEventListener('click', resetPomodoro);
  }
}

function renderSnippets(snippets) {
  const container = document.getElementById('snippet-list');
  if (!container) {
    return;
  }

  container.innerHTML = '';

  if (!Array.isArray(snippets) || snippets.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>📝 No snippets saved yet.</p>
        <small>Select text on a web page, right-click, and choose "Save snippet to StudyOS".</small>
      </div>
    `;
    return;
  }

  // Helper to sanitize URLs - allow only http(s)
  function sanitizeUrl(url) {
    try {
      const u = new URL(url, location.href);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    } catch (e) {
      return null;
    }
    return null;
  }

  snippets.forEach((snippet, index) => {
    const card = document.createElement('div');
    card.className = 'snippet-card';

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'button secondary snippet-delete';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => deleteSnippet(index));

    const p = document.createElement('p');
    p.textContent = snippet.text || 'No selected text';

    const meta = document.createElement('div');
    meta.className = 'snippet-meta';

    const a = document.createElement('a');
    const safeUrl = sanitizeUrl(snippet.url);
    a.textContent = snippet.pageTitle || snippet.url || 'Open link';
    if (safeUrl) {
      a.href = safeUrl;
      a.target = '_blank';
      a.rel = 'noreferrer noopener';
    } else {
      a.href = '#';
      a.addEventListener('click', (e) => e.preventDefault());
    }

    const timeSpan = document.createElement('span');
    timeSpan.textContent = snippet.savedAt ? new Date(snippet.savedAt).toLocaleString() : '';

    meta.appendChild(a);
    meta.appendChild(timeSpan);

    card.appendChild(deleteButton);
    card.appendChild(p);
    card.appendChild(meta);

    container.appendChild(card);
  });
}

function deleteSnippet(index) {
  chrome.storage.local.get('snippets', function(result) {
    const snippets = Array.isArray(result.snippets) ? result.snippets : [];
    if (index < 0 || index >= snippets.length) {
      return;
    }
    snippets.splice(index, 1);
    chrome.storage.local.set({ snippets }, function() {
      renderSnippets(snippets);
    });
  });
}


function loadSnippets() {
  chrome.storage.local.get('snippets', function(result) {
    const snippets = Array.isArray(result.snippets) ? result.snippets : [];
    renderSnippets(snippets);
  });
}

function setupStorageListener() {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') {
      return;
    }

    if (changes.pomodoroState) {
      pomodoroState = normalizePomodoroState(changes.pomodoroState.newValue);
      renderPomodoroState(pomodoroState);
    }

    if (changes.snippets) {
      const snippets = Array.isArray(changes.snippets.newValue) ? changes.snippets.newValue : [];
      renderSnippets(snippets);
    }
  });
}

function setupFocusToggle() {
  const youtubeToggle = document.getElementById('youtube-focus-toggle');

  if (!youtubeToggle) {
    return;
  }

  chrome.storage.local.get('focusSettings', function(result) {
    const focusEnabled = result.focusSettings?.youtubeEnabled !== false;
    youtubeToggle.checked = focusEnabled;
  });

  youtubeToggle.addEventListener('change', function() {
    const isEnabled = this.checked;

    chrome.storage.local.get('focusSettings', function(result) {
      const focusSettings = result.focusSettings || {};
      focusSettings.youtubeEnabled = isEnabled;
      chrome.storage.local.set({ focusSettings });
    });

    chrome.tabs.query({ url: 'https://www.youtube.com/*' }, function(tabs) {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'updateFocusMode',
          enabled: isEnabled
        }, function() {
          if (chrome.runtime.lastError) {
            // Ignore errors if the content script is not ready yet.
          }
        });
      });
    });
  });
}

function setupTabs() {
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabPanes = document.querySelectorAll('.tab-pane');

  tabButtons.forEach(button => {
    button.addEventListener('click', function() {
      const tabName = this.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  function switchTab(tabName) {
    tabButtons.forEach(button => {
      button.classList.remove('active');
    });
    tabPanes.forEach(pane => {
      pane.classList.remove('active');
    });

    const activeButton = document.querySelector(`.tab-button[data-tab="${tabName}"]`);
    if (activeButton) {
      activeButton.classList.add('active');
    }

    const activePane = document.getElementById(`${tabName}-tab`);
    if (activePane) {
      activePane.classList.add('active');
    }
  }
}

document.addEventListener('DOMContentLoaded', function() {
  setupTabs();
  setupFocusToggle();
  setupPomodoroControls();
  setupStorageListener();
  loadPomodoroState();
  loadSnippets();
  startDisplayLoop();
});

