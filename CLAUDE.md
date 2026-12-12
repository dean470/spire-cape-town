# Spire website: notes for Claude

This repository is the Spire by Signatura sales website. It is a static site (no build step).

## How it goes live
- Pushing to `main` publishes it to GitHub Pages (https://dean470.github.io/spire-cape-town/) in about a minute.
- https://signatura.biz/SpireSales is a WordPress page that shows the GitHub Pages site full-screen in an iframe. It needs no change when the site changes.
- So "publish" means: commit to `main` and push. Before pushing, show Dean the change (a screenshot or the diff) and wait for his OK, unless he has said to go ahead.

## Files
- `index.html`: all page content and copy. `perch-projections.html`: the Perch page.
- `styles.css`: styles. `app.js`: price list, filters and unit pop-ups. `live-prices.js`: live price feed.
- `epic.js`, `motion.js`: animations. `whatsapp.js`: floating WhatsApp button. `consent.js`: cookie banner and map consent.
- `data.js`: fallback unit data (used only if the live feed fails). `plans.js`, `explorer.js`, `views.js`: floor plans, tower explorer, floor views.
- `assets/`: images.

## Rules
- After changing any CSS or JS file, bump the `?v=` tag on every `<script>`/`<link>` in `index.html` (and `perch-projections.html`) so phones don't keep the old copy.
- Prices and availability come live from a published Google Sheet (unit, price, status only). Don't hard-code prices into the page. Never add buyer names, agents' notes or email addresses to anything in this repo: it is public.
- Price list rules: Available shows the price; Reserved units are hidden; "OTP sent out" and "Sold" are greyed and show "Sold". Unit 1701 is the Penthouse.
- Contacts on the site: Quintin Harris 063 614 2297, Caitlin Soloman 079 257 9075, Chante Geel 072 763 1441. Lead forms say "one of our Spire sales team".
- Never write "first choice". Keep the page `noindex, nofollow`.
- Keep the GoHighLevel register form embed exactly as it is (form 2shx9XwJxM30ZiC2ohqO).
- `assets/downloads/` holds the PDF that past Spire emails link to: don't move or delete it.
- Check the page on a phone-sized screen (375 px wide) as well as desktop after layout changes.
