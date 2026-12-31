# Bookshelf

A book library for you and your friends: barcode scanning, covers, Kindle import, and search across everyone's shelves. Plain HTML and JavaScript, no build step.

- `public/`: the website. Only this folder is published.
- `supabase/schema.sql`, then `002_history_loans_photos.sql` and `003_hardening.sql`: the database tables and access rules.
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
| ISBN suggestions for books added by name or cover | Live |
| Friends: share lists, borrow paper books | Live, not yet tested with a real friend |
| Lent out: to whom and since when | Live |
| Profile page: name, password, sign out, delete account | Live |
| Password reset by email | Live, tested by the owner. For friends, check the mail service in step 2 |
| Korean titles and covers | Built, needs step 3 below |
| One shared Claude key for you and your friends | Built, needs step 4 below |

## To do

Work from top to bottom. Tick a box by changing `[ ]` to `[x]`. Keys and passwords go only where the steps say, never into this repository.

### 1. Create the owner's account

- [x] Done on 31 December 2026

### 2. Password reset by email (10 minutes left)

- [x] Address set (31 December 2026)
- [x] Reset tested by the owner (31 December 2026)
- [ ] Own mail service set up
- [ ] Reset tested again, email comes from your own address

The reset works, but the emails still come from Supabase's built-in test sender (`noreply@mail.app.supabase.io`). It sends about 2 emails an hour and is meant only for members of your Supabase team, so friends may get nothing. Set up your own sender before you invite them. With Gmail:

1. In your Google account, turn on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification). App passwords only exist once it is on.
2. Open [App passwords](https://myaccount.google.com/apppasswords), type the name `Bookshelf` and tap **Create**. Copy the 16 letters. Google shows them only once.
3. Open the [Supabase mail settings](https://supabase.com/dashboard/project/ymdzbdsbcwqkmuvjuusw/auth/smtp) and turn on **custom SMTP**.
4. Fill in the fields and save:

   | Field | Value |
   | --- | --- |
   | Sender email | your Gmail address |
   | Sender name | `Bookshelf` |
   | Host | `smtp.gmail.com` |
   | Port | `465` |
   | Username | your Gmail address |
   | Password | the app password, without spaces |

5. Test: in Bookshelf, tap the round button at the top, then **Sign out**. Tap **Forgot password?** and enter your email. The email should now come from your Gmail address.
6. Open the link and choose a new password. Your current one is refused.
7. Turn **Confirm email** on under [Sign-in providers](https://supabase.com/dashboard/project/ymdzbdsbcwqkmuvjuusw/auth/providers), so nobody can sign up with a wrong or someone else's address.

If no email arrives: check spam, then check the host, port and app password. Changing your Google password deletes app passwords, so create a new one after that. Friends see your Gmail address as the sender. If you don't want that, use a separate Gmail account.

The app password belongs only in Supabase, never in this repository or a chat.

### 3. Korean titles and covers (10 minutes, optional)

- [ ] Key saved
- [ ] Tested

1. Sign in at https://developers.kakao.com, open **내 애플리케이션** (My applications) and add an application. Any name works.
2. Copy its **REST API key** (REST API 키), not the admin key.
3. Open [Edge Function Secrets](https://supabase.com/dashboard/project/ymdzbdsbcwqkmuvjuusw/functions/secrets), add the name `KAKAO_REST_KEY`, paste the key and save.
4. Test: reload the app, go to **Read later > Add a book for later**, type a Korean title and tap **Find**.

### 4. Photo reading with Claude, shared with friends (10 minutes, optional)

- [ ] Key saved
- [ ] Tested

1. Sign in at https://platform.claude.com and add credit. Max, Ultra and Team plans can claim monthly API credits instead.
2. Set a low monthly spending limit. You pay for your friends' photos too, roughly 1 to 3 US cents each.
3. Create an API key and copy it.
4. Open [Edge Function Secrets](https://supabase.com/dashboard/project/ymdzbdsbcwqkmuvjuusw/functions/secrets), add the name `ANTHROPIC_API_KEY`, paste the key and save.
5. Test: reload the app and open **Add books**. **Photo reading** should say "by Claude, shared key". Photograph a shelf.

### 5. Test on the phone (20 minutes)

- [ ] **Barcode:** tap **Scan**, allow the camera, hold the barcode on the back cover in the frame. Scan 3 books, tap **Review**, save.
- [ ] **Photos:** **Add books > Photograph covers or a shelf**. Try one cover, then 5 to 10 spines, close up and in good light.
- [ ] **산책 (Sanchaek):** export the Excel-compatible file in 산책, then **Add books > Upload a list**. If asked, choose which column is the title.
- [ ] **Kindle:** on a computer, export the library as CSV with a Kindle list extension for Chrome, then upload it the same way.
- [ ] **Reading dates:** **Start or finish a book**, start one, log it again and finish it. Tap the book and check both dates.
- [ ] **Same book again:** scan a finished book. The app should ask, and offer **Read it again**.

### 6. Invite friends

- [ ] One friend tested
- [ ] Others invited
- [ ] New sign-ups turned off

1. Tell friends that they see each other's ratings, notes and reading dates, and that you can see the database as its owner.
2. **Friends > Share link**, and send it to one friend. They create an account and tap **Yes, share**.
3. Check that you see each other's books. Then lend one: tap the book, fill in **Lent to**, save, and tap **Returned** later.
4. Invite the others the same way.
5. When everyone has joined, open [Sign-in providers](https://supabase.com/dashboard/project/ymdzbdsbcwqkmuvjuusw/auth/providers), turn off **Allow new users to sign up** and save.

### Done

- [x] Supabase project and tables, email confirmation off, app connected
- [x] Password reset and password change
- [x] Read later list, with adding by photo, barcode or name
- [x] Korean book source
- [x] One shared Claude key on the server
- [x] Keep every reading period
- [x] Ask before changing a book that is already on the shelf
- [x] Mark who has borrowed a book, and since when

## Security

How accounts are protected:

- **Passwords** are stored by Supabase as bcrypt hashes, never as text. Nobody can read them, the owner included.
- **Emails** are in Supabase's protected accounts table. The app has no way to show them to friends. The database owner can see them.
- **Access rules** in the database, not in the app, decide who reads what. People without an account can read nothing.
- **New passwords** need 10 characters and are checked against known leaks (Have I Been Pwned). Only the first 5 characters of a fingerprint are sent, never the password.
- **Changing a password** asks for the current one and signs out other devices. "Sign out on all devices" is on your profile page, the round button at the top.
- **The page** only runs its own scripts, talks only to a fixed list of services, refuses to run inside other sites, and opens Excel files in isolation.

**Attack test, 31 December 2026.** The app was attacked as a stranger (on the live site, reading only) and, on a copy, as a signed-up thief, a friend, an ex-friend and someone holding a stolen session. Emails, password hashes and other people's books could not be read. Three gaps were found and closed in `supabase/003_hardening.sql`: a removed friend could return with the old link, a stolen session could change the account's email, and one account could fill the database.

What stays possible: someone who gets a password, an unlocked phone or the owner's Supabase or GitHub account. That is what the list below is for.

What the owner should do:

- [ ] Turn on two-factor sign-in for [Supabase](https://supabase.com/dashboard/account/security), [GitHub](https://github.com/settings/security) and the email account used for them. This matters most: whoever gets in there controls everything.
- [x] In [Sign-in providers > Email](https://supabase.com/dashboard/project/ymdzbdsbcwqkmuvjuusw/auth/providers), set the minimum password length to 10, so that the server enforces it too. Leaked password protection there needs a paid plan, so the app does that check itself.
- [ ] Once the mail service works (step 2), turn **Confirm email** back on, so nobody can sign up with someone else's address.
- [ ] Turn off new sign-ups when everyone has joined.
- [ ] Disconnect Supabase from Claude when it is no longer needed.
- [ ] Publish only pages you trust under `alex2905.github.io`. They share the browser's storage with this app, where the sign-in is kept.

Never put the secret or service_role key, the database password, or a Claude or Kakao key into this repository.

## Try it first (no accounts)

Put `public/` online (step 4) without changing `config.js`. Books stay in that one browser. The camera only works on an https address or on localhost:

    cd public && python3 -m http.server 8000     # then open http://localhost:8000

## Set up the shared version

1. **Create the database.** Make a free project at supabase.com and choose an EU region, such as Frankfurt.
2. **Create the tables.** Open SQL Editor, paste all of `supabase/schema.sql`, and run it once. Do the same with `002_history_loans_photos.sql` and `003_hardening.sql`.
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

## Wrong list?

Tap a book and choose "Move to Read later" or "Move to my shelf". If you don't own a copy, also untick its format in the form.

## ISBN suggestions

If a book has no ISBN, its form lists matching editions with cover, publisher and year. Tap the one that matches your back cover, then save. After adding a single book without an ISBN, the message offers "Add ISBN".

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
- **Forgotten password:** "Forgot password?" sends a link once step 2 under To do is finished. Until then, run this in the SQL Editor:

      update auth.users set encrypted_password = extensions.crypt('NEW-PASSWORD', extensions.gen_salt('bf')) where email = 'friend@example.com';

- **Covers** come from Open Library, then Google Books. A cover is only used when title and author match. For the rest, paste an image link in the book's form. A free Google Books API key in `config.js` finds more; restrict that key to your site's address.
- **Titles** by ISBN also use the German National Library. Korean books also use Kakao, once its key is saved.
- **Privacy:** ISBNs, titles and authors are sent to those services to look books up, and cover images load from them.

Bundled libraries: supabase-js 2.121.0, ZXing 0.21.3, SheetJS 0.18.5, Tesseract.js 7.0.0 with English, German and Korean data.
