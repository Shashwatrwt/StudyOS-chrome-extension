// Service Worker for StudyOS extension
// This runs in the background and handles Pomodoro alarms and persistent storage.

const WORK_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const ALARM_NAME = 'pomodoroEnd';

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
  chrome.alarms.clear(ALARM_NAME, () => {
    console.log('⏹️ Pomodoro alarm cleared');
  });
}

function schedulePomodoroAlarm(state) {
  if (!state.isRunning || typeof state.target !== 'number') {
    clearPomodoroAlarm();
    return;
  }

  chrome.alarms.create(ALARM_NAME, { when: state.target });
  console.log('⏰ Scheduled Pomodoro alarm for', new Date(state.target).toLocaleTimeString());
}

function syncPomodoroAlarm(state) {
  if (state.isRunning && state.target && state.target > Date.now()) {
    schedulePomodoroAlarm(state);
  } else {
    clearPomodoroAlarm();
  }
}

chrome.storage.local.get('pomodoroState', function(result) {
  const state = normalizePomodoroState(result.pomodoroState);
  syncPomodoroAlarm(state);
});

chrome.storage.onChanged.addListener(function(changes, areaName) {
  if (areaName !== 'local' || !changes.pomodoroState) {
    return;
  }

  const state = normalizePomodoroState(changes.pomodoroState.newValue);
  syncPomodoroAlarm(state);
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
      // If the target is still in the future, reschedule and wait.
      syncPomodoroAlarm(state);
      return;
    }

    if (state.mode === 'work') {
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
      console.log('🔁 Pomodoro phase switched to', state.mode);
    });
  });
});

console.log('StudyOS Service Worker loaded');
