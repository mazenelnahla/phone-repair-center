# Repair Center

A local repair shop app for phones, computers, appliances, and other items. The app supports English and Arabic and lets each shop set its own name and logo.

## Run locally

Use Node.js 24 and run:

```sh
npm ci
npm start
```

Open [the local app](http://127.0.0.1:5175). On first launch, choose English or Arabic and follow the prompts to activate the subscription, enter the repair center name, and create an administrator account. The app remembers your language. The API listens on loopback port 3005, and the local SQLite database is created under `data/`.

The database starts with an empty repair history, device catalog, and parts inventory. Staff accounts can be created from **Users Management** after sign-in.

## Access from another device

With the app running, open the **Local network address** from the bottom of the sidebar in a browser on another device on the same network, then sign in with a staff or administrator account. The URL includes the port. If the host firewall prompts you, allow access on private networks. Use this HTTP address on a trusted local network.

## Activate a subscription

1. On the host computer, copy the request code for the selected plan from the Repair Center subscription screen.
2. From the standalone `license-generator` project, run `npm start` and open [the license generator](http://127.0.0.1:3000). Paste the request code and generate a license key.
3. Paste the generated key into the Repair Center subscription screen and activate it.

## Repair workflow

1. Use **New Repair Ticket** to enter the customer details, repair category, model or item name, reported issue, and any payment received. Brand is optional. Categories from earlier tickets appear as suggestions, and the dashboard and Repair History support filtering by category.
2. Use **Add Parts** on an open ticket to add parts from the catalog. Administrators manage brand and model suggestions under **Models** and inventory under **Parts Catalog**.
3. Use **Device Pickup** to enter the repair service performed, review parts, set the final labor charge, and close the ticket. Print receipts from the pickup dialog or Repair History.
4. Use **Reports** for completed repair revenue and **Maintenance** for the shop's equipment expenses.

## Parts inventory

In **Parts Catalog**, administrators can select **Add Part** to set a starting quantity or click a stock count to update it. Existing catalog entries start at zero until you enter their on-hand counts.

Adding a part to a repair deducts it immediately. Reducing the quantity or removing a part from an open repair returns it to stock. The dashboard lists parts with zero stock and links administrators to the catalog to restock or remove them.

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
