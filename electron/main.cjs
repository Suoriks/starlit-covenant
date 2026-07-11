const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const isDev = process.env.VITE_DEV_SERVER_URL || !app.isPackaged;
const devServerUrl = process.env.VITE_DEV_SERVER_URL || "http://127.0.0.1:5174";
const productionEntry = path.join(__dirname, "../dist/index.html");

function isAllowedNavigation(targetUrl) {
  try {
    const target = new URL(targetUrl);
    if (isDev) {
      return target.origin === new URL(devServerUrl).origin;
    }
    const productionUrl = new URL(pathToFileURL(productionEntry).href);
    return (
      target.protocol === productionUrl.protocol &&
      target.host === productionUrl.host &&
      target.pathname === productionUrl.pathname &&
      target.search === ""
    );
  } catch {
    return false;
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1180,
    minHeight: 720,
    backgroundColor: "#101317",
    title: "Starlit Covenant",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      devTools: Boolean(isDev)
    }
  });

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, targetUrl) => {
    if (!isAllowedNavigation(targetUrl)) {
      event.preventDefault();
    }
  });

  if (isDev) {
    window.loadURL(devServerUrl);
  } else {
    window.loadFile(productionEntry);
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
