// Barcode scanning: the browser's own detector where there is one, ZXing elsewhere (iPhone, Firefox).
const Scan = (() => {
  let stream, on = false, turn = 0;
  const isbn = s => { s = String(s || '').replace(/[^\dX]/gi, '').toUpperCase(); if (/^97[89]\d{10}$/.test(s)) return [...s].reduce((t, c, i) => t + c * (i % 2 ? 3 : 1), 0) % 10 ? '' : s;
    if (/^\d{9}[\dX]$/.test(s) && [...s].reduce((t, c, i) => t + (c === 'X' ? 10 : +c) * (10 - i), 0) % 11 === 0) { const b = '978' + s.slice(0, 9), n = [...b].reduce((t, c, i) => t + c * (i % 2 ? 3 : 1), 0); return b + (10 - n % 10) % 10; } return ''; };
  const zx = async () => { if (!window.ZXing) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/zxing.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const r = new ZXing.MultiFormatReader(); r.setHints(new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13]], [ZXing.DecodeHintType.TRY_HARDER, true]]));
    return c => { const l = new ZXing.HTMLCanvasElementLuminanceSource(c); for (const B of [ZXing.HybridBinarizer, ZXing.GlobalHistogramBinarizer]) try { return r.decodeWithState(new ZXing.BinaryBitmap(new B(l))).getText(); } catch {} return ''; }; };
  // Finds an ISBN barcode in a photo, at several sizes and turned sideways. '' when there is none.
  async function photo(file) { const m = await createImageBitmap(file), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    if ('BarcodeDetector' in window) try { for (const b of await new BarcodeDetector({ formats: ['ean_13'] }).detect(m)) if (isbn(b.rawValue)) return isbn(b.rawValue); } catch {}
    const read = await zx(); for (const size of [1200, 700, 2000]) for (const side of [0, 1]) { const k = Math.min(1, size / Math.max(m.width, m.height)), w = Math.round(m.width * k), h = Math.round(m.height * k); c.width = side ? h : w; c.height = side ? w : h; if (side) { x.translate(h, 0); x.rotate(Math.PI / 2); } x.drawImage(m, 0, 0, w, h); const i = isbn(read(c)); if (i) return i; await new Promise(r => setTimeout(r)); }
    return ''; }
  async function reader() {
    if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats().catch(() => [])).includes('ean_13')) { const d = new BarcodeDetector({ formats: ['ean_13'] }); return async v => (await d.detect(v)).map(x => x.rawValue); }
    const read = await zx(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    return async v => { const w = v.videoWidth, h = v.videoHeight; c.width = w; c.height = h * .5; x.drawImage(v, 0, h * .25, w, h * .5, 0, 0, c.width, c.height); return [read(c)]; };
  }
  async function start(video, found) { stop(); const my = ++turn; on = true;
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
    if (!on || my !== turn) return s.getTracks().forEach(t => t.stop()); stream = s; video.srcObject = s; await video.play(); const read = await reader();
    (async () => { while (on && my === turn) { if (video.videoWidth) for (const t of await read(video).catch(() => [])) { const i = isbn(t); if (i) found(i); } await new Promise(r => setTimeout(r, 180)); } })(); }
  function stop() { on = false; turn++; stream?.getTracks().forEach(t => t.stop()); stream = null; }
  return { start, stop, isbn, photo };
})();
