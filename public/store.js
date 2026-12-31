// Where books are kept: Supabase when config.js is filled in, otherwise this browser only.
if (self !== top) { document.body.textContent = 'Open this page on its own, not inside another site.'; throw Error('framed'); }
const Store = (() => {
  const c = window.CONFIG || {}, local = !(c.supabaseUrl && c.supabaseKey);
  const FIELDS = ['id','title','author','formats','status','rating','started','finished','isbn','asin','cover','url','note','lend','lent_on','earlier','created'];
  const row = b => { const o = {}; for (const k of FIELDS) if (b[k] !== undefined) o[k] = b[k];
    o.started = o.started || null; o.finished = o.finished || null; if ('lend' in o) o.lend = !!o.lend && (o.formats || []).includes('paper'); o.lent_on = (o.formats || []).includes('paper') && o.lent_on || null; if (!Array.isArray(o.earlier)) o.earlier = []; if (!/^https:\/\//.test(o.cover || '')) o.cover = ''; if (!/^https:\/\//.test(o.url || '')) o.url = ''; return o; };
  if (local) {
    const read = () => JSON.parse(localStorage.getItem('books') || '[]'), write = l => localStorage.setItem('books', JSON.stringify(l)), loans = () => JSON.parse(localStorage.getItem('loans') || '{}');
    return { local, session: async () => true, load: async () => ({ me: 'me', people: [{ id: 'me', name: 'You' }], books: read().map(b => ({ ...b, owner: 'me' })), code: '', loans: loans() }),
      loan: async (id, who) => { const l = loans(); if (who) l[id] = who; else delete l[id]; localStorage.setItem('loans', JSON.stringify(l)); }, fn: async () => null,
      save: async bs => { const m = new Map(read().map(b => [b.id, b])); bs.forEach(b => m.set(b.id, row(b))); write([...m.values()]); },
      remove: async id => write(read().filter(b => b.id !== id)) };
  }
  // A link from a reset email comes back as #...type=recovery, or #error=... when it has expired.
  const hash = location.hash, link = /[#&]type=recovery/.test(hash) ? 'reset' : /[#&]error(_code)?=/.test(hash) ? 'expired' : '';
  const sb = supabase.createClient(c.supabaseUrl, c.supabaseKey); let me, email = '';
  if (link === 'expired') history.replaceState(null, '', location.pathname);
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  async function all() { const out = []; for (let i = 0; ; i += 1000) { const r = ok(await sb.from('books').select('*').order('id').range(i, i + 999)); out.push(...r); if (r.length < 1000) return out; } }
  return { local, link,
    session: async () => { const u = (await sb.auth.getSession()).data.session?.user; me = u?.id; email = u?.email || ''; return !!me; },
    signIn: async (email, password) => ok(await sb.auth.signInWithPassword({ email, password })),
    signUp: async (email, password, name) => ok(await sb.auth.signUp({ email, password, options: { data: { name } } })),
    forgot: async email => ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })),
    // Without a current password this only works right after opening a reset link.
    newPassword: async (password, current) => { if (current !== undefined) { const { data } = await sb.auth.getUser(); ok(await sb.auth.signInWithPassword({ email: data.user.email, password: current })); }
      ok(await sb.auth.updateUser(current === undefined ? { password } : { password, current_password: current })); await sb.auth.signOut({ scope: 'others' }); },
    // Server functions. null when one is not there or not set up.
    fn: async (name, body) => { try { const { data, error } = await sb.functions.invoke(name, { body }); return error ? null : data; } catch { return null; } },
    loan: async (book, person) => ok(person ? await sb.from('loans').upsert({ book, person, owner: me }) : await sb.from('loans').delete().eq('book', book)),
    // How often a password appears in known leaks. Only the first 5 characters of its SHA-1 leave the device.
    leaked: async p => { try { const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(p)))].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase(), c = new AbortController(), t = setTimeout(() => c.abort(), 5000), r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { headers: { 'Add-Padding': 'true' }, signal: c.signal }); clearTimeout(t); if (!r.ok) return 0; return +((await r.text()).split(/\r?\n/).find(l => l.startsWith(h.slice(5) + ':'))?.split(':')[1] || 0); } catch { return 0; } },
    signOut: () => sb.auth.signOut({ scope: 'local' }), signOutAll: async () => { const { error } = await sb.auth.signOut({ scope: 'global' }); if (error) throw error; },
    load: async () => { const [people, books, code, out] = await Promise.all([sb.from('profiles').select('id,name').then(ok), all(), sb.from('invites').select('code').maybeSingle().then(ok), sb.from('loans').select('book,person').then(ok)]); return { me, email, people, books, code: code?.code || '', loans: Object.fromEntries(out.map(l => [l.book, l.person])) }; },
    save: async bs => { for (let i = 0; i < bs.length; i += 200) ok(await sb.from('books').upsert(bs.slice(i, i + 200).map(b => ({ ...row(b), owner: me })))); },
    remove: async id => ok(await sb.from('books').delete().eq('id', id)),
    rename: async name => ok(await sb.from('profiles').update({ name }).eq('id', me)),
    addFriend: async invite => ok(await sb.rpc('add_friend', { invite })),
    inviteName: async invite => ok(await sb.rpc('invite_name', { invite })), resetCode: async () => ok(await sb.rpc('reset_code')),
    removeFriend: async other => ok(await sb.rpc('remove_friend', { other })),
    deleteMe: async () => { ok(await sb.rpc('delete_me')); await sb.auth.signOut({ scope: 'local' }); } };
})();
