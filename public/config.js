// Leave both empty to try the app on one device, with nothing sent to a database.
// Supabase > Project settings > API keys. Use the publishable (or anon) key, never the secret one.
window.CONFIG = {
  supabaseUrl: '',
  supabaseKey: '',
  // Never put a Claude API key in this file: it is public. Each person enters their own in the app.
  googleBooksKey: '' // optional, finds more books and covers
};
