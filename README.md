# Elma Market — Corporate Website

Corporate website for **Elma Market**, a regional grocery chain operating in Hatay, Türkiye since 2013 with branches in Karağaç, Arsuz and Belen.

The site presents the company, its store network, sustainability approach and press coverage, and introduces **Elma Gelsin**, the company's upcoming grocery delivery app. It is a static, dependency-free front end: no framework, no build step, no runtime libraries.

**Live:** https://elma-market.com

---

## Elma Gelsin — in development

I am currently developing **Elma Gelsin**, a native mobile grocery ordering and delivery app for Elma Market customers. It will be available on the **App Store** and **Google Play** soon.

Planned capabilities:

- Browsing the full product catalogue (8,000+ SKUs) by category
- Basket management and checkout with cash-on-delivery or in-app payment
- App-exclusive weekly promotions
- Live order tracking from store to door

Until the release, the website shows the app in a *coming soon* state: store buttons are disabled and the device previews open an informational dialog instead of redirecting. Switching the site to the released state is a one-line change (see [Configuration](#configuration)).

---

## Features

- **Hero with background video** — muted, looping, slowed-down video behind a rotating three-slide carousel, with a pause control and a poster fallback.
- **Animated store illustration** — a self-contained SVG scene of the Belen branch (clouds, garlands, traffic, a walking shopper) animated purely with CSS keyframes inside the SVG.
- **Accessible tabs** for vision, mission and values (`role="tablist"`, `aria-selected`, arrow-key navigation).
- **Elma Gelsin showcase** — three CSS-built device mockups (categories, home screen, live tracking) plus feature list and store links.
- **Press section** with a lightbox gallery for photo sets and an embedded YouTube player (privacy-enhanced `youtube-nocookie.com` domain), loaded only on demand.
- **Embedded Google Map** with a directions deep link.
- **Scroll reveal and animated counters** via `IntersectionObserver`.
- **Responsive layout** down to 360 px with an off-canvas mobile navigation.
- **Motion-safe** — every animation, including those inside the SVG illustration, respects `prefers-reduced-motion`; the hero video starts paused for those users.
- **Progressive enhancement** — content stays visible if JavaScript is unavailable; reveal effects are scoped behind a `.js` class.

## Tech stack

| Layer      | Choice                                                                 |
|------------|------------------------------------------------------------------------|
| Markup     | Semantic HTML5                                                         |
| Styling    | Plain CSS with custom properties (design tokens), BEM-style naming     |
| Scripting  | Vanilla JavaScript (ES2020), no dependencies                           |
| Icons      | Single external SVG sprite referenced with `<use>`                     |
| Typography | Plus Jakarta Sans via Google Fonts, with a system font fallback stack  |
| Hosting    | Cloudflare Workers static assets (any static host works)               |

## Project structure

```
.
├── index.html
├── kvkk.html                   # Personal data protection notice
├── cerez-politikasi.html       # Cookie policy
├── gizlilik-politikasi.html    # Privacy policy
├── yorum.html                  # Branch picker for Google reviews (QR target)
├── robots.txt                  # Crawler rules
├── sitemap.xml                 # Sitemap for search engines
├── assets
│   ├── css
│   │   ├── main.css            # Design tokens, base styles, components, breakpoints
│   │   └── chat.css            # Site assistant chat window
│   ├── js
│   │   ├── main.js             # Feature initialisers, loaded with defer
│   │   └── chat.js             # Site assistant chat window
│   ├── img
│   │   ├── brand/              # Logo variants (horizontal, light, mark)
│   │   ├── illustrations/      # Animated SVG store scene
│   │   ├── press/              # Press coverage photos
│   │   ├── icons.svg           # SVG icon sprite
│   │   └── hero-poster.jpg     # Video poster frame
│   └── video
│       └── hero.mp4            # 720p H.264, audio stripped
├── worker
│   └── index.js                # Worker: serves assets, answers /api/chat via Gemini API
├── wrangler.jsonc              # Worker config (assets, rate limit, model)
├── .assetsignore               # Files excluded from the public assets
└── README.md
```

## Getting started

No installation or build is required. Because the icon sprite and SVG illustration are loaded as external resources, serve the folder over HTTP instead of opening `index.html` from the file system.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

Any other static server works equally well, for example `npx serve .`.

## Configuration

Runtime options live in the `config` object at the top of `assets/js/main.js`:

```js
const config = {
  appReleased: false,
  appStoreUrls: {
    ios: "https://apps.apple.com/tr/app/elma-gelsin/idXXXXXXXXX",
    android: "https://play.google.com/store/apps/details?id=com.elmamarket.gelsin",
  },
  slideInterval: 6000,
  counterDuration: 1600,
  heroPlaybackRate: 0.85,
};
```

When Elma Gelsin ships:

1. Replace the placeholder store URLs in `appStoreUrls`.
2. Set `appReleased` to `true`. Store buttons become live links, and tapping a device preview sends iOS and Android visitors straight to the matching store.
3. Update the "Çok yakında" copy in `index.html`.

Brand colours, radii, shadows and spacing are defined as custom properties in the `:root` block of `assets/css/main.css`.

## JavaScript architecture

`main.js` is organised as small, single-purpose initialisers that are called once at the end of the file:

| Function              | Responsibility                                                   |
|-----------------------|------------------------------------------------------------------|
| `initHeader`          | Sticky header state and off-canvas mobile navigation             |
| `initHeroSlider`      | Carousel with autoplay, dots and arrow controls                  |
| `initHeroVideo`       | Playback rate and pause/play toggle                              |
| `initTabs`            | ARIA tab pattern with keyboard support                           |
| `initRevealOnScroll`  | `IntersectionObserver` reveal effects and number counters        |
| `initAppLinks`        | Coming-soon / released behaviour for store links and previews    |
| `initLightbox`        | Photo gallery and on-demand YouTube embed                        |
| `initFooterYear`      | Keeps the copyright year current                                 |

## Deployment

The site runs on Cloudflare Workers: static assets plus a small Worker (`worker/index.js`) that answers the site assistant at `/api/chat` using the Gemini API. Deploy with:

```bash
npx wrangler login
npx wrangler deploy
```

The Gemini key is stored as a Worker secret and never in the code:

```bash
npx wrangler secret put GEMINI_API_KEY
```

The model is set by `GEMINI_MODEL` in `wrangler.jsonc`, with fallbacks in the Worker when a model is overloaded. Requests are rate limited per IP (8 per minute).

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (desktop and mobile). The site relies on CSS custom properties, `aspect-ratio`, `clip-path` and `IntersectionObserver`; older browsers fall back to static content.

## Content and media

Press photos and the linked video belong to their respective publishers (İskenderun Org, Söz Gazetesi); each item is credited and links to the original article. Logos and brand assets © Elma Market. All rights reserved.
