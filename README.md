# Besta 2026

Standalone web app for managing Besta Deild 2026 production tracking.

## Features

- Landing page with production instructions
- Separate pages for Karlar and Konur
- Excel-driven sync from the shared FS20 workbooks
- Status tracking for T-numbers:
  - `KOMIÐ`
  - `KEMUR SEINNA`
  - `VERÐUR EKKI GERT`
- Date filtering on schedule pages
- FS20 button that opens the shared production folder in Windows Explorer

## Run Locally

```bash
npm install
npm start
```

Default app port:

- `8080` internally
- Windows port 80 can be forwarded to this app with `netsh interface portproxy`

## Data Sources

The app syncs from these shared Excel files:

- `\\fs20.itnet.is\Taeknigolf\Besta Deild 2026\Besta deild karla.xlsx`
- `\\fs20.itnet.is\Taeknigolf\Besta Deild 2026\Besta deild kvenna.xlsx`

## Repository

GitHub: https://github.com/gunnarks/Besta2026
