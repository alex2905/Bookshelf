# Bookshelf

A book library for you and your friends: barcode scanning, covers, Kindle import, and search across everyone's shelves. Plain HTML and JavaScript, no build step.

- `public/`: the website. Only this folder is published.
- `supabase/schema.sql`, then `supabase/002_history_loans_photos.sql`: the database tables and access rules.
- `supabase/functions/`: two small server functions, `photo` (shared Claude key) and `korean-books` (Kakao book search).
- `.github/workflows/pages.yml`: publishes `public/` to GitHub Pages on every push to `main`.

## Status (31 December 2026)

| Feature | Status |
| --- | --- |
| Shelf, covers, search, CSV export | Live |
| Barcode scan, typed ISBN | Live, camera not yet tested on a phone |
| Photos of covers and shelves | Live on the phone, better with a Claude key |
| Import from Kindle, Goodreads, 산책 | Live, real 산책 and Kindle files not yet tested |
| Start and finish dates, every earlier reading kept | Live |
| Asks what to do when a book is already on your shelf, with "Read it again" | Live |
| Read later list | Live |
| Friends: share lists, borrow paper books | Live, not yet tested with a real friend |
| Lent out: to whom and since when | Live |
| Password change | Live |
| Password reset by email | Built, needs step 1 below |
| Korean titles and covers | Built, needs step 2 below |
| One shared Claude key for you and your friends | Built, needs step 3 below |

## To do

**Finish the setup (owner)**

1. Password reset by email
   - [ ] In Supabase > Authentication > URL Configuration, set Site URL to `https://alex2905.github.io/Bookshelf/` and add the same address under Redirect URLs
   - [ ] In Authentication > SMTP, enter a mail service. Without one, only members of your Supabase team get the email, at most 2 an hour
2. Korean books
   - [ ] Create a free app at developers.kakao.com and copy its REST API key
   - [ ] Save it in Supabase > Edge Functions > Secrets as `KAKAO_REST_KEY`
3. Shared photo reading
   - [ ] Create a Claude API key at platform.claude.com, add credit and set a low spending limit
   - [ ] Save it in Supabase > Edge Functions > Secrets as `ANTHROPIC_API_KEY`

**Test on a phone**

- [ ] Create the first account (it must be the owner's, see "Shared photo reading") and move the trial books
- [ ] Scan barcodes with the real camera
- [ ] Photograph a cover and a shelf of 5 to 10 books
- [ ] Import a real 산책 (Sanchaek) export and the Kindle list
- [ ] Start and finish a book, and check both dates
- [ ] Reset the password by email
- [ ] Share, borrow and return a book with one friend, then invite the others
- [ ] Turn off new sign-ups once everyone has joined

**Done**

- [x] Supabase project and tables, email confirmation off, app connected
- [x] Password reset and password change
- [x] Read later list, with adding by photo, barcode or name
- [x] Korean book source
- [x] One shared Claude key on the server
- [x] Keep every reading period
- [x] Ask before changing a book that is already on the shelf
- [x] Mark who has borrowed a book, and since when

## Try it first (no accounts)

Put `public/` online (step 4) without changing `config.js`. Books stay in that one browser. The camera only works on an https address or on localhost:

    cd public && python3 -m http.server 8000     # then open http://localhost:8000

## Set up the shared version

1. **Create the database.** Make a free project at supabase.com and choose an EU region, such as Frankfurt.
2. **Create the tables.** Open SQL Editor, paste all of `supabase/schema.sql`, and run it once. Do the same with `supabase/002_history_loans_photos.sql`.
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

"Start or finish a book" takes a photo or a name. The first time starts the book, the next time finishes it, each with today's date unless you change it. A photo can show the barcode, the cover or the spine. When you read a book again, the earlier dates are kept.

Whenever a book you already have is recognised, by barcode, photo, list or name, the app asks first: did you finish it, are you reading it again, or is it for later? Earlier dates are kept.

## Photos of covers and shelves

Barcodes are always read on the device. For covers and spines there are two ways, and both check every guess against Open Library and Google Books:

- **On the phone (default):** free and private, using Tesseract. The first photo downloads about 7 MB. It suits clear, plain lettering, not artistic covers or vertical Korean spines.
- **By Claude:** each person enters their own Claude API key in the app (Add books > Photo reading). The photo is then sent to Anthropic. The key stays in that browser's storage. Never put a Claude key into `config.js` or this repository.

## Shared photo reading

With `ANTHROPIC_API_KEY` saved as a server secret, the owner and the owner's friends can use Claude without a key of their own. The owner is the first account in the app, so create yours before inviting anyone. The database limits it to 30 photos a day per person and 100 in total. Photos pass through the server function to Anthropic and are not stored in the app. Anyone can switch to reading on the phone.

## Lending

In a book's form, enter who has it. It then shows as lent out, and "Returned" brings it back. Friends see that a book is out, but only the owner sees the name.

## Importing from 산책 (Sanchaek)

Export the Excel-compatible file in 산책, then use Add books > Upload a list. If the app does not recognise the columns, it shows the first rows and asks which one is the title.

## Good to know

- **Free database:** Supabase pauses free projects after about a week without use. You resume them in the dashboard. Export a CSV now and then as a backup.
- **Forgotten password:** "Forgot password?" sends a link once the mail setup under To do is finished. Until then, run this in the SQL Editor:

      update auth.users set encrypted_password = extensions.crypt('NEW-PASSWORD', extensions.gen_salt('bf')) where email = 'friend@example.com';

- **Covers** come from Open Library, then Google Books. A cover is only used when title and author match. For the rest, paste an image link in the book's form. A free Google Books API key in `config.js` finds more; restrict that key to your site's address.
- **Titles** by ISBN also use the German National Library. Korean books also use Kakao, once its key is saved.
- **Privacy:** ISBNs, titles and authors are sent to those services to look books up, and cover images load from them.

Bundled libraries: supabase-js 2.121.0, ZXing 0.21.3, SheetJS 0.18.5, Tesseract.js 7.0.0 with English, German and Korean data.
