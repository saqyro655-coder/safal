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
- LINE: `@709xqgza` (`https://line.me/R/ti/p/@709xqgza`)
- Email: safalghimire2007@gmail.com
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
