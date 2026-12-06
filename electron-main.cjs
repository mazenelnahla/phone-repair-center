const { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, Notification, session, shell, Tray } = require("electron");
const { randomBytes } = require("node:crypto");
const path = require("node:path");

let mainWindow;
let server;
let venue;
let tray;
let quitting = false;
const notifications = new Set();
const isWindows = process.platform === "win32";
const quitRequested = (args) => args.slice(1).includes("--quit-app");

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  const defaultIcon = nativeImage.createFromPath(path.join(
    app.getAppPath(), app.isPackaged ? "dist" : "public", "favicon.png"
  ));
  tray = new Tray(defaultIcon.resize({ width: 32, height: 32 }));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open app", click: showWindow },
    { label: "Close app", click: () => app.quit() },
  ]));
  tray.on("double-click", showWindow);
}

function registerWindowsActions(url) {
  if (app.isPackaged) {
    const registered = app.setUserTasks([{
      program: process.execPath,
      arguments: "--quit-app",
      title: "Close app",
      description: "Quit the app and stop background notifications",
      iconPath: process.execPath,
      iconIndex: 0,
    }]);
    if (!registered) console.warn("Unable to register the Windows taskbar Close app action");
  }

  ipcMain.on("session-alert", (event, alert) => {
    if (event.sender !== mainWindow.webContents || event.senderFrame?.parent ||
        !event.senderFrame || new URL(event.senderFrame.url).origin !== url ||
        typeof alert?.title !== "string" || typeof alert?.body !== "string" ||
        !Notification.isSupported()) return;

    const notification = new Notification({ title: alert.title, body: alert.body, silent: true });
    notifications.add(notification);
    notification.on("click", showWindow);
    for (const eventName of ["click", "close", "failed"]) {
      notification.once(eventName, () => notifications.delete(notification));
    }
    notification.show();
  });
}

function updateVenue(settings) {
  venue = settings;
  if (!tray) return;
  tray.setToolTip(venue?.nameEn || app.getName());
  if (venue?.icon) {
    const icon = nativeImage.createFromBuffer(venue.icon);
    if (!icon.isEmpty()) {
      mainWindow.setIcon(icon);
      tray.setImage(icon.resize({ width: 32, height: 32 }));
    }
  }
}

async function openApp() {
  let url = "http://localhost:5175";

  if (app.isPackaged) {
    process.env.PHONE_REPAIR_DATA_DIR = path.join(app.getPath("userData"), "data");
    const desktopToken = randomBytes(32).toString("hex");
    const { startServer } = await import("./server/app.js");
    server = await startServer({
      port: 37641,
      host: "127.0.0.1",
      staticDir: path.join(app.getAppPath(), "dist"),
      desktopToken,
      onVenueConfigured: updateVenue,
    });
    const { getVenue } = await import("./server/routes/setup.js");
    venue = getVenue();
    url = `http://127.0.0.1:${server.address().port}`;

    session.defaultSession.webRequest.onBeforeSendHeaders(
      { urls: ["http://127.0.0.1/*"] },
      (details, callback) => {
        if (new URL(details.url).origin === url) {
          details.requestHeaders["X-Desktop-Token"] = desktopToken;
        }
        callback({ requestHeaders: details.requestHeaders });
      }
    );
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      ...(isWindows && {
        backgroundThrottling: false,
        preload: path.join(__dirname, "electron-preload.cjs"),
      }),
    },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url: destination }) => {
    if (/^https:\/\/wa\.me\/201[0125]\d{8}$/.test(destination)) {
      shell.openExternal(destination).catch((error) => {
        dialog.showErrorBox("Could not open WhatsApp", error.message);
      });
    }
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, destination) => {
    if (new URL(destination).origin !== url) event.preventDefault();
  });
  if (isWindows) {
    createTray();
    registerWindowsActions(url);
    mainWindow.on("close", (event) => {
      if (quitting) return;
      event.preventDefault();
      mainWindow.hide();
    });
  }
  updateVenue(venue);
  await mainWindow.loadURL(url);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else if (quitRequested(process.argv)) {
  app.quit();
} else {
  if (isWindows) app.setAppUserModelId("com.phonerepaircenter.service");
  app.on("second-instance", (_event, args) => {
    if (quitRequested(args)) {
      app.quit();
      return;
    }
    showWindow();
  });
  app.whenReady().then(openApp).catch((error) => {
    dialog.showErrorBox(`${venue?.nameEn || app.getName()} could not start`, error.message);
    app.quit();
  });
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    quitting = true;
    tray?.destroy();
    tray = undefined;
    for (const notification of notifications) notification.close();
    notifications.clear();
    server?.close();
  });
}
