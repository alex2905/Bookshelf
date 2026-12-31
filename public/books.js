// Matching books, reading import files, and looking up details and covers.
const Books = (() => {
  const vol = /^(?:(?:vol|volume|band|bd|teil|part|제)?\.?\s*\d+\s*(?:권|부)?|상|중|하)$/i;
  const flat = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const who = a => { a = String(a || '').replace(/[:;|&\/].*$|\s(?:and|und)\s.*$/i, ''); const p = a.split(',').map(x => x.trim()).filter(Boolean); if (p.length > 1 && /\s/.test(p[0])) a = p[0];
    return a.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 1 || /[^a-z]/.test(x)).sort().join(''); };
  const bare = t => String(t || '').replace(/[(\[]([^)\]]*)[)\]]/g, (m, x) => vol.test(x.trim()) ? x : ' ').trim() || String(t || '');
  // Same title and first author means the same book, whatever the format.
  const key = b => flat(bare(b.title)) + '|' + who(b.author);

  /* import files */
  const H = { title: ['title','book title','book','name','titel','buchtitel','제목','책 제목','책제목','도서명','도서 제목','도서제목','서명','책이름','책 이름'], author: ['author','authors','primary author','autor','autoren','저자','저자명','지은이','작가','글쓴이'], isbn: ['isbn13','isbn/uid','isbn','isbn_13','isbn-13'], rating: ['my rating','star rating','rating','bewertung','평점','별점'], started: ['date started','started','start date','begonnen am','시작일','독서 시작일','읽기 시작한 날'], finished: ['date read','last date read','finished','date finished','end date','gelesen am','읽은 날짜','읽은 날','읽은날','완독일','완독 날짜','종료일','독서 종료일','다 읽은 날'], status: ['exclusive shelf','read status','status','상태','독서 상태','독서상태'], asin: ['asin'], format: ['format','binding','형식','type'], note: ['private notes','note','notes','notiz','메모','한줄평','서평'], url: ['link','url'], cover: ['cover'], lend: ['can borrow'], earlier: ['earlier readings'] };
  const status = s => { s = String(s || '').toLowerCase(); return !s ? '' : /want|to-read|wish|unread|읽고\s*싶|읽을/.test(s) ? 'want' : /current|reading|progress|읽는|읽고\s*있/.test(s) ? 'reading' : /read|finish|done|complet|gelesen|읽은|완독|다 읽/.test(s) ? 'read' : ''; };
  const formats = s => { s = String(s || '').toLowerCase(); return [[/kindle/, 'kindle'], [/audi|hörbuch|오디오/, 'audio'], [/ebook|e-book|epub|전자/, 'ebook'], [/paper|hard|mass|taschen|gebunden|종이/, 'paper']].filter(x => x[0].test(s)).map(x => x[1]); };
  const day = s => { const m = String(s || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); if (!m) return ''; const [y, mo, d] = [+m[1], +m[2], +m[3]], t = new Date(Date.UTC(y, mo - 1, d)); return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
  const https = s => /^https:\/\//.test(s) ? s : '';
  function rows(txt) { txt = txt.replace(/^\ufeff/, ''); const l = txt.split('\n')[0], sep = ['\t', ';', ','].sort((a, b) => l.split(b).length - l.split(a).length)[0], out = []; let r = [], c = '', q = false;
    for (let i = 0; i < txt.length; i++) { const x = txt[i]; if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && (c === '' || c === '=')) q = true; else if (x === sep) { r.push(c); c = ''; } else if (x === '\n') { r.push(c.replace(/\r$/, '')); out.push(r); r = []; c = ''; } else c += x; }
    if (c || r.length) { r.push(c); out.push(r); } return out; }
  function table(rs, pick) { let h = -1, ix = {}; if (pick) { h = pick.header ? 0 : -1; ix = pick.columns; } for (let i = 0; !pick && i < Math.min(8, rs.length) && h < 0; i++) { const hd = rs[i].map(x => String(x ?? '').trim().toLowerCase()); ix = {}; for (const k in H) for (const n of H[k]) { const p = hd.indexOf(n); if (p >= 0) { ix[k] = p; break; } } if ('title' in ix) h = i; }
    if (h < 0 && !pick) return null; const g = (r, k) => k in ix ? String(r[ix[k]] ?? '').trim() : '';
    return rs.slice(h + 1).map(r => { const asin = /^[A-Z0-9]{10}$/.test(g(r, 'asin')) ? g(r, 'asin') : '', f = formats(g(r, 'format'));
      return { title: g(r, 'title').slice(0, 300), author: g(r, 'author').replace(/[:;]\s*$/, '').slice(0, 200), isbn: g(r, 'isbn').replace(/[^\dX]/gi, '').slice(0, 13), rating: Math.min(5, Math.max(0, Math.round(+g(r, 'rating').replace(',', '.') || 0))), started: day(g(r, 'started')), finished: day(g(r, 'finished')), status: status(g(r, 'status')), asin, formats: f.length ? f : asin ? ['kindle'] : [], note: g(r, 'note').slice(0, 2000), url: https(g(r, 'url')), cover: https(g(r, 'cover')), lend: g(r, 'lend') === 'yes', earlier: g(r, 'earlier').split(';').map(x => x.split('/').map(day)).filter(x => x[0] || x[1]).map(([started, finished]) => ({ started: started || '', finished: finished || '' })) }; }).filter(b => b.title); }
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function file(f) { const buf = await f.arrayBuffer();
    if (/\.xlsx?$/i.test(f.name)) { if (!window.XLSX) await script('vendor/xlsx.js'); const w = XLSX.read(buf); for (const s of w.SheetNames) { const r = table(XLSX.utils.sheet_to_json(w.Sheets[s], { header: 1, raw: false, dateNF: 'yyyy-mm-dd' })); if (r) return r; } return { ask: XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { header: 1, raw: false, dateNF: 'yyyy-mm-dd' }).filter(x => x.length) }; }
    let s; const b = new Uint8Array(buf), u16 = b[0] === 255 && b[1] === 254 ? 'utf-16le' : b[0] === 254 && b[1] === 255 ? 'utf-16be' : ''; try { s = new TextDecoder(u16 || 'utf-8', { fatal: true }).decode(buf); } catch { s = new TextDecoder('euc-kr').decode(buf); } const all = rows(s).filter(x => x.some(y => y.trim())); return table(all) || { ask: all }; }
  const text = s => { const t = table(rows(s)); return t?.length ? t : s.split('\n').filter(x => x.trim()).map(x => { const p = x.split(/\t|\s[-–—]\s/); return { title: p[0].trim().slice(0, 300), author: (p[1] || '').trim().slice(0, 200), formats: [] }; }); };

  /* lookups: Open Library, then Google Books, then the German National Library */
  const get = async u => { const a = new AbortController(), t = setTimeout(() => a.abort(), 9000); try { const r = await fetch(u, { signal: a.signal }); if (!r.ok) throw Error(r.status); return r; } finally { clearTimeout(t); } };
  const quiet = p => p.catch(() => null);
  const gkey = () => window.CONFIG?.googleBooksKey ? '&key=' + encodeURIComponent(window.CONFIG.googleBooksKey) : '';
  const olCover = id => id > 0 ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : '';
  const google = async q => { const v = (await (await get(`https://www.googleapis.com/books/v1/volumes?maxResults=3&q=${encodeURIComponent(q)}${gkey()}`)).json()).items || []; return v.map(x => x.volumeInfo).map(i => ({ title: [i.title, i.subtitle].filter(Boolean).join(': '), short: i.title, author: (i.authors || []).join(', '), cover: (i.imageLinks?.thumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', '') })); };
  const open = async isbn => { const b = Object.values(await (await get(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`)).json())[0]; return b && { title: b.title, author: (b.authors || []).map(a => a.name).join(', '), cover: b.cover?.medium || '' }; };
  const dnb = async isbn => { const x = new DOMParser().parseFromString(await (await get(`https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&recordSchema=oai_dc&maximumRecords=1&query=isbn%3D${isbn}`)).text(), 'text/xml'), f = n => x.getElementsByTagNameNS('*', n)[0]?.textContent || ''; return f('title') && { title: f('title').replace(/^\[[^\]]*\] ; /, '').split(' / ')[0].replace(/ : /g, ': '), author: f('creator').replace(/\s*\[.*$/, ''), cover: '' }; };
  // Korean books come from our own server function, once it has a Kakao key.
  let noKorean = false; const hangul = s => /[가-힣]/.test(s || ''), krIsbn = i => /^97(889|911)/.test(i || '');
  const korean = async b => { if (noKorean) return []; const d = await Store.fn('korean-books', b); if (!d || d.off) { noKorean = true; return []; } return (d.books || []).filter(x => x && x.title).map(x => ({ title: String(x.title).slice(0, 300), author: String(x.author || '').slice(0, 200), isbn: String(x.isbn || ''), cover: https(String(x.cover || '')) })); };
  async function byIsbn(isbn) { if (krIsbn(isbn)) { const k = (await korean({ isbn }))[0]; if (k) return k; } const o = await quiet(open(isbn)); if (o?.cover) return o; const g = (await quiet(google('isbn:' + isbn)))?.[0]; const b = o || g || await quiet(dnb(isbn)); return b && { title: b.title, author: b.author || g?.author || '', cover: b.cover || g?.cover || '' }; }
  // Suggestions for a typed name that is not on the shelf.
  async function search(q) { const seen = new Set(), out = [], add = b => { const k = key(b); if (b.title && !seen.has(k)) { seen.add(k); out.push(b); } };
    const kr = hangul(q) ? await korean({ query: q }) : []; kr.forEach(add); const [o, g] = await Promise.all([quiet(get(`https://openlibrary.org/search.json?limit=5&fields=title,author_name,cover_i&q=${encodeURIComponent(q)}`).then(x => x.json())), quiet(google(q))]);
    (o?.docs || []).forEach(d => add({ title: String(d.title || '').slice(0, 300), author: (d.author_name || []).slice(0, 2).join(', ').slice(0, 200), cover: olCover(d.cover_i) })); (g || []).forEach(b => add({ title: b.title.slice(0, 300), author: b.author.slice(0, 200), cover: b.cover })); return out.slice(0, 5); }
  const ol = async p => ((await (await get('https://openlibrary.org/search.json?limit=6&fields=title,author_name,cover_i&' + p)).json()).docs || []).map(d => ({ title: String(d.title || '').slice(0, 300), author: (d.author_name || []).slice(0, 2).join(', ').slice(0, 200), all: (d.author_name || []).join(' '), cover: olCover(d.cover_i) })).filter(d => d.title);
  const look = async q => [...(hangul(q) ? await korean({ query: q }) : []), ...(await quiet(ol('q=' + encodeURIComponent(q)))) || []];
  // Is this title and author a real book? Gives its cover, and the catalogue's spelling if ours was slightly off.
  async function check(b) { const en = encodeURIComponent, ti = bare(b.title).split(/[:–—]| - /)[0].trim(), latin = s => /[a-z]/i.test(s), other = (x, y) => x && y && latin(x) !== latin(y);
    const good = d => same(b, d.title, d.all ?? d.author) || flat(ti) === flat(d.title) && (!b.author || other(b.author, d.author)), pick = l => { const g = (l || []).filter(good); return g.find(d => d.cover) || g[0]; };
    const mk = d => ({ author: b.author || d.author, cover: d.cover || '' });
    if (hangul(ti)) { const k = pick(await korean({ query: `${ti} ${hangul(b.author) ? b.author : ''}`.trim() })); if (k) return mk(k); }
    let d = pick(await quiet(ol(`title=${en(ti)}${b.author ? '&author=' + en(b.author.split(/[,;&]/)[0]) : ''}`))); if (d?.cover) return mk(d);
    const more = await look(`${ti} ${b.author}`), e = pick(more); if (e && (e.cover || !d)) return mk(e); if (d) return mk(d);
    const g = pick((await quiet(google(`intitle:"${ti}"${b.author ? ` inauthor:"${b.author.split(/[,;&]/)[0]}"` : ''}`)) || []).map(x => ({ ...x, title: x.short || x.title }))); if (g) return mk(g);
    const w = s => new Set(String(s || '').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 2)), A = w(ti), P = w(b.author); for (const c of more) { const B = w(c.title.split(':')[0]), n = [...A].filter(x => B.has(x)).length; if (n >= 2 && n / Math.max(A.size, B.size) >= .7 && [...w(c.all)].some(x => P.has(x))) return { title: c.title, author: c.author, cover: c.cover }; }
    return null; }
  // A cover counts only when title and author both match, so a wrong one is never shown.
  const same = (b, t, a) => { const cut = s => flat(bare(s).split(/[:–—]| - /)[0]), x = flat(bare(b.title)), y = flat(bare(t)); if (!x || !(x === y || x === cut(t) || cut(b.title) === y)) return false;
    const n = s => new Set(String(s || '').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(z => z.length > 1)), p = n(b.author), q = n(a); return !!p.size && [...p].some(z => q.has(z)); };
  async function cover(b) { if (hangul(b.title) || krIsbn(b.isbn)) { const k = await korean(krIsbn(b.isbn) ? { isbn: b.isbn } : { query: `${bare(b.title)} ${hangul(b.author) ? b.author : ''}`.trim() }), f = k.find(x => x.cover && (krIsbn(b.isbn) || flat(bare(x.title)) === flat(bare(b.title)))); if (f) return f.cover; }
    let failed = 0; const t = p => p.catch(() => { failed++; return null; });
    if (b.isbn) { const o = await t(open(b.isbn)); if (o?.cover) return o.cover; const g = (await t(google('isbn:' + b.isbn)))?.[0]; if (g?.cover) return g.cover; }
    const ti = bare(b.title).split(/[:–—]| - /)[0].trim(), au = String(b.author || '').split(/[;&:]/)[0].trim(); if (!au) return '';
    const r = await t(get(`https://openlibrary.org/search.json?limit=5&fields=title,author_name,cover_i&title=${encodeURIComponent(ti)}&author=${encodeURIComponent(au)}`).then(x => x.json()));
    for (const d of r?.docs || []) if (d.cover_i > 0 && same(b, d.title, (d.author_name || []).join(' '))) return olCover(d.cover_i);
    for (const g of await t(google(`intitle:"${ti}" inauthor:"${au}"`)) || []) if (g.cover && same(b, g.short, g.author)) return g.cover;
    if (failed && !r) throw Error('offline'); return ''; }
  return { flat, key, file, table, text, byIsbn, search, look, check, cover };
})();
