# Phone Repair Center

A local repair shop app adapted from the PlayStation reservation dashboard. It keeps the dashboard, sidebar, light and dark themes, and English and Arabic navigation.

## Run locally

Use Node.js 24 and run:

```sh
npm ci
npm start
```

Open [the local app](http://127.0.0.1:5175). On first launch, choose English or Arabic, then enter the repair center name and create an administrator account. The app remembers your language. The API listens on loopback port 3005, and the local SQLite database is created under `data/`.

## Activate a subscription

1. After completing first-run setup, copy the request code for the selected plan from the Phone Repair Center subscription screen.
2. From the standalone `license-generator` project, run `npm start` and open [the license generator](http://127.0.0.1:3000). Paste the request code and generate a license key.
3. Paste the generated key into the Phone Repair Center subscription screen and activate it.

## Repair workflow

1. Use **New Repair Ticket** to enter a customer's contact details, phone model, reported issue, and estimated labor.
2. Use **Add Parts** on an open ticket to add parts from the catalog. Administrators manage phone model suggestions and the parts catalog.
3. Use **Device Pickup** to enter the repair service performed, review parts, set the final labor charge, and close the ticket. Print receipts from the pickup dialog or Repair History.
4. Use **Reports** for completed repair revenue and **Maintenance** for the shop's equipment expenses.

## Parts inventory

Set starting quantities and update on-hand counts in **Admin Settings → Parts Catalog**. Existing catalog entries start at zero until you enter their on-hand counts.

Adding a part to a repair deducts it immediately. Reducing the quantity or removing a part from an open repair returns it to stock. The dashboard lists parts with zero stock and links administrators to the catalog to restock or remove them.

This starter is intended for local use. Its staff screens reuse the source project's local account flow.

## Build

```sh
npm run build
npx tsc --noEmit
```

## Build the Windows installer

On a 64-bit Windows machine with Node.js 24, open PowerShell in the repository root and run:

```powershell
npm ci
npm run electron:build
```

The build compiles the web app and packages it with Electron as an x64 NSIS installer. The installer is saved to `release/Phone-Repair-Center-Setup-<version>-x64.exe`, where `<version>` comes from `package.json`. Double-click the generated `.exe` on Windows and follow the setup wizard.
