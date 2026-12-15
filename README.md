# kindnote

> Small notes, kind words.

**kindnote** is a gentle notes app for gratitude, kind words and everyday thoughts. It is a **Progressive Web App (PWA)**: it runs in any browser, installs to your phone or computer like a regular app, and works fully offline.

## Features

- ✍️ **Quick notes**: the first line becomes the title. Press `Ctrl` / `⌘` + `Enter` to save.
- 💬 **Kind prompts**: a gentle writing prompt whenever you start a new note.
- 🌱 **Moods**: tag notes as Grateful, Kind words, Happy, Tough day or Idea, then filter by them.
- 🔍 **Search** with highlighted matches.
- 📌 **Pin** important notes to the top.
- ↩️ **Undo** after deleting a note.
- 💾 **Backup**: export all notes to a file and import them again.
- 📴 **Offline and installable**: notes are saved on your device, nothing is sent anywhere.
- 🌙 **Light and dark mode**, following your system setting.

## Run it locally

There is no build step. Serve the folder with any static web server:

```bash
git clone https://github.com/PragadeeshwarPR/kindnote.git
cd kindnote
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Put it online (free, with GitHub Pages)

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the **main** branch and the **/ (root)** folder, then click **Save**.

After a minute the app is live at https://pragadeeshwarpr.github.io/kindnote/. Open it on your phone and choose **Install** or **Add to Home Screen**.

## Project structure

| File | Purpose |
|---|---|
| `index.html` | Page layout |
| `styles.css` | Styling, including dark mode |
| `app.js` | App logic: notes, search, moods, backup, install |
| `sw.js` | Service worker that makes the app work offline |
| `manifest.webmanifest` | App name, colours and icons for installing |
| `icons/` | App icons |

When you change any app file, bump `CACHE` in `sw.js` (for example `kindnote-v2`) so installed copies pick up the new version.

## Privacy

Notes are stored only in your browser's local storage on your device. Clearing your browser data deletes them, so use **Export notes** from the ⋯ menu to keep a backup.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
