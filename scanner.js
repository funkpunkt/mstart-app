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

// Öffnet eine Vollbild-Kameraansicht. Liefert den erkannten Text oder null (abgebrochen).
export function scanQr(title = 'QR-Code scannen') {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'scan';
    ov.innerHTML = `<div class="scan-top"><b>${title}</b><button type="button" class="ghost sm scan-x">Abbrechen</button></div>
      <video playsinline muted></video><div class="scan-frame"></div>
      <p class="scan-msg">Kamera wird gestartet …</p>
      <form class="scan-manual"><input placeholder="oder Nummer eintippen" autocapitalize="characters" autocomplete="off"><button class="sm">OK</button></form>`;
    document.body.append(ov);
    const video = ov.querySelector('video');
    const msg = ov.querySelector('.scan-msg');
    let stream = null; let stop = false;
    const finish = (val) => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
      ov.remove();
      resolve(val);
    };
    ov.querySelector('.scan-x').onclick = () => finish(null);
    ov.querySelector('.scan-manual').onsubmit = (e) => { e.preventDefault(); const v = e.target[0].value.trim(); if (v) finish(v); };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        msg.textContent = 'Keine Kamera verfügbar oder Zugriff verweigert. Nummer bitte eintippen.';
        return;
      }
      if (stop) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.srcObject = stream; await video.play().catch(() => {});
      msg.textContent = 'Code in den Rahmen halten';
      let detect;
      if ('BarcodeDetector' in window) {
        try {
          const bd = new window.BarcodeDetector({ formats: ['qr_code'] });
          detect = async () => (await bd.detect(video))[0]?.rawValue;
        } catch { /* Fallback unten */ }
      }
      if (!detect) {
        try { jsqrLoading ||= loadScript('vendor/jsQR.js'); await jsqrLoading; } catch { msg.textContent = 'Scanner konnte nicht geladen werden. Nummer bitte eintippen.'; return; }
        const c = document.createElement('canvas'); const ctx = c.getContext('2d', { willReadFrequently: true });
        detect = async () => {
          const w = video.videoWidth, h = video.videoHeight;
          if (!w) return null;
          const k = Math.min(1, 640 / Math.max(w, h));
          c.width = w * k; c.height = h * k;
          ctx.drawImage(video, 0, 0, c.width, c.height);
          return window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data;
        };
      }
      const loop = async () => {
        if (stop) return;
        try { const v = await detect(); if (v) { navigator.vibrate?.(60); return finish(v.trim()); } } catch { /* nächster Versuch */ }
        setTimeout(loop, 150);
      };
      loop();
    })();
  });
}

// QR-Code als SVG erzeugen (für Trainings-Fallkarten).
export async function qrSvg(text, px = 240) {
  await loadQrGenerator();
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4, size = n + 2 * m;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="qr" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
