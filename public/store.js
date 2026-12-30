// Where books are kept: Supabase when config.js is filled in, otherwise this browser only.
const Store = (() => {
  const c = window.CONFIG || {}, local = !(c.supabaseUrl && c.supabaseKey);
  const FIELDS = ['id','title','author','formats','status','rating','started','finished','isbn','asin','cover','url','note','lend','created'];
  const row = b => { const o = {}; for (const k of FIELDS) if (b[k] !== undefined) o[k] = b[k];
    o.started = o.started || null; o.finished = o.finished || null; if ('lend' in o) o.lend = !!o.lend && (o.formats || []).includes('paper'); if (!/^https:\/\//.test(o.cover || '')) o.cover = ''; if (!/^https:\/\//.test(o.url || '')) o.url = ''; return o; };
  if (local) {
    const read = () => JSON.parse(localStorage.getItem('books') || '[]'), write = l => localStorage.setItem('books', JSON.stringify(l));
    return { local, session: async () => true, load: async () => ({ me: 'me', people: [{ id: 'me', name: 'You' }], books: read().map(b => ({ ...b, owner: 'me' })), code: '' }),
      save: async bs => { const m = new Map(read().map(b => [b.id, b])); bs.forEach(b => m.set(b.id, row(b))); write([...m.values()]); },
      remove: async id => write(read().filter(b => b.id !== id)) };
  }
  const sb = supabase.createClient(c.supabaseUrl, c.supabaseKey); let me;
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  async function all() { const out = []; for (let i = 0; ; i += 1000) { const r = ok(await sb.from('books').select('*').order('id').range(i, i + 999)); out.push(...r); if (r.length < 1000) return out; } }
  return { local,
    session: async () => { me = (await sb.auth.getSession()).data.session?.user.id; return !!me; },
    signIn: async (email, password) => ok(await sb.auth.signInWithPassword({ email, password })),
    signUp: async (email, password, name) => ok(await sb.auth.signUp({ email, password, options: { data: { name } } })),
    signOut: () => sb.auth.signOut({ scope: 'local' }),
    load: async () => { const [people, books, code] = await Promise.all([sb.from('profiles').select('id,name').then(ok), all(), sb.from('invites').select('code').maybeSingle().then(ok)]); return { me, people, books, code: code?.code || '' }; },
    save: async bs => { for (let i = 0; i < bs.length; i += 200) ok(await sb.from('books').upsert(bs.slice(i, i + 200).map(b => ({ ...row(b), owner: me })))); },
    remove: async id => ok(await sb.from('books').delete().eq('id', id)),
    rename: async name => ok(await sb.from('profiles').update({ name }).eq('id', me)),
    addFriend: async invite => ok(await sb.rpc('add_friend', { invite })),
    removeFriend: async other => ok(await sb.rpc('remove_friend', { other })),
    deleteMe: async () => { ok(await sb.rpc('delete_me')); await sb.auth.signOut({ scope: 'local' }); } };
})();
