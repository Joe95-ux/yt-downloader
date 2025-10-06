# Cleanup Guide

## Temporary Files Created by YouTube Downloader

The YouTube downloader creates temporary files during operation:
- `*-player-script.js` - JavaScript files created by ytdl-core
- `*-watch.html` - HTML files created by ytdl-core

## Manual Cleanup

To clean up these files manually, run:

### Windows (PowerShell)
```powershell
Remove-Item *-player-script.js -ErrorAction SilentlyContinue
Remove-Item *-watch.html -ErrorAction SilentlyContinue
```

### Windows (Command Prompt)
```cmd
del *-player-script.js
del *-watch.html
```

### Linux/Mac
```bash
rm *-player-script.js *-watch.html
```

## Git Ignore

These file patterns are already added to `.gitignore`:
- `*player-script.js`
- `*watch.html`
- `*-player-script.js`
- `*-watch.html`
- `*player-script*.js`
- `*watch*.html`

## Automatic Cleanup

You can also run the cleanup script:
```bash
npx ts-node cleanup.ts
```

Or if you have ts-node installed globally:
```bash
ts-node cleanup.ts
```

## Prevention

These files are created when:
- ytdl-core tries to parse YouTube's JavaScript
- ytdl-core downloads YouTube pages for analysis
- YouTube changes their page structure

The files are automatically ignored by Git, so they won't be committed to your repository.
