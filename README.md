# SafalSites

A portfolio website for a small-business web design service, plus six sample client websites to show potential customers.

## What's inside

| Page | File | What it shows |
|------|------|---------------|
| Portfolio (main site) | `index.html` | Services, sample work, pricing, process, contact form, WhatsApp button |
| Restaurant demo | `samples/restaurant/index.html` | Menu, opening hours, map, book a table on WhatsApp |
| Salon demo | `samples/salon/index.html` | Service price list, gallery, reviews, booking form that sends to WhatsApp |
| Shop demo | `samples/shop/index.html` | Product grid with filters, cart, order sent on WhatsApp |
| Ramen demo | `samples/ramen/index.html` | Menu, limited special, hours/closing day, ticket-machine note, takeout order on WhatsApp |
| Café demo | `samples/cafe/index.html` | Drinks and sweets menu, Wi-Fi/outlet info, gallery, hours, reservations |
| Nail salon demo | `samples/nail/index.html` | Price list, first-visit discount, designs, booking policy, booking form on WhatsApp |

Plain HTML, CSS and JavaScript. Nothing to install or build.

## Contact details used on the site

- Phone / WhatsApp: +81 90-8285-2556 (`819082852556` in WhatsApp links)
- LINE: `@709xqgza` (`https://lin.ee/9rMYBDO`)
- Email: info@safalsites.com (Namecheap forwards it to safalghimire2007@gmail.com; Gmail "Send mail as" replies from it)
- Prices are in Japanese yen (¥). Edit the Pricing section in `index.html` to change them.

## See it on your computer

Open `index.html` in any browser by double-clicking it.

## Put it online for free (Netlify)

1. Make a free account at https://app.netlify.com (sign up with GitHub).
2. Click **Add new site → Import an existing project → GitHub**.
3. Choose this repository. Leave build settings empty and click **Deploy**.
4. Netlify gives you a link like `your-name.netlify.app`. Share it on LinkedIn, Fiverr, WhatsApp and Instagram.

The contact form works automatically on Netlify. Messages appear under **Site → Forms**, and you can turn on email notifications there.

## Japanese / English

Every page has a **日本語 / EN** button. Visitors whose phone or browser is set to Japanese see Japanese first; their choice is remembered.

To change a translation, edit the `data-ja="..."` text on the same line as the English text, for example:

```html
<h2 data-ja="シンプルな料金プラン">Simple packages</h2>
```

The switching logic is in `js/i18n.js`. The shop demo's product names are in the `products` list inside `samples/shop/index.html`.

## Sample sites: photos, slideshow and design styles

Every sample site has:

- **A photo slideshow** at the top that changes every 5 seconds (visitors can also tap the dots or swipe).
- **3 design styles**. The 🎨 button at the bottom right switches between them, and the choice is remembered. A link can open a style directly, for example `samples/ramen/index.html?style=2`.
- **Photo slots**. Until you add photos, each slot shows colourful artwork instead.

| Sample | Styles (1 / 2 / 3) | Photo files to add in `samples/<name>/photos/` |
|--------|--------------------|-----------------------------------------------|
| ramen | Traditional / Pop / Minimal | `hero-1.jpg` … `hero-3.jpg`, `gallery-1.jpg` … `gallery-4.jpg` |
| salon | Elegant / Luxe / Fresh | `hero-1.jpg` … `hero-3.jpg`, `gallery-1.jpg` … `gallery-4.jpg` |
| cafe | Natural / Retro / Night | `hero-1.jpg` … `hero-3.jpg`, `gallery-1.jpg` … `gallery-6.jpg` |
| nail | Soft / Chic / Coral | `hero-1.jpg` … `hero-3.jpg`, `design-1.jpg` … `design-4.jpg` |
| restaurant | Warm / Garden / Royal | `hero-1.jpg` … `hero-3.jpg`, `gallery-1.jpg` … `gallery-4.jpg` |
| shop | Fresh / Vivid / Organic | `hero-1.jpg` … `hero-3.jpg`, one per product: `banana.jpg`, `apple.jpg`, `mango.jpg`, `tomato.jpg`, `potato.jpg`, `carrot.jpg`, `milk.jpg`, `eggs.jpg` |

**To add a photo:** save it with exactly the file name above (lowercase, `.jpg`) in that sample's `photos` folder. On GitHub, open the sample's folder, then choose **Add file → Upload files** and type `photos/` before the file name. It appears on the site after the next deploy; no code changes are needed. Wide photos (about 1600×1000 pixels, under 400 KB) work best for `hero-*`; square-ish photos for the rest. Use only photos you're allowed to use, such as your own, public-domain/CC0 photos, or AI-made images.

**Photos in use (Dec 2026).** Each sample has `photos/hero-1.jpg` (the first slide of its top slideshow), chosen by the owner from Unsplash (free to use, no credit required). The other slots still show the built-in designs until more photos are added.

**Preview pictures on the main page.** The portfolio cards and the revolving cards at the top show screenshots of each sample in its 3 styles: `images/previews/<sample>-1.webp` … `-3.webp` (720×450). If you change a sample's look (for example after adding photos), take new screenshots of `samples/<sample>/index.html?style=1`, `?style=2` and `?style=3` and replace those files.

The shared code is in `js/samples.js` and `css/samples.css`. Each style's colours are at the bottom of the `<style>` block in that sample's `index.html` (look for `Style 2` and `Style 3`).

## Main page extras

- **Price calculator** (Pricing section): prices are in `js/main.js` (`BASE`, `PAGE`) and in the checkboxes' `value` in `index.html` (search for `calc-opt`). "Send this on LINE" opens LINE with the choices written out.
- **"I like this one" and "Try it with your shop name"** (in the hero panel): the LINE message names the sample and the design on screen; the name opens the sample with `?name=…`, which `js/samples.js` puts in the logo.
- **Before / after slider**: `images/before-old.webp` is a made-up example of an old shop site (not a real business); the "after" is the ramen sample.
- **LINE QR code**: `images/line-qr.svg` (opens `https://lin.ee/9rMYBDO`). Make a new one if the LINE ID changes.
- **Dark mode**: the 🌙 button next to 日本語; colours are under `html[data-theme="dark"]` in `css/style.css`.
- **Business-type pages** (Japanese, for Google): `services/*.html`, one per business type, listed in `sitemap.xml` and linked from the footer.

## Search, link previews and other pages

- `privacy.html`: privacy policy (個人情報保護方針), linked from the footer and under the contact form.
- `thanks.html`: shown after the contact form is sent (the form's `action="/thanks.html"`).
- `images/og.png`: the preview image shown when the link is shared on LINE, Instagram, etc.
- `images/favicon.svg` and `images/apple-touch-icon.png`: the browser tab and home-screen icons.
- `sitemap.xml` and `robots.txt`: help Google find every page.

The site's address is **https://safalsites.com** (bought from Namecheap, pointed at Netlify). The old Netlify address, `safal-6dzr.netlify.app`, forwards visitors to the same page on safalsites.com (a rule in `netlify.toml`). The same file also hides project files such as this README, `package.json` and the `netlify/` folder from the public site.

**If the site address changes**, replace `https://safalsites.com` with the new address in: `index.html` (canonical, `og:` tags and the JSON-LD), `privacy.html` (canonical), `sitemap.xml`, `robots.txt` and `netlify/functions/submission-created.mjs` (the link in the confirmation email). The address printed on `images/og.png` would also need a new image.

**To add your photo** in the About section, save it as `images/safal.jpg` and follow the comment above the `avatar` in `index.html`.

## Contact form emails

The contact form (`name="contact"`) is handled by Netlify Forms:

1. Netlify → your site → **Manage → Forms** → **Turn on form detection** (only needed once). Netlify finds the form on the next deploy.
2. Submissions then appear under **Manage → Forms → contact**.
3. Add an **Email notification** there to get each new message in your inbox.

Spam protection: the hidden `bot-field` honeypot drops most automated submissions, and Netlify filters the rest. After sending, visitors land on `thanks.html`.
