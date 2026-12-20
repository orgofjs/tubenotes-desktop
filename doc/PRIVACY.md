# Privacy Policy for TubeNotes

> This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.

TubeNotes is local-first and does not send your notes or workspace data to a cloud service. It contacts YouTube to retrieve metadata and thumbnails for videos you add.

**Last Updated:** December 2026

TubeNotes is designed with a **privacy-first** and **local-first** philosophy. We believe that your notes and thoughts should belong to you and stay on your machine.

---

## 1. Data Collection and Transmission
* **No Personal Data Collection:** TubeNotes does not collect personally identifiable information (PII) or operate a cloud service for your content.
* **No Tracking/Telemetry:** We do not use analytics, tracking pixels, or telemetry services to monitor your usage.
* **YouTube Requests:** When you add a video, TubeNotes requests its metadata from YouTube using the video ID. Video thumbnails are also loaded from YouTube.

## 2. Data Storage
* **Video Notes:** Stored in the application's `localStorage`.
* **Canvases, Kanban Tasks, and Folders:** Stored in the local SQLite database (`tubenotes.db`) in Electron's application-data directory.
* **Web Development Mode:** Video notes use the browser's `localStorage`; canvases, Kanban tasks, and folders use the Next.js API and Prisma database.
* **File Access:** The application only accesses the directories necessary for its operation and the files you explicitly interact with.

## 3. Internet Usage
TubeNotes uses your internet connection to retrieve YouTube video metadata and thumbnails. External links you open from the app are handled by your default system browser.

## 4. User Control and Data Deletion
Your data is stored locally. The SQLite database contains canvases, Kanban tasks, and folders; video notes are stored separately in `localStorage`. Removing the database alone will not remove video notes. Back up both data stores before deleting application data.

## 5. Contact
If you have any questions about this Privacy Policy, you can reach out via the [GitHub Issues](https://github.com/orgofjs/tubenotes-desktop/issues) page.