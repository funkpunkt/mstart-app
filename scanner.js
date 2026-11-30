// QR-Scanner über die Kamera. Nutzt BarcodeDetector (Android/Chrome), sonst jsQR (iOS, Firefox).
let jsqrLoading = null;
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('Laden fehlgeschlagen: ' + src));
    document.head.append(s);
  });
}
export function loadQrGenerator() { return window.qrcode ? Promise.resolve() : loadScript('vendor/qrcode.js'); }

// jsQR im Hintergrund vorladen, damit der erste Scan nicht auf das Laden wartet.
export function preloadScanner() { if (!('BarcodeDetector' in window)) jsqrLoading ||= loadScript('vendor/jsQR.js').catch(() => { jsqrLoading = null; }); }

// jsQR-Erkennung: abwechselnd ganzes Bild (bis 1280 px) und vergrößerter Mittelausschnitt, jeweils hell/dunkel invertiert.
function jsqrDetector(video) {
  const c = document.createElement('canvas'); const ctx = c.getContext('2d', { willReadFrequently: true });
  let n = 0;
  return async () => {
    const w = video.videoWidth, h = video.videoHeight;
    if (!w) return null;
    const crop = n++ % 2 === 1;
    const sw = crop ? w * 0.6 : w, sh = crop ? h * 0.6 : h;
    const k = Math.min(1, (crop ? 960 : 1280) / Math.max(sw, sh));
    c.width = Math.round(sw * k); c.height = Math.round(sh * k);
    ctx.drawImage(video, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    return window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'attemptBoth' })?.data;
  };
}

// Öffnet eine Vollbild-Kameraansicht. Liefert den erkannten Text oder null (abgebrochen).
// Mit onCode(text) → { done, msg } bleibt der Scanner für mehrere Codes offen (Listen einsammeln).
export function scanQr(title = 'QR-Code scannen', { onCode, manual = true } = {}) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'scan';
    ov.innerHTML = `<div class="scan-top"><b>${title}</b><button type="button" class="ghost sm scan-x">${onCode ? 'Fertig' : 'Abbrechen'}</button></div>
      <video playsinline muted></video><div class="scan-frame"></div>
      <p class="scan-msg" role="status">Kamera wird gestartet …</p>
      ${manual ? '<form class="scan-manual"><input placeholder="oder Nummer eintippen" autocapitalize="characters" autocomplete="off"><button class="sm">OK</button></form>' : ''}`;
    document.body.append(ov);
    const video = ov.querySelector('video');
    const msg = ov.querySelector('.scan-msg');
    let stream = null; let stop = false; let last = '';
    const finish = (val) => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
      ov.remove();
      resolve(val);
    };
    ov.querySelector('.scan-x').onclick = () => finish(null);
    if (manual) ov.querySelector('.scan-manual').onsubmit = (e) => { e.preventDefault(); const v = e.target[0].value.trim(); if (v) finish(v); };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      } catch {
        msg.textContent = 'Keine Kamera verfügbar oder Zugriff verweigert.' + (manual ? ' Nummer bitte eintippen.' : '');
        return;
      }
      if (stop) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.srcObject = stream; await video.play().catch(() => {});
      let detect;
      if ('BarcodeDetector' in window) {
        try {
          const bd = new window.BarcodeDetector({ formats: ['qr_code'] });
          detect = async () => (await bd.detect(video))[0]?.rawValue;
        } catch { /* Fallback unten */ }
      }
      if (!detect) {
        msg.textContent = 'Scanner wird geladen …';
        try { jsqrLoading ||= loadScript('vendor/jsQR.js'); await jsqrLoading; } catch {
          jsqrLoading = null;
          msg.textContent = 'Scanner konnte nicht geladen werden.' + (manual ? ' Nummer bitte eintippen.' : ''); return;
        }
        detect = jsqrDetector(video);
      }
      if (stop) return;
      msg.textContent = 'Kamera bereit – suche Code …';
      const loop = async () => {
        if (stop) return;
        try {
          const v = (await detect())?.trim();
          if (v && v !== last) {
            last = v; navigator.vibrate?.(60);
            if (!onCode) return finish(v);
            const r = onCode(v) || {};
            if (r.msg) msg.textContent = r.msg;
            if (r.done) return finish(v);
          }
        } catch { /* nächster Versuch */ }
        setTimeout(loop, 120);
      };
      loop();
    })();
  });
}

// QR-Code als SVG erzeugen (für Trainings-Fallkarten).
export async function qrSvg(text, px = 240, ecc = 'M') {
  await loadQrGenerator();
  const q = window.qrcode(0, ecc); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4, size = n + 2 * m;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="qr" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
