# Wave Racing: setup and deployment

## Files
- `index.html`: complete single-file game (HTML, CSS and JavaScript together).
- `Code.gs`: Google Apps Script multiplayer API and Google Sheet database.

## Test locally
Camera access requires a secure context. Do not double-click the HTML file if camera permission fails.

1. In this folder, run `python -m http.server 8000`.
2. Open `http://localhost:8000` in Chrome, Edge or Safari.
3. Leave `BACKEND_URL` blank for a local single-player test.

## Create the Google Apps Script backend
1. Go to https://script.google.com and create a **New project**.
2. Replace the editor contents with everything in `Code.gs`.
3. Select `setup` from the function menu and click **Run**.
4. Approve permissions. Open **Execution log** to get the new Google Sheet database URL.
5. Click **Deploy > New deployment**.
6. Choose **Web app**.
7. Set **Execute as** to **Me**.
8. Set **Who has access** to **Anyone** (or the broadest setting your Workspace policy permits).
9. Deploy and copy the URL ending in `/exec`.
10. Open `index.html` and set `const BACKEND_URL = "YOUR_EXEC_URL";`.
11. Host `index.html` over HTTPS (GitHub Pages, Netlify, Firebase Hosting or another HTTPS host).

Every player must open the hosted game, enter a name, and use the same room code. The game polls the Apps Script API every 700 ms and sends motion-derived progress about four times per second.

## Important constraints
- Camera frames remain in the browser; only player name, vehicle, progress, speed and timestamps are sent.
- Google Apps Script and Google Sheets are suitable for classroom demos and small groups, not high-frequency production multiplayer. Keep rooms to roughly 5 players to match the five display lanes.
- Apps Script quotas and Sheet write latency may cause visible delay. For smoother production play, use Firebase Realtime Database or Supabase Realtime.
- Anyone with the deployed web-app URL can call the API. Do not store confidential data. For public deployment, add authentication and server-side race validation.
- iPhone/iPad camera access requires HTTPS and a user tap on **Start camera**.


## Built-in multiplayer QR code
The game now shows a QR code in the race lobby/sidebar. It opens https://creative-hub-creates.github.io/wavetorace/ on another device. Players scan it, then enter the room code displayed by the host. The QR image is embedded directly inside index.html, so no separate image file is required on GitHub Pages.


## Player lobby rules
- The lobby displays every active player name and selected vehicle.
- Rooms accept a maximum of 5 active players.
- The Start Race button is enabled only when at least 2 active players are present.
- Google Apps Script also rejects a sixth active player, so the limit is enforced at the backend as well as in the interface.
