// Opens Excel files away from the page, so a harmful file can't reach the signed-in app.
importScripts('vendor/xlsx.js');
onmessage = e => { try { const w = XLSX.read(e.data); postMessage({ sheets: w.SheetNames.map(s => XLSX.utils.sheet_to_json(w.Sheets[s], { header: 1, raw: false, dateNF: 'yyyy-mm-dd' }).map(r => Array.from(r, c => c == null ? '' : String(c)))) }); } catch { postMessage({ sheets: null }); } };
