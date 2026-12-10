const pickBtn = document.getElementById('pick');
const startBtn = document.getElementById('start');
const folderEl = document.getElementById('folder');
const levelEl = document.getElementById('level');
const levelValue = document.getElementById('levelValue');
const bar = document.getElementById('bar');
const resultEl = document.getElementById('result');

let folder = null;

const fmt = (bytes) =>
  bytes > 1024 * 1024
    ? (bytes / 1024 / 1024).toFixed(2) + ' مگابایت'
    : (bytes / 1024).toFixed(1) + ' کیلوبایت';

levelEl.addEventListener('input', () => (levelValue.textContent = levelEl.value));

pickBtn.addEventListener('click', async () => {
  const selected = await window.api.selectFolder();
  if (!selected) return;
  folder = selected;
  folderEl.textContent = folder;
  startBtn.disabled = false;
  resultEl.textContent = '';
});

window.api.onProgress(({ done, total }) => {
  bar.max = total;
  bar.value = done;
});

startBtn.addEventListener('click', async () => {
  startBtn.disabled = pickBtn.disabled = true;
  resultEl.textContent = 'در حال پردازش...';
  bar.hidden = false;
  bar.value = 0;

  try {
    const r = await window.api.compress(folder, Number(levelEl.value));
    if (r.total === 0) {
      resultEl.textContent = 'هیچ تصویری در این پوشه پیدا نشد.';
    } else {
      const saved = r.before ? Math.round((1 - r.after / r.before) * 100) : 0;
      resultEl.innerHTML =
        `✅ ${r.total - r.failed} تصویر از ${r.total} فشرده شد` +
        (r.failed ? ` (${r.failed} خطا)` : '') +
        `<br>حجم قبل: ${fmt(r.before)}` +
        `<br>حجم بعد: ${fmt(r.after)} (${saved}٪ کاهش)` +
        `<br><span style="direction:ltr;display:inline-block;font-size:12px;color:#555">${r.outDir}</span>`;
    }
  } catch (e) {
    resultEl.textContent = 'خطا: ' + e.message;
  }

  startBtn.disabled = pickBtn.disabled = false;
});
