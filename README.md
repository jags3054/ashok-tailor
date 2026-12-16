# Ashok Tailor

Orders, measurements, bills and deliveries for the shop. Next.js + Supabase.

## 1. Supabase
1. Create a new project at supabase.com. Choose the Mumbai region.
2. Open SQL Editor, paste all of `supabase/schema.sql` and press Run. Run it once only, in an empty project.
3. Under Authentication > Sign In / Providers > Email, keep Email on and turn **off** "Confirm email". This is required. The app uses the mobile number as the login and no email or SMS is ever sent.
4. Copy the project URL and the anon (or publishable) key. Never use the service_role or secret key in this app.

## 2. Run on your computer
1. Install Node.js 22 or newer.
2. Copy `.env.example` to `.env.local` and fill in the two values.
3. Run `npm install`, then `npm run dev`, and open http://localhost:3000

The first time, the login page asks you to create the shop login with a mobile number and password. Do this as soon as the app is online, because the first person to fill it in owns the shop records. After that the form disappears and the database refuses any second login.

### Updating a project that is already running
Never run `schema.sql` again. Run only the files you have not run yet, in this order. All customers and bills stay.
1. `supabase/update-one-login.sql`, only if you started with the very first version (email logins)
2. `supabase/update-tracking.sql`, if you started before order tracking was added
3. `supabase/update-backup.sql`, if you started before the backup button was added

Then run `npm install` and deploy the new code.

### Forgot the password?
Run this in the Supabase SQL Editor with your own new password:

```sql
update auth.users set encrypted_password = extensions.crypt('NEW-PASSWORD', extensions.gen_salt('bf'))
where id = (select id from public.profiles where role = 'owner');
```

## 3. Put it online
1. Push the folder to a private GitHub repository and import it in Vercel.
2. Add the same two values under Environment Variables and deploy.

## 4. First day in the shop (Settings)
- Address, mobile and paper sizes
- Next bill number, to continue from the old bill book
- Stitching rates and karigar names
- Style choices: add or remove to match the shop
- GST: off until you turn it on. It applies to new bills only.

## Customer tracking and UPI
- Every bill has a QR. The customer scans it and sees the stage, delivery date and balance, without a login. Anyone holding that bill or link can see the same, but never the mobile number, measurements or other orders.
- The QR appears only when the app is opened at its live https address. To print bills from a PC running localhost, set `NEXT_PUBLIC_SITE_URL` to the live address.
- Add the UPI ID in Settings to print a payment QR with the balance. Make one small real payment to test it. Payments are not recorded by themselves: check that the money arrived, then press Take payment.

## Backup
- Settings > Backup downloads one .zip with an Excel file to read and `backup.json` to restore from. Keep the .zip as it is. Home shows a reminder after 7 days.
- The file holds customer names, mobile numbers and measurements, so store it somewhere private.
- To restore: make a new Supabase project, run `schema.sql`, connect the app, create the login, then Settings > Restore a backup. Do this before adding any customer. Bill numbers, history and the QR codes on old bills keep working if the web address is the same.
- The login password is not in the backup.

## Printing
Choose the paper at the top of the bill or slip. In the Chrome print window pick the same paper, keep scale at 100% turn off "Headers and footers" and turn on "Background graphics". The bill prints in colour on A5 and A4, and in plain black on the 80mm roll.

## Shop logo and bill header
- Logo: `public/shop-logo.png`. Bill banner: `public/bill-header.jpg`. Replace the file and keep the same name and shape.
- The address and phone on the A5 and A4 bill are part of the banner picture. If they change, make a new banner. The 80mm roll uses the text from Settings.

## Good to know
- Sizes: type `25 1/2`, `25.5` or `24 x 14`. Enter moves to the next box.
- Language: the Marathi / English buttons are at the bottom of the menu. Each phone or PC remembers its own choice.
- To change a Marathi word, edit `src/lib/marathi.ts`. Measurement and garment names are in `src/lib/garments.ts`.
- To change the password, open Settings > Login.
- To change the measurement boxes, edit `src/lib/garments.ts`.
