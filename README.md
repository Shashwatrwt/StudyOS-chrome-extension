# 📚 StudyOS — Productivity Chrome Extension

StudyOS is a Chrome Extension designed for students, developers, and self-learners who want a distraction-free study environment.

It combines YouTube Focus Mode, a Pomodoro Timer, and Snippet Saving into a single productivity tool that helps users stay focused, manage study sessions, and capture important information while browsing.

---

## ✨ Features

### 🎯 YouTube Focus Mode

* Hide comments, Shorts, recommendations, and distractions
* Hide Live Chat and End Screen suggestions
* Toggle each element independently
* Automatically saves preferences across sessions

### ⏱️ Pomodoro Timer

* Classic 25/5 study workflow
* Start, Pause, and Reset controls
* Desktop notifications when sessions end
* Automatic session tracking

### 📝 Smart Snippet Saving

* Save highlighted text from any webpage
* Right-click to store snippets instantly
* Saves source URL, page title, and timestamp
* Access all snippets directly from the extension

---

## 🛠️ Tech Stack

| Technology                   | Purpose                   |
| ---------------------------- | ------------------------- |
| HTML                         | User Interface Structure  |
| CSS                          | Styling & Layout          |
| JavaScript                   | Application Logic         |
| Chrome Extension Manifest V3 | Extension Framework       |
| chrome.storage.local         | Local Data Storage        |
| chrome.alarms                | Background Pomodoro Timer |
| chrome.contextMenus          | Snippet Saving            |
| chrome.notifications         | Study Session Alerts      |

---

## 📂 Project Structure

```text
StudyOS/
├── manifest.json
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── background/
│   └── service-worker.js
├── content/
│   ├── youtube.js
│   └── snippets.js
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── pages/
│   ├── analytics.html
│   └── snippets.html
├── utils/
│   ├── storage.js
│   └── time.js
└── README.md
```

---

## 🚀 Installation

### Load Unpacked Extension

1. Clone the repository

```bash
git clone https://github.com/Shashwatrwt/StudyOS-chrome-extension.git
```

2. Open Chrome

```text
chrome://extensions
```

3. Enable **Developer Mode**
4. Click **Load unpacked**
5. Select the project folder
6. Pin StudyOS to the toolbar

---

## ⚙️ How It Works

```text
Popup UI
    ↓
popup.js
    ↓
Chrome Storage API
    ↓
Background Service Worker
    ↓
Content Scripts
    ↓
Webpage Modifications
```

All user data is stored locally using `chrome.storage.local`.

No accounts. No servers. No tracking.

---

## 🔐 Permissions Used

| Permission    | Purpose                         |
| ------------- | ------------------------------- |
| storage       | Save settings and snippets      |
| alarms        | Pomodoro timer scheduling       |
| contextMenus  | Right-click snippet saving      |
| notifications | Session completion alerts       |
| activeTab     | Access current page information |
| tabs          | Open extension pages            |

---

## 🗺️ Roadmap

### Current Version

* ✅ YouTube Focus Mode
* ✅ Pomodoro Timer
* ✅ Snippet Saving

### Upcoming Features

* 🔄 Study Analytics Dashboard
* 🔄 Goal Tracking
* 🔄 AI-Powered Summaries
* 🔄 Productivity Insights
* 🔄 Cloud Synchronization

---

## 🤝 Contributing

Contributions, feature requests, and suggestions are welcome.

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push the branch
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

**Shashwat Rawat**

GitHub: https://github.com/Shashwatrwt
