const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const sharp = require('sharp');

const EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'];
// سطح ۱ = کمترین فشرده‌سازی (کیفیت بالا) ... سطح ۱۰ = بیشترین فشرده‌سازی
const QUALITY = [90, 80, 72, 64, 56, 48, 40, 32, 25, 18];
const OUTPUT_FOLDER = 'compressed';

function createWindow() {
  const win = new BrowserWindow({
    width: 520,
    height: 520,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile('index.html');
}

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('compress', async (event, folder, level) => {
  const quality = QUALITY[Math.min(10, Math.max(1, level)) - 1];
  const outDir = path.join(folder, OUTPUT_FOLDER);
  await fs.mkdir(outDir, { recursive: true });

  const entries = await fs.readdir(folder, { withFileTypes: true });
  const files = entries.filter(
    (e) => e.isFile() && EXTENSIONS.includes(path.extname(e.name).toLowerCase())
  );

  let before = 0;
  let after = 0;
  let failed = 0;
  let done = 0;

  for (const file of files) {
    const src = path.join(folder, file.name);
    const dest = path.join(outDir, file.name);
    const ext = path.extname(file.name).toLowerCase();

    try {
      let img = sharp(src).rotate();
      if (ext === '.jpg' || ext === '.jpeg') img = img.jpeg({ quality, mozjpeg: true });
      else if (ext === '.png') img = img.png({ quality, palette: true, compressionLevel: 9, effort: 8 });
      else if (ext === '.webp') img = img.webp({ quality });
      else img = img.tiff({ quality, compression: 'jpeg' });

      const buffer = await img.toBuffer();
      const originalSize = (await fs.stat(src)).size;

      // اگر نتیجه بزرگ‌تر شد، فایل اصلی کپی می‌شود
      if (buffer.length < originalSize) {
        await fs.writeFile(dest, buffer);
        after += buffer.length;
      } else {
        await fs.copyFile(src, dest);
        after += originalSize;
      }
      before += originalSize;
    } catch (err) {
      failed++;
    }

    done++;
    event.sender.send('progress', { done, total: files.length });
  }

  return { total: files.length, failed, before, after, outDir };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
