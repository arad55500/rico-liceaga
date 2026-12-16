# Rico Liceaga, REALTOR®

A one-page portfolio site for Rico Liceaga, REALTOR® with Greenridge Realty in Grandville, Michigan.

**Live site:** https://arad55500.github.io/rico-liceaga/

## What's on the page

- **Hero:** an animated sunset over Lake Michigan (canvas waves, sun glints, stars), kinetic headline, floating badges
- **Marquee bands** that speed up, reverse and skew with your scroll
- **Count-up stats** taken from Rico's recent transactions
- **Testimonial** that lights up word by word as you scroll
- **Closings map:** a hand-built SVG map of West Michigan. The coastline draws itself, routes run from the Grandville office to each home, and hovering a home or a pin shows a photo card
- **Where Rico works:** expanding panels with hand-drawn animated scenes: the Grand Rapids skyline and Blue Bridge, the Muskegon lighthouse at sunset, the Muskegon River through Newaygo County pines, and Grand Junction blueberry fields
- **Photo lightbox:** click any listing photo to open a large version that zooms out from the card, with next and previous controls
- **Scroll-driven timeline** for buying and selling, with icons that draw in
- **FAQ:** answers to common Michigan buyer and seller questions, in a smooth accordion
- **Payment estimator** with an animated donut chart, including Michigan property tax and PMI
- **Contact form** that opens the visitor's email app with the note filled in (no backend needed)
- **Tonight's sunset time** over Lake Michigan in Muskegon, calculated live in the hero
- A Call / Text / Email bar on phones, a back-to-top button with a scroll-progress ring, and animated wave dividers
- Smooth scrolling, a custom cursor, magnetic buttons, an intro curtain (shown once per visit), a themed 404 page and a footer wordmark that fills with sunset color

Motion respects `prefers-reduced-motion`. The page still works and shows all content if JavaScript or the CDN fails to load.

## Structure

```
index.html          the page (the map SVG is generated into it)
css/styles.css      all styles
js/waves.js         canvas sunset and waves for the hero
js/main.js          interactions and animation (GSAP, ScrollTrigger, SplitText, Lenis)
assets/             favicon and a downloadable contact card (.vcf)
tools/build-map.mjs generates the West Michigan map SVG
```

Libraries load from jsDelivr: [GSAP](https://gsap.com) 3.15 with ScrollTrigger and SplitText, and [Lenis](https://lenis.darkroom.engineering) 1.3.

## Editing

**Add or change a closing:** copy one `<li class="closing">` block in `index.html` and update the photo, price, address, details, `data-status` (`sold` or `pending`) and `data-lat` / `data-lon`. The pin and route appear on the map automatically.

**Change the base map** (coastline, rivers, roads, town labels): edit `tools/build-map.mjs`, then run:

```powershell
node tools/build-map.mjs
```

**Preview locally:**

```powershell
python -m http.server 8765
```

Then open http://localhost:8765.

## Notes

- Listing photos and Rico's headshot load from the Greenridge / MichRIC image CDNs, so they stay in sync with his Greenridge profile. If a URL changes, update it in `index.html`.
- Sales data comes from MichRIC IDX data on Rico's Greenridge profile, and the testimonial is the one published there. The bio, process steps and other copy are drafts for Rico to review.

---

Made by Arad Okanin | [aradokanin.com](https://aradokanin.com)
