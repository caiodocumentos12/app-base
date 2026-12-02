/*
  ELECTRON — Empacota o app para Windows/Mac/Linux
  ==================================================
  COMO USAR:
  1. Instale o Node.js (https://nodejs.org)
  2. Na pasta do projeto, rode:
     npm init -y
     npm install electron --save-dev
  3. No package.json, adicione em "scripts":
     "start": "electron electron/main.js"
  4. Rode: npm start

  PARA GERAR O .EXE:
  1. npm install electron-builder --save-dev
  2. No package.json, adicione:
     "build": {
       "appId": "com.meuapp",
       "productName": "Meu App",
       "directories": { "output": "dist" },
       "files": ["src/**/*", "electron/**/*"],
       "win": { "target": "nsis" },
       "mac": { "target": "dmg" }
     }
  3. Rode: npx electron-builder
*/

const { app, BrowserWindow } = require("electron");
const path = require("path");

function criarJanela() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 400,
    minHeight: 600,
    icon: path.join(__dirname, "../src/icon-512.png"),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    },
    titleBarStyle: "hiddenInset",
    backgroundColor: "#1a1a2e",
    show: false
  });

  win.loadFile(path.join(__dirname, "../src/index.html"));

  win.once("ready-to-show", () => win.show());

  // Menu simplificado
  win.setMenuBarVisibility(false);
}

app.whenReady().then(criarJanela);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) criarJanela();
});