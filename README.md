# Diorama

Your business, as a world. A small 3D world built from a business name, a type, a colour and three things to show, shareable as one link that opens on any phone.

Live: https://naha1981.github.io/diorama/

## What it is

A self-serve builder for small businesses. The owner types their details, picks a colour, and a stylised 3D world of their place is generated in the browser. It can be spun, zoomed and tapped. Each highlight is a marker; the enquiry button opens the business's own WhatsApp with a pre-filled message.

No account, no server, no database. The world travels inside the link (`#/w/<base64url json>`), so any static host can serve it and the link never expires.

## Run it

Any static server:

```
cd site && python3 -m http.server 8000
```

Then open http://localhost:8000.

## How it is built

- `site/index.html`, `site/styles.css` — the shell and the design
- `site/app.js` — routing, the builder, link encoding, the world page
- `site/world.js` — the three.js scene: eight business types (trades, guest house, salon, restaurant, gym, car wash, tours, venue, shop), lighting, day/dusk, markers, touch orbit and pinch
- `site/vendor/three.module.min.js` — three.js r169, MIT (see `THREE-LICENSE.txt`)

No build step, no framework, no tracking, no external requests at runtime.

## Paying for it

Free to build. R249 once-off to have a world published under the business's own name on a short link, with details kept up to date. Orders go through NahaLabs on WhatsApp.

## Licence

MIT for the app code. three.js keeps its own MIT licence.
