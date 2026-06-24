// Service Worker for StudyOS extension
// This runs in the background and handles Pomodoro alarms, context menus, and persistent storage.

const WORK_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const ALARM_NAME = 'pomodoroEnd';
const CONTEXT_MENU_ID = 'saveSnippet';

// One-time cleanup: remove legacy analytics data from storage
try {
  chrome.storage.local.remove('analytics');
} catch (e) {
  // ignore in environments where storage may not be available immediately
}

function getDefaultPomodoroState() {
  return {
    isRunning: false,
    mode: 'work',
    timeLeft: WORK_SECONDS,
    target: null,
    sessionsCompleted: 0
  };
}

function normalizePomodoroState(state) {
  const defaultState = getDefaultPomodoroState();
  return {
    isRunning: Boolean(state?.isRunning),
    mode: state?.mode === 'break' ? 'break' : 'work',
    timeLeft: typeof state?.timeLeft === 'number' ? state.timeLeft : defaultState.timeLeft,
    target: typeof state?.target === 'number' ? state.target : null,
    sessionsCompleted: typeof state?.sessionsCompleted === 'number' ? state.sessionsCompleted : 0
  };
}

function clearPomodoroAlarm() {
  chrome.alarms.clear(ALARM_NAME);
}

function schedulePomodoroAlarm(state) {
  if (!state.isRunning || typeof state.target !== 'number') {
    clearPomodoroAlarm();
    return;
  }

  chrome.alarms.create(ALARM_NAME, { when: state.target });
}

function syncPomodoroAlarm(state) {
  if (state.isRunning && state.target && state.target > Date.now()) {
    schedulePomodoroAlarm(state);
  } else {
    clearPomodoroAlarm();
  }
}

function createContextMenu() {
  // Remove existing menus first to avoid duplicates across restarts
  try {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: CONTEXT_MENU_ID,
        title: 'Save snippet to StudyOS',
        contexts: ['selection']
      });
    });
  } catch (e) {
    console.warn('Context menu creation issue', e);
  }
}

function saveSnippet(selectionText, tab) {
  const snippet = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text: selectionText || '',
    pageTitle: tab.title || '',
    url: tab.url || '',
    savedAt: new Date().toISOString()
  };

  chrome.storage.local.get('snippets', function(result) {
    const snippets = Array.isArray(result.snippets) ? result.snippets : [];
    snippets.unshift(snippet);
    chrome.storage.local.set({ snippets });
  });
}

chrome.runtime.onInstalled.addListener(function() {
  createContextMenu();
});

chrome.runtime.onStartup.addListener(function() {
  createContextMenu();
  // Ensure alarms are synced on startup
  chrome.storage.local.get('pomodoroState', function(result) {
    const state = normalizePomodoroState(result.pomodoroState);
    syncPomodoroAlarm(state);
  });
});

chrome.contextMenus.onClicked.addListener(function(info, tab) {
  if (info.menuItemId === CONTEXT_MENU_ID && info.selectionText && tab) {
    saveSnippet(info.selectionText, tab);
  }
});

// ===== POMODORO MESSAGE HANDLERS =====
function startPomodoroMessage(state) {
  const current = normalizePomodoroState(state);

  // If already running, keep existing target
  if (current.isRunning && current.target && current.target > Date.now()) {
    return;
  }

  const remaining = typeof current.timeLeft === 'number' ? current.timeLeft : WORK_SECONDS;
  const target = Date.now() + remaining * 1000;

  const next = {
    ...current,
    isRunning: true,
    target
  };

  chrome.storage.local.set({ pomodoroState: next });
}

function pausePomodoroMessage(state) {
  const current = normalizePomodoroState(state);
  const remaining = (current.isRunning && current.target)
    ? Math.max(0, Math.round((current.target - Date.now()) / 1000))
    : current.timeLeft;

  const next = {
    ...current,
    isRunning: false,
    timeLeft: remaining,
    target: null
  };

  chrome.storage.local.set({ pomodoroState: next });
}

function resetPomodoroMessage() {
  const next = getDefaultPomodoroState();
  chrome.storage.local.set({ pomodoroState: next });
}

// Listen for messages from popup to control the timer
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (!request || !request.action) return;

  chrome.storage.local.get('pomodoroState', function(result) {
    const state = normalizePomodoroState(result.pomodoroState);

    if (request.action === 'startPomodoro') {
      startPomodoroMessage(state);
    } else if (request.action === 'pausePomodoro') {
      pausePomodoroMessage(state);
    } else if (request.action === 'resetPomodoro') {
      resetPomodoroMessage();
    }

    try { sendResponse({ success: true }); } catch (e) {}
  });

  return true; // indicate async response
});

chrome.storage.local.get('pomodoroState', function(result) {
  const state = normalizePomodoroState(result.pomodoroState);
  syncPomodoroAlarm(state);
});

chrome.storage.onChanged.addListener(function(changes, areaName) {
  if (areaName !== 'local') {
    return;
  }

  if (changes.pomodoroState) {
    const state = normalizePomodoroState(changes.pomodoroState.newValue);
    syncPomodoroAlarm(state);
  }
});

chrome.alarms.onAlarm.addListener(function(alarm) {
  if (alarm.name !== ALARM_NAME) {
    return;
  }

  chrome.storage.local.get('pomodoroState', function(result) {
    let state = normalizePomodoroState(result.pomodoroState);
    if (!state.isRunning) {
      clearPomodoroAlarm();
      return;
    }

    const now = Date.now();
    if (state.target && state.target > now + 1000) {
      syncPomodoroAlarm(state);
      return;
    }

    if (state.mode === 'work') {
      // Switch to break phase after completing a work session
      state = {
        ...state,
        isRunning: true,
        mode: 'break',
        timeLeft: BREAK_SECONDS,
        target: Date.now() + BREAK_SECONDS * 1000,
        sessionsCompleted: state.sessionsCompleted + 1
      };
    } else {
      state = {
        ...state,
        isRunning: true,
        mode: 'work',
        timeLeft: WORK_SECONDS,
        target: Date.now() + WORK_SECONDS * 1000
      };
    }

    chrome.storage.local.set({ pomodoroState: state }, function() {
      syncPomodoroAlarm(state);
    });
  });
});

