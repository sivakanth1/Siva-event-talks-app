# BigQuery Release Pulse

A premium, responsive, dark-mode web application built with **Python Flask** on the backend and **plain vanilla HTML, CSS, and JavaScript** on the frontend. It fetches, parses, and formats BigQuery release notes from the Google Cloud feed, allowing you to filter updates and instantly draft and share them on X (formerly Twitter).

![App Interface Mockup](https://img.icons8.com/color/96/google-cloud.png)

## Features

- **Live XML Feed Fetching**: Retrieves release notes in real-time from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
- **Advanced Update Parsing**: Automatically splits daily digest entries into individual, granular cards (categorized as *Features*, *Announcements*, *Issues & Fixes*, or *Others*).
- **Interactive Filtering**: Filter release cards on the fly with real-time count badges.
- **Copy & Docs Links**: Instantly copy direct anchor links or jump straight to the official Google Cloud documentation section.
- **X/Twitter Web Intent Integration**: Compose customizable tweets for specific release updates inside a custom modal.
- **Precision Character Limit Checking**: Accurate character counting that handles X's 23-character representation for URLs, showing a glowing circular progress ring.

## Architecture

- **Backend**: Flask + `feedparser` + `requests` + `html.parser` for clean feed processing.
- **Frontend**: Responsive CSS Grid + Glassmorphic components + CSS Variables + dynamic SVG icons (no heavy JavaScript frameworks).

## Getting Started

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/sivakanth1/Siva-event-talks-app.git
   cd Siva-event-talks-app
   ```

2. Create a virtual environment and install the dependencies:
   ```bash
   # Using standard venv
   python -m venv .venv
   .venv/Scripts/pip install -r requirements.txt
   ```
   *Or, if you use `uv`:*
   ```bash
   uv sync
   ```

### Running the App

Start the Flask development server:
```bash
python main.py
```
*Or, if you use `uv`:*
```bash
uv run python main.py
```

Then open your browser and navigate to: **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.
