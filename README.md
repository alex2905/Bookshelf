# Bookshelf

A book library for you and your friends: barcode scanning, covers, Kindle import, and search across everyone's shelves. Plain HTML and JavaScript, no build step.

- `public/`: the website. Only this folder is published.
- `supabase/schema.sql`: the database tables and access rules.
- `.github/workflows/pages.yml`: publishes `public/` to GitHub Pages on every push to `main`.

## To do

**Test on a phone**

- [ ] Scan barcodes with the real camera
- [ ] Photograph a cover and a shelf of 5 to 10 books, without a Claude key
- [ ] Import a real 산책 (Sanchaek) export
- [ ] Import the Kindle list
- [ ] Start and finish a book, and check both dates

**Better photo reading (optional)**

- [ ] Create a Claude API key at platform.claude.com, add credit and set a low spending limit
- [ ] Enter the key in the app under Add books > Photo reading (never in this repository)
- [ ] Repeat the cover and shelf test, including Korean books

**Share with friends**

- [ ] Create the Supabase project in an EU region and run `supabase/schema.sql`
- [ ] Turn off "Confirm email" in Supabase
- [ ] Put the project URL and publishable key into `public/config.js`
- [ ] Export the trial shelf as CSV and import it into the shared version
- [ ] Test sharing and borrowing with one friend, then invite the others
- [ ] Turn off new sign-ups once everyone has joined

**Ideas for later**

- [ ] Books to read later: a list of its own, quick adding by photo, barcode or name, and one tap to start reading (today there is only the "Want to read" status)
- [ ] A Korean book source for missing titles and covers
- [ ] Password reset by email (needs a mail service)
- [ ] One shared Claude key on the server, so friends don't need their own
- [ ] Keep every reading period when a book is read again
- [ ] Mark who has borrowed a book, and since when

## Try it first (no accounts)

Put `public/` online (step 4) without changing `config.js`. Books stay in that one browser. The camera only works on an https address or on localhost:

    cd public && python3 -m http.server 8000     # then open http://localhost:8000

## Set up the shared version

1. **Create the database.** Make a free project at supabase.com and choose an EU region, such as Frankfurt.
2. **Create the tables.** Open SQL Editor, paste all of `supabase/schema.sql`, and run it once.
3. **Turn off "Confirm email"** in the Authentication settings for the Email sign-in provider. Supabase's built-in mail only reaches members of your Supabase team, so friends would never get the message. The trade-off is that addresses are not verified.
4. **Connect the app.** In the project's API settings, copy the project URL and the publishable (or anon) key into `public/config.js`. That key is meant to be public, because the access rules protect the data. Never put the secret or service_role key there.
5. **Put it online.** In the GitHub repository, open Settings > Pages and set Source to "GitHub Actions". Then push to `main`, or run "Publish to GitHub Pages" from the Actions tab. On GitHub's free plan the repository must be public. The address is `https://YOUR-NAME.github.io/REPOSITORY/`. Your books are not in the repository, only the app is.
6. **On your phone**, open the address and choose Add to Home Screen.
7. **When all your friends have joined**, turn off new sign-ups in the Supabase Authentication settings.

If you tried the app first, export your shelf as CSV there and upload that file in the shared version.

## Who sees what

You see your own books and those of friends you are connected with. Send a friend your link from the Friends tab. When they accept, both shelves open to each other. Notes are included. Nobody can change another person's books. As the database owner you can see everything stored in it, so tell your friends that.

## Paper, e-book, borrowing

Every book is marked. Only a paper copy can be offered for borrowing, and the database enforces that. New paper books are offered by default; untick this when you import, or in a single book.

## Start and finish dates

"Start or finish a book" takes a photo or a name. The first time starts the book, the next time finishes it, each with today's date unless you change it. A photo can show the barcode, the cover or the spine. One reading period is kept per book.

If you ran `schema.sql` before start dates were added, run this once: `alter table public.books add column if not exists started date;`

## Photos of covers and shelves

Barcodes are always read on the device. For covers and spines there are two ways, and both check every guess against Open Library and Google Books:

- **On the phone (default):** free and private, using Tesseract. The first photo downloads about 7 MB. It suits clear, plain lettering, not artistic covers or vertical Korean spines.
- **By Claude:** each person enters their own Claude API key in the app (Add books > Photo reading). The photo is then sent to Anthropic. The key stays in that browser's storage. Never put a Claude key into `config.js` or this repository. For a group, a server function that holds one key is the better set-up.

## Importing from 산책 (Sanchaek)

Export the Excel-compatible file in 산책, then use Add books > Upload a list. If the app does not recognise the columns, it shows the first rows and asks which one is the title.

## Good to know

- **Free database:** Supabase pauses free projects after about a week without use. You resume them in the dashboard. Export a CSV now and then as a backup.
- **Forgotten password:** there is no reset email unless you add your own mail service (custom SMTP) and a reset page. Until then, run this in the SQL Editor:

      update auth.users set encrypted_password = extensions.crypt('NEW-PASSWORD', extensions.gen_salt('bf')) where email = 'friend@example.com';

- **Covers** come from Open Library, then Google Books. A cover is only used when title and author match. For the rest, paste an image link in the book's form. A free Google Books API key in `config.js` finds more; restrict that key to your site's address.
- **Titles** by ISBN also use the German National Library. Korean ISBNs are often missing from all three.
- **Privacy:** ISBNs, titles and authors are sent to those services to look books up, and cover images load from them.

Bundled libraries: supabase-js 2.121.0, ZXing 0.21.3, SheetJS 0.18.5, Tesseract.js 7.0.0 with English, German and Korean data.
