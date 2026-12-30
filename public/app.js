{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ST = { read: 'Read', reading: 'Reading', want: 'Want to read' }, FM = { paper: 'Paper', kindle: 'Kindle', ebook: 'Other ebook', audio: 'Audiobook' };
const SO = { title: 'Title A–Z', author: 'Author A–Z', finished: 'Recently finished', rating: 'Best rated', created: 'Recently added' };
const C = [['#e8434f','#fff'],['#1f6f8b','#fff'],['#f7f0df','#26123a'],['#26123a','#ffd23f'],['#f28c28','#26123a'],['#8c2f6b','#fff'],['#9ad1d4','#26123a'],['#3557b7','#fff'],['#f4a6b8','#26123a']];
const key = Books.key, hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; }, col = b => C[hash(key(b)) % C.length];
let view = 'mine', me, people = [], books = [], code = '', found = [], editId = null, infKey = '', signup = false, hunting = false, loadedAt = 0;
const mine = () => books.filter(b => b.owner === me), nm = id => id === me ? 'You' : people.find(p => p.id === id)?.name || 'Someone', n1 = n => n === 1 ? '1 book' : n + ' books';
const readAt = b => b.url || (/^[A-Z0-9]{10}$/.test(b.asin || '') ? 'https://read.amazon.com/?asin=' + b.asin : '');
const opts = (o, first) => (first ? `<option value="">${first}</option>` : '') + Object.entries(o).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('');
const keep = (el, h) => { const v = el.value; el.innerHTML = h; el.value = v; if (el.selectedIndex < 0) el.selectedIndex = 0; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
$('fs').innerHTML = opts(ST, 'Any status'); $('ff').innerHTML = opts(FM, 'Any format'); $('so').innerHTML = opts(SO); $('rs').innerHTML = $('e-status').innerHTML = opts(ST); $('rf').innerHTML = opts(FM);
$('e-f').innerHTML = Object.entries(FM).map(([k, v]) => `<label class="tick"><input type="checkbox" id="e-f-${k}">${v}</label>`).join('');
try { $('look').value = localStorage.getItem('look') || 'cover'; } catch {}

let tt; function toast(s, undo) { clearTimeout(tt); const e = $('toast'); (document.querySelector('dialog[open]') || document.body).append(e); e.hidden = false; e.firstElementChild.textContent = s; const b = e.lastElementChild; b.hidden = !undo; b.onclick = () => { e.hidden = true; undo(); }; tt = setTimeout(() => { e.hidden = true; document.body.append(e); }, 7000); }
const oops = e => { console.error(e); toast('Not saved. Check your connection and try again.'); };
function close(d) { if ($('toast').closest('dialog')) document.body.append($('toast')); d.close(); }
function confirmIt(h, p, btn, fn) { $('hy').textContent = h; $('ytxt').textContent = p; $('yes').textContent = btn; $('yes').onclick = async () => { $('yes').disabled = true; try { await fn(); close($('dyes')); } catch (e) { oops(e); } $('yes').disabled = false; }; $('dyes').showModal(); }

/* drawing */
// Only a paper copy someone owns can be lent.
const canLend = b => b.lend && b.formats.includes('paper') && b.status !== 'want';
const tags = b => { const t = [], f = b.formats; if (b.status === 'want') return [['', 'Wants to read']]; if (f.includes('paper')) t.push(canLend(b) ? ['lend', 'Paper, to borrow'] : ['', 'Paper, not lending']); if (f.includes('kindle') || f.includes('ebook')) t.push(['dig', 'E-book']); if (f.includes('audio')) t.push(['dig', 'Audiobook']); return t; };
const tagged = b => tags(b).map(([c, s]) => `<span class="tag ${c}">${s}</span>`).join(' ');
const mark = b => b.status === 'want' ? '' : canLend(b) ? '<span class="tag lend">To lend</span>' : b.formats.includes('paper') ? '<span class="tag">Paper</span>' : b.formats.length ? `<span class="tag dig">${b.formats.includes('audio') && b.formats.length === 1 ? 'Audio' : 'E-book'}</span>` : '';
const pic = (b, m) => `<span class="cv" aria-hidden="true" style="--c:${col(b)[0]};--t:${col(b)[1]}"><b>${esc(b.title)}</b><small>${esc(b.author)}</small>${/^https:\/\//.test(b.cover || '') ? `<img src="${esc(b.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}${m ? mark(b) : ''}</span>`;
document.addEventListener('error', e => { if (e.target.matches?.('.cv img')) e.target.remove(); }, true);
const pass = b => { const n = Books.flat($('q').value); return (!n || [b.title, b.author, b.note, b.isbn].some(x => Books.flat(x).includes(n))) && (!$('fs').value || b.status === $('fs').value) && (!$('ff').value || b.formats.includes($('ff').value)); };
const cmp = (a, b) => { const s = $('so').value, c = (x, y) => String(x || '').localeCompare(String(y || '')); return (s === 'author' ? c(a.author || '\uffff', b.author || '\uffff') : s === 'finished' ? c(b.finished, a.finished) : s === 'rating' ? b.rating - a.rating : s === 'created' ? c(b.created, a.created) : 0) || c(a.title, b.title); };
function group() { const g = new Map(); for (const b of books) { const k = key(b); g.has(k) ? g.get(k).push(b) : g.set(k, [b]); } return g; }
function render() {
  const my = mine(), all = view === 'all', y = today().slice(0, 4);
  document.querySelectorAll('nav button').forEach(b => { b.setAttribute('aria-selected', b.dataset.v === view); b.hidden = Store.local && b.dataset.v === 'all'; });
  $('count').textContent = `${n1(my.length)}, ${my.filter(b => b.status === 'read' && (b.finished || '').startsWith(y)).length} finished this year`;
  $('tools').hidden = view === 'people' || view === 'mine' && !my.length; $('fp').hidden = $('lendw').hidden = !all; $('look').hidden = view !== 'mine';
  $('shelf').hidden = view !== 'mine' || !my.length; $('list').hidden = !all; $('ppl').hidden = view !== 'people'; $('foot').hidden = view !== 'mine' || !my.length; $('empty').hidden = true;
  $('covers').hidden = !my.some(b => !b.cover); $('covers').disabled = hunting;
  const say = h => { $('empty').hidden = false; $('empty').innerHTML = h; };
  if (view === 'mine') { const r = my.filter(pass).sort(cmp), cov = $('look').value === 'cover'; $('shelf').className = cov ? 'covers' : '';
    $('shelf').innerHTML = r.map(b => `<button data-id="${esc(b.id)}" aria-label="${esc([b.title, b.author, ...tags(b).map(t => t[1])].filter(Boolean).join(', '))}">${cov ? pic(b, true) : `<span class="sp ${b.formats.includes('paper') ? '' : 'k'}" style="--c:${col(b)[0]};--t:${col(b)[1]};--h:${150 + hash(b.title) % 50}px;--w:${34 + Math.min(20, b.title.length / 3 | 0)}px"><b>${esc(b.title)}</b></span>`}</button>`).join('');
    if (!my.length) say('<h2>Your shelf is empty</h2><p>Scan the barcode on a paper book, or upload your Kindle list.</p>'); else if (!r.length) say('No books match.'); }
  if (all) { const g = group(); keep($('fp'), opts(Object.fromEntries(people.map(p => [p.id, nm(p.id)])), 'Any person')); const p = $('fp').value, l = $('fl').checked, r = [...g.values()].filter(x => x.some(b => pass(b) && (!p || b.owner === p) && (!l || canLend(b) && b.owner !== me))).sort((a, b) => cmp(a[0], b[0]));
    $('list').innerHTML = r.map(x => { const b = x.find(z => z.cover) || x[0], rs = x.filter(z => z.rating), av = rs.length ? '★ ' + (rs.reduce((s, z) => s + z.rating, 0) / rs.length).toFixed(1) : ''; return `<li><button data-k="${esc(key(b))}">${pic(b)}<b>${esc(b.title)}</b><em>${av}</em><small>${esc(b.author)}</small>${x.filter(z => !p || z.owner === p || z.owner === me).slice(0, 6).map(z => `<span class="own"><b>${esc(nm(z.owner))}</b>${z.status === 'want' ? '' : ST[z.status]}${z.rating ? ' ★' + z.rating : ''} ${tagged(z)}</span>`).join('')}</button></li>`; }).join(''); if (!r.length) say(g.size ? 'No books match.' : 'Nobody has added books yet.'); }
  if (view === 'people') friends(my);
}
function friends(my) {
  if (Store.local) { $('ppl').innerHTML = '<section><h2>Friends need the shared database</h2><p>This copy keeps books in this browser only. Follow README.md to connect Supabase, then everyone gets their own shelf.</p></section>'; return; }
  const mk = new Set(my.map(key));
  $('ppl').innerHTML = `<section><h2>Share my book list</h2><p>A friend opens your link, signs in, and you see each other’s books.</p><button class="go" data-do="share">Share link</button> <button data-do="copy">Copy link</button><p class="hint">Or give them the code <code style="font-size:16px">${esc(code)}</code>. Anyone with it can see your books, so send it to friends only.</p></section>
  <section><h2>Add a friend</h2><form id="ff-form"><label>Their invite code<input id="ff-code" required maxlength="40" autocapitalize="none" autocomplete="off" style="width:100%"></label><div class="end"><button class="go">Add friend</button></div></form></section>`
  + people.filter(p => p.id !== me).map(p => { const t = books.filter(b => b.owner === p.id); return `<section><h2>${esc(p.name)}</h2><p>${n1(t.length)}, ${t.filter(b => mk.has(key(b))).length} in common with you, ${t.filter(canLend).length} to borrow</p><button data-p="${esc(p.id)}" data-s="read">What they read</button> <button data-p="${esc(p.id)}" data-l="1">What I can borrow</button> <button class="bare" data-x="${esc(p.id)}">Remove</button></section>`; }).join('')
  + `<section><h2>Your account</h2><form id="nm-form"><label>Name friends see<input id="nm-in" required maxlength="60" style="width:100%" value="${esc(people.find(p => p.id === me)?.name)}"></label><div class="end"><button>Save name</button><button type="button" class="bare" data-do="out">Sign out</button><button type="button" class="bare" data-do="gone">Delete account</button></div></form></section>`;
}

/* loading and saving */
async function load() { const d = await Store.load(); me = d.me; people = d.people; code = d.code; books = d.books.map(b => ({ ...b, formats: b.formats || [], rating: b.rating || 0 })); loadedAt = Date.now(); render(); }
async function save(list) { await Store.save(list); const m = new Map(books.map(b => [b.id, b])); list.forEach(b => m.set(b.id, { ...b, owner: me })); books = [...m.values()]; render(); }
const fresh = b => ({ id: crypto.randomUUID(), author: '', formats: [], status: 'read', rating: 0, finished: '', isbn: '', asin: '', cover: '', url: '', note: '', lend: false, created: new Date().toISOString(), ...b });
async function boot() { let on; try { on = await Store.session(); } catch { on = false; } $('gate').hidden = on; $('app').hidden = !on; $('scan').hidden = $('add').hidden = !on; if (!on) { $('count').textContent = 'Your books, and your friends’ books'; return; }
  $('msg').hidden = !Store.local; if (Store.local) $('msg').textContent = 'Trial mode: books are kept in this browser only.';
  try { await load(); invited(); } catch (e) { console.error(e); $('msg').hidden = false; $('msg').textContent = 'The library can’t be reached. Check your connection, then reload. If nobody used it for a week, the free database may be paused.'; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !Store.local && Date.now() - loadedAt > 30000 && !document.querySelector('dialog[open]') && !document.activeElement?.closest('#ppl')) load().catch(() => {}); });

/* find covers, one book a second to stay within the free limits */
async function hunt() { const todo = mine().filter(b => !b.cover); if (hunting || !todo.length) return; hunting = true; let n = 0, got = 0, bad = 0, batch = []; const flush = async () => { const l = batch; batch = []; if (l.length) await save(l.map(x => ({ ...books.find(b => b.id === x.id), cover: x.cover })).filter(b => b.title)); };
  $('msg').hidden = false; try { for (const b of todo) { $('msg').textContent = `Finding covers: ${n++} of ${todo.length}. Keep this page open.`; try { const c = await Books.cover(b); bad = 0; if (c) { batch.push({ id: b.id, cover: c }); got++; } } catch { if (++bad > 4) break; } if (batch.length > 7) await flush(); await new Promise(r => setTimeout(r, 1000)); } await flush(); $('msg').textContent = bad > 4 ? 'The cover sites can’t be reached right now. Try again later.' : `Found ${got} of ${todo.length} covers.`; } catch (e) { oops(e); $('msg').hidden = true; } hunting = false; render(); }
$('covers').onclick = hunt;

/* add and review */
const busy = (on, s) => { $('busy').hidden = !s; $('busy').textContent = s || ''; $('dadd').querySelectorAll('button,input,textarea,select').forEach(e => e.disabled = on); };
function openAdd() { $('s1').hidden = false; $('s2').hidden = $('s3').hidden = true; busy(false); $('dadd').showModal(); }
function review(r) { if (!r) return busy(false, 'No title column found. Paste the list instead.'); if (!r.length) return busy(false, 'No books found in there.'); const seen = new Map(); r.forEach((b, i) => { const k = b.title ? key(b) : 'x' + i, o = seen.get(k); if (o) o.formats = [...new Set([...o.formats, ...b.formats])]; else seen.set(k, { ...b, off: !b.title }); }); found = [...seen.values()]; show(); }
function show() { const have = new Set(mine().map(key)); $('s1').hidden = true; $('s2').hidden = false; $('rmsg').textContent = `Found ${n1(found.length)}. Untick anything you don’t want.`;
  $('rev').innerHTML = found.map((b, i) => b.title && !b.typed ? `<div><label class="tick"><input type="checkbox" data-n="${i}"${b.off ? '' : ' checked'}><span>${esc(b.title)}<small>${esc([b.author, have.has(key(b)) && 'already on your shelf, will be merged'].filter(Boolean).join(', '))}</small></span></label></div>` : `<div><label>ISBN ${esc(b.isbn)} was not found. Type the title<input data-t="${i}" maxlength="300" value="${esc(b.title)}"></label></div>`).join(''); tally(); }
const tally = () => { const n = found.filter(b => !b.off).length; $('bsave').textContent = 'Save ' + n1(n); $('bsave').disabled = !n; };
$('rev').oninput = e => { const { n, t } = e.target.dataset; if (n) found[n].off = !e.target.checked; if (t) { found[t].title = e.target.value.trim(); found[t].typed = true; found[t].off = !found[t].title; } tally(); };
$('bback').onclick = () => { $('s1').hidden = false; $('s2').hidden = true; };
$('bsave').onclick = async () => { const by = new Map(mine().map(b => [key(b), b])), out = new Map(), ds = $('rs').value, df = $('rf').value;
  for (const b of found.filter(x => !x.off)) { const o = by.get(key(b)); let v; if (o) { v = { ...o, formats: [...new Set([...o.formats, ...b.formats])] }; if (!v.formats.length) v.formats = [df]; for (const k of ['isbn', 'asin', 'rating', 'finished', 'note', 'cover', 'url']) v[k] = o[k] || b[k] || v[k]; } else { const { off, typed, ...x } = b, f = b.formats.length ? b.formats : [df], s = b.status || ds; v = fresh({ ...x, formats: f, status: s, lend: f.includes('paper') && s !== 'want' && (b.lend || $('rl').checked) }); } by.set(key(v), v); out.set(v.id, v); }
  busy(true, 'Saving…'); try { await save([...out.values()]); busy(false); $('ptxt').value = ''; close($('dadd')); view = 'mine'; render(); toast(`Saved ${n1(out.size)}.`); hunt(); } catch (e) { busy(false); oops(e); } };
$('fcsv').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; busy(true, 'Reading…'); try { const r = await Books.file(f); busy(false); r?.ask ? askColumns(r.ask) : review(r); } catch (x) { console.error(x); busy(false, 'That file could not be read.'); } };
let raw = []; function askColumns(rs) { if (!rs.length) return busy(false, 'That file is empty.'); raw = rs; const w = Math.max(...rs.slice(0, 20).map(r => r.length)), o = Object.fromEntries([...Array(w)].map((_, i) => [i, `${i + 1}: ${String(rs[0][i] ?? '').slice(0, 24)}`]));
  $('prev').innerHTML = rs.slice(0, 4).map(r => '<tr>' + [...Array(w)].map((_, i) => `<td>${esc(r[i])}</td>`).join('') + '</tr>').join(''); $('c-title').innerHTML = opts(o); for (const k of ['author', 'isbn', 'finished']) $('c-' + k).innerHTML = opts(o, 'Not in the file'); $('s1').hidden = true; $('s3').hidden = false; }
$('cback').onclick = () => { $('s3').hidden = true; $('s1').hidden = false; };
$('cgo').onclick = () => { const columns = {}; for (const k of ['title', 'author', 'isbn', 'finished']) if ($('c-' + k).value !== '') columns[k] = +$('c-' + k).value; const r = Books.table(raw, { header: $('c-head').checked, columns }); if (!r.length) return busy(false, 'That column holds no titles.'); $('s3').hidden = true; review(r); };
$('bpaste').onclick = () => { const s = $('ptxt').value.trim(); s ? review(Books.text(s)) : $('ptxt').focus(); };

/* scanning */
let hits = [], seen = new Set(), pending = 0; const paintHits = () => { $('got').innerHTML = hits.map(h => `<li><b>${esc(h.title || 'ISBN ' + h.isbn)}</b> ${esc(h.author || (h.wait ? 'Looking it up…' : h.title ? '' : 'Not found, type the title in the review'))}</li>`).join(''); $('sdone').disabled = !hits.length || pending > 0; };
async function hit(isbn) { if (seen.has(isbn)) return; seen.add(isbn); navigator.vibrate?.(60); const h = { isbn, title: '', author: '', cover: '', formats: ['paper'], wait: true }; hits.unshift(h); pending++; $('smsg').textContent = 'Got it. Next book, or press Review.'; paintHits(); const b = await Books.byIsbn(isbn).catch(() => null); if (b) Object.assign(h, { title: String(b.title || '').slice(0, 300), author: String(b.author || '').slice(0, 200), cover: b.cover }); delete h.wait; pending--; paintHits(); }
async function openScan() { if ($('dadd').open) close($('dadd')); hits = []; seen = new Set(); $('isbn').value = ''; $('cam').hidden = false; $('smsg').textContent = 'Starting the camera…'; paintHits(); $('dscan').showModal(); try { await Scan.start($('vid'), hit); if (!hits.length) $('smsg').textContent = 'Hold the barcode inside the frame.'; } catch (e) { $('cam').hidden = true; $('smsg').textContent = e?.name === 'NotAllowedError' ? 'Camera access is blocked. Allow it in your browser settings, or type the ISBN.' : 'No camera available here. Type the ISBN instead.'; } }
$('isbnf').onsubmit = e => { e.preventDefault(); const i = Scan.isbn($('isbn').value); if (!i) return $('smsg').textContent = 'That is not a complete ISBN. Check the digits.'; $('isbn').value = ''; hit(i); };
$('sdone').onclick = () => { close($('dscan')); openAdd(); review([...hits].reverse().map(({ wait, ...h }) => h)); }; $('sstop').onclick = () => close($('dscan')); $('dscan').addEventListener('close', Scan.stop);
$('scan').onclick = $('b-scan').onclick = openScan;

/* one book */
const TX = ['title', 'author', 'status', 'finished', 'isbn', 'url', 'cover', 'note'];
const lendRow = () => { const p = $('e-f-paper').checked && $('e-status').value !== 'want'; $('lendrow').hidden = !p; $('nolend').hidden = p; }; $('form').addEventListener('change', lendRow);
function openEd(b) { editId = b?.id || null; const v = b || fresh({ title: '', formats: ['paper'], lend: true }); $('he').textContent = b ? 'Edit book' : 'Enter one book'; TX.forEach(k => $('e-' + k).value = v[k] || ''); $('e-rating').value = v.rating; $('e-lend').checked = v.lend; Object.keys(FM).forEach(f => $('e-f-' + f).checked = v.formats.includes(f)); $('del').hidden = !b; lendRow(); const u = b ? readAt(b) : ''; $('open').hidden = !u; $('open').href = u || '#'; $('ded').showModal(); }
$('form').onsubmit = async e => { e.preventDefault(); const go = e.submitter, b = { ...(books.find(x => x.id === editId) || fresh({})), formats: Object.keys(FM).filter(f => $('e-f-' + f).checked), rating: +$('e-rating').value, lend: $('e-lend').checked && $('e-f-paper').checked && $('e-status').value !== 'want' }; TX.forEach(k => b[k] = $('e-' + k).value.trim()); if (!b.title) return; if (go) go.disabled = true; try { await save([b]); close($('ded')); toast('Saved.'); if (!b.cover) Books.cover(b).then(c => { const now = books.find(x => x.id === b.id); if (c && now && !now.cover) return save([{ ...now, cover: c }]); }).catch(() => {}); } catch (x) { oops(x); } if (go) go.disabled = false; };
$('del').onclick = async () => { const b = books.find(x => x.id === editId); try { await Store.remove(b.id); books = books.filter(x => x !== b); close($('ded')); render(); toast('Book removed.', () => save([b]).catch(oops)); } catch (e) { oops(e); } };
function openInf(k) { const x = group().get(k); if (!x) return; infKey = k; $('hi').textContent = x[0].title; $('inf').innerHTML = `<p>${esc(x[0].author)}</p>` + x.map(z => `<p><b>${esc(nm(z.owner))}</b>: ${[z.status !== 'want' && ST[z.status], z.rating && '★'.repeat(z.rating), z.status !== 'want' && z.finished && 'finished ' + z.finished].filter(Boolean).join(', ')} ${tagged(z)}${z.note ? '<br>' + esc(z.note) : ''}</p>`).join(''); $('want').hidden = x.some(z => z.owner === me); $('dinf').showModal(); }
$('want').onclick = async () => { const x = group().get(infKey), b = x?.find(z => z.cover) || x?.[0]; if (!b) return; try { await save([fresh({ title: b.title, author: b.author, isbn: b.isbn, cover: b.cover, status: 'want' })]); close($('dinf')); toast('Added to your shelf.'); } catch (e) { oops(e); } };

/* everything else */
$('add').onclick = openAdd; $('bone').onclick = () => { close($('dadd')); openEd(); }; document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => close(b.closest('dialog')));
$('dadd').addEventListener('cancel', e => { if ($('bback').disabled) e.preventDefault(); });
document.querySelector('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { view = b.dataset.v; render(); } };
$('tools').oninput = () => { try { localStorage.setItem('look', $('look').value); } catch {} render(); };
$('shelf').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openEd(books.find(x => x.id === b.dataset.id)); }; $('list').onclick = e => { const b = e.target.closest('[data-k]'); if (b) openInf(b.dataset.k); };
$('ppl').onclick = async e => { const t = e.target.closest('button'); if (!t) return; const { p, x } = t.dataset, act = t.dataset.do;
  if (p) { view = 'all'; render(); $('fp').value = p; $('fs').value = t.dataset.s || ''; $('fl').checked = !!t.dataset.l; $('ff').value = $('q').value = ''; render(); }
  if (x) confirmIt(`Remove ${nm(x)}?`, 'You will no longer see each other’s books.', 'Remove friend', async () => { await Store.removeFriend(x); await load(); });
  const url = location.origin + location.pathname + '#friend=' + code, copy = () => navigator.clipboard.writeText(url).then(() => toast('Link copied.'), () => toast('Copying is blocked here. Send the code instead.'));
  if (act === 'copy') copy(); if (act === 'share') navigator.share ? navigator.share({ title: 'My bookshelf', text: 'See what I’ve read, and share your books with me:', url }).catch(e => e.name === 'AbortError' || copy()) : copy();
  if (act === 'out') { await Store.signOut(); location.reload(); }
  if (act === 'gone') confirmIt('Delete your account?', 'Your account and every book on your shelf are deleted. This cannot be undone. Export your shelf first if you want a copy.', 'Delete account', async () => { await Store.deleteMe(); location.reload(); }); };
$('ppl').onsubmit = async e => { e.preventDefault(); try { if (e.target.id === 'ff-form') { const n = await Store.addFriend($('ff-code').value); if (!n) return toast('No friend has that code. Check it with them.'); await load(); toast(`You and ${n} can now see each other’s books.`); } else { await Store.rename($('nm-in').value.trim()); await load(); toast('Name saved.'); } } catch (x) { oops(x); } };
$('csv').onclick = () => { const q = s => { s = String(s ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, d = [['Title', 'Author', 'ISBN', 'ASIN', 'Format', 'Status', 'My Rating', 'Date Read', 'Note', 'Link', 'Cover', 'Can borrow'], ...mine().sort(cmp).map(b => [b.title, b.author, b.isbn, b.asin, b.formats.join('+'), b.status, b.rating || '', b.finished, b.note, b.url, b.cover, b.lend ? 'yes' : ''])].map(r => r.map(q).join(',')).join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + d], { type: 'text/csv' })); a.download = 'my-bookshelf.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('aswap').onclick = () => { signup = !signup; $('nw').hidden = !signup; $('a-n').required = signup; $('ah').textContent = $('abtn').textContent = signup ? 'Create an account' : 'Sign in'; $('aswap').textContent = signup ? 'I have an account' : 'Create an account'; $('a-p').autocomplete = signup ? 'new-password' : 'current-password'; $('aerr').textContent = ''; };
$('auth').onsubmit = async e => { e.preventDefault(); $('abtn').disabled = true; $('aerr').textContent = ''; try { const e1 = $('a-e').value.trim(), p = $('a-p').value; if (signup) { const r = await Store.signUp(e1, p, $('a-n').value.trim()); if (!r.session) throw Error('Account created, but email confirmation is still switched on in Supabase. See step 3 in README.md.'); } else await Store.signIn(e1, p); $('a-p').value = ''; await boot(); } catch (x) { $('aerr').textContent = x.message || 'That did not work. Try again.'; } $('abtn').disabled = false; };
/* a friend's link: #friend=code. Asks first, because it opens both shelves. */
function invited() { const c = location.hash.match(/^#friend=([0-9a-f]{12})$/)?.[1]; if (!c || Store.local || !me) return; history.replaceState(null, '', location.pathname); if (c === code || $('dyes').open) return;
  confirmIt('Share books with this friend?', 'You will see each other’s book lists, ratings and notes.', 'Yes, share', async () => { const n = await Store.addFriend(c); await load(); view = 'people'; render(); setTimeout(() => toast(n ? `You and ${n} can now see each other’s books.` : 'That link is no longer valid.')); }); }
window.addEventListener('hashchange', invited);
boot();
}
