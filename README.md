# BigQuery Release Watcher 🚀

A premium, modern web dashboard built with **Python Flask** and **Vanilla CSS, JavaScript, and HTML** that tracks real-time BigQuery release notes and enables composing/sharing posts on X (Twitter).

---

## ✨ Features

- 🛰️ **Proxy XML Parsing Backend:** Fetches Google's release feed and parses XML namespace structures on the server to bypass browser CORS policies.
- ⚡ **Individual Entry Splitting:** Isolates multiple updates published on the same day (e.g., separating Features, Announcements, and Issues) into separate, individual cards.
- 🎨 **Glassmorphic Dark UI:** Styled using backdrop filters, radial glowing backgrounds, and curated HSL-tailored color accents.
- 🏷️ **Categorized Filters:** Instantly filters release cards by classification chips (e.g., Features, Issues, Breaking Changes, etc.).
- 🐦 **Interactive X Composer:** Auto-truncates updates to fit within X's 280-character limit (with live validation) while preserving hashtags and links.
- 📊 **Dynamic Twitter Mockup:** Simulates a live Twitter card matching the current composer state.

---

## 🏛️ Project Structure

The project is structured as a Single-Page Application (SPA):
```text
agy-cli-projects/
│
├── app.py              # Flask server and XML regex parser
├── templates/
│   └── index.html      # Glassmorphic layout structure
├── static/
│   ├── app.js          # Interactive UI controllers and Twitter Intent generator
│   └── style.css       # Premium stylesheets and glows
├── news.txt            # Cached world news file
├── summary.txt         # Summary of fetched world news
└── README.md           # Project guide
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.10+
- pip (Python Package Installer)

### Installation & Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ashishhomosapien/Ashish-event-talks-app.git
   cd Ashish-event-talks-app
   ```

2. **Install requirements:**
   ```bash
   pip install flask requests
   ```

3. **Start the Flask server:**
   ```bash
   python app.py
   ```

4. **Open in browser:**
   Navigate to [http://127.0.0.1:5000](http://127.0.0.1:5000).

---

## 🛠️ API & Flow Specs

### Endpoint: `GET /api/release-notes`
Fetches Google's Atom Feed and returns categorized updates:
```json
{
  "success": true,
  "data": [
    {
      "date": "June 16, 2026",
      "updated": "2026-06-16T00:00:00-07:00",
      "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_16_2026",
      "updates": [
        {
          "id": "June_16,_2026_0",
          "category": "Announcement",
          "html": "<p>Table Explorer behavior is moving...</p>",
          "text": "Table Explorer behavior is moving..."
        }
      ]
    }
  ]
}
```

---

## 🔗 File Links
* **Flask Backend:** [app.py](file:///C:/Users/ashis/agy-cli-projects/app.py)
* **Frontend View:** [templates/index.html](file:///C:/Users/ashis/agy-cli-projects/templates/index.html)
* **Client JavaScript:** [static/app.js](file:///C:/Users/ashis/agy-cli-projects/static/app.js)
* **Styles:** [static/style.css](file:///C:/Users/ashis/agy-cli-projects/static/style.css)
