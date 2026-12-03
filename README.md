# Best Dress Award Voting

QR code voting for an annual dinner, built with Google Apps Script and Google Sheets.

- Staff scan a QR code and vote for one female and one male by photo
- One vote per staff ID
- Organiser panel to add photos, open or close voting and reveal winners
- Projector screen showing the QR code, then the top 3 female and male

![Winners screen with placeholder photos and made-up votes](docs/winners-screen.png)

## Setup

1. Create a Google Sheet and open **Extensions > Apps Script**.
2. Copy `src/Code.gs` into `Code.gs`.
3. Add an HTML file named `Index` and copy in `src/Index.html`.
4. In **Project Settings > Script properties**, add `ADMIN_PIN` with your own long PIN.
5. **Deploy > New deployment > Web app**: execute as **Me**, access **Anyone**.

`src/appsscript.json` is only needed if you deploy with [clasp](https://github.com/google/clasp).

## Pages

| Page | URL |
|---|---|
| Staff voting | `<web app URL>` |
| Organiser | `<web app URL>?page=admin` |
| Projector | `<web app URL>?page=screen` |

## On the night

1. Add candidates and photos on the organiser page.
2. Click **Open voting** and show the projector screen.
3. Click **Close voting**, then **Reveal winners**.

## Limitations

- Staff IDs are not checked against a staff list.
- The Sheet records which staff ID voted for whom, so restrict access to it.
- Tied candidates share a rank, so more than three may appear.
- Do not commit real staff photos or staff IDs to this repository.

## Test

`npm install`, `npx playwright install chromium`, then `npm test`. The test uses a simulated Google backend, so also do a trial run on the real deployment.
