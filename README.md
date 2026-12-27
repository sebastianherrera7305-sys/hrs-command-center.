# HRS Temp Command Center

Temperature-log dashboard for Hard Rock Stadium – Safety & Sanitation (Sodexo Live!).

**Live page:** https://sebastianherrera7305-sys.github.io/hrs-command-center./

## What is here

| Path | What it is |
|---|---|
| `index.html` | The whole dashboard (one page). Opens with a work-email sign-in screen. |
| `assets/` | Logo, stadium photo, QR codes for the forms, chart library (d3). |
| `data/live.json` | Supervisor HACCP + team-walk temperature logs, processed. |
| `data/close.json` | Stand close-out inspections, processed. |
| `data/history.json` | Logs from the first events (Nov 25–28), kept for the season view. |
| `tools/engine.py` | Turns the two temperature response sheets (CSV) into `data/live.json`. |
| `tools/close_engine.py` | Turns the close-out response sheet (CSV) into `data/close.json`. |

## How the data updates

1. Supervisors and the team fill in the Google Forms (QR codes in the page).
2. Every hour a scheduled task downloads the three response sheets, runs the two scripts and updates `data/`.
3. If the three response sheets are shared as "Anyone with the link – Viewer", the page reads them directly every minute instead.

Run the scripts by hand:

```
python3 tools/engine.py sup.csv walk.csv data/live.json
python3 tools/close_engine.py close.csv data/close.json
```

## Not included

- The **Reports** tab: it reads Gmail and only works in the Claude version of the dashboard.
- Inspection report PDFs and photos: they stay private.
