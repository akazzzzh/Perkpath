# Perkpath

Perkpath helps Chennai residents find places nearby, compare payment card benefits, and read terms. It works in a browser with local guest access.

## Run locally

Use Node.js 22.13 or newer. This project was tested with Node.js 24 and Chromium.

```sh
npm ci
npm start
```

Open [Perkpath on localhost](http://localhost:3000). Set `PORT` to change the default port. The Node server serves the app, local artwork and fonts, map data and Leaflet. HTTPS or localhost is needed for live browser location.

## Try it

- The first visit opens sign-in. Email, Google and guest access each open the same four preference steps. Guest mode includes the sample wallet near Velachery. Sample offers illustrate the interface. They do not establish eligibility. Use **Wallet → Use my own wallet** to replace this example with your own local profile. The confirmation clears changes made in the example.
- The first **Open Today** after setup starts a seven-step tour. Next, Back, the arrow keys, Skip tour and Escape are supported. Each local browser profile remembers that the tour has been shown.
- Open **Nearby → Use GPS** and grant permission. Alternatively, choose an area, pan the map and select **Search this area**, or tap the map to set a pin. **All Chennai** searches 2,437 place records. The All category mixes cafés, restaurants, groceries, pharmacies and other venues with at most three fuel stations. Select Petrol for the full fuel list. GPS starts with a current position request, then watches for movement while the page is visible. If denied, choose an area or allow location in browser settings and retry. Distances are straight-line estimates.
- Choose **Wallet → Add a card**. Search by bank or product, or select **Add unlisted card** to enter the product name, type and network. Do not enter any account or payment numbers.
- **How to use it** opens a single offer view. Enter a bill or choose a preset, then check eligibility and the inline card terms. **Mark Offer as Used** records the displayed savings in this browser. Open Activity below Saved in the sidebar or phone menu to search redemptions, filter by card, review terms, add an offer manually or remove an entry. Total Saved includes instant savings and manually recorded cash savings. Reward points and estimated future credits are separate. Sample estimates are examples and the app cannot verify transactions.
- **Ask** uses local matching by default. Say hello to chat or ask about a specific purchase to see tappable suggestions. Ask for a different neighbourhood, browse more places, or enter a bill amount after choosing a supported example discount. Each question is matched separately to English, Tamil script or Tanglish. Local replies use curated explanations and language patterns. Unusual transliterations and ambiguous phrases may be misclassified. The Tamil interface uses public/tamil.js and public/i18n.js. Shop names use public/merchant-names.js. Search accepts both the original name and its Tamil spelling. Less common shops and neighbourhoods use phonetic spellings. Card names, user text and third-party map tiles retain their original language. Run python3 tests/tamil_ui.py against port 3000 to check both layouts. Chat is text-only. Choose Small, Medium, Large or Largest under Settings → Accessibility to resize text across the app.
- Use **Settings → Appearance** to choose light, dark or device theme. Phone settings are under **More**. Use **Settings → Privacy and data** to export the profile or remove stored receipts.

## Data and privacy

The directory has 175 selectable products in personal mode. Product summaries cover a subset of those cards. See `public/directory.json` for issuer page addresses and `public/catalog.js` for curated entries and example labels. Check the exact variant, current source terms, caps, expiry and exclusions before spending. There is no live feed of bank balances, merchant eligibility, offers or opening hours. Nearby suggestions combine available category and merchant rules with distances. A matching place is never proof of acceptance.

Map and location data are derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The local snapshots are `public/places.json` and `public/streets.json`. Each place stores its name, coordinates, category, area index, listed hours, vegetarian flag and OSM identifier. The 1,042 area labels include neighbouring localities. Coverage and business details may change. Only the device position updates live. The optional street detail layer loads tiles from OpenStreetMap. Directions open Google Maps with the destination coordinates.

Cards, names, settings, imported benefit text, and saved answers stay in localStorage in the current browser profile. Unsaved conversations and live coordinates are held in memory. Saved items may reveal nearby places. Storage is not encrypted by the app and does not sync between devices. Avoid sensitive content, especially on shared devices. A sign-out ends the session and leaves the browser data in place. Reports download as JSON. Alerts appear in the app.

## Conversational replies

For the same server-side chat as the preview, run `node setup-chat.mjs` once before starting the server. This downloads and verifies the [Qwen3 1.7B Q4_K_M weights](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF) (1.11 GB, Apache 2.0). The source ZIP omits the model weights. Use a host supported by node-llama-cpp with a few GB of free memory. Set `LOCAL_CHAT=off` to disable this service entirely.

Greetings, refusals and card lookups work in the browser. When a model is installed, open-ended messages use the Perkpath server by default. The server receives the redacted question and up to three recent casual exchanges. It runs one generation at a time and clears model history between replies. The first generation can take several seconds. Responses may be inaccurate, especially with uncommon transliterations. To keep casual chat browser-only, turn off **Conversational replies** under **Settings → Privacy and data**.

## Authentication

Follow [Supabase setup](SUPABASE_SETUP.md) to enable six-digit email codes and Google sign-in. Use only public project credentials in the browser. Guest access requires no credentials.

## Optional integrations

Set environment variables on the server, then restart it. Guest mode needs none of these.

| Variable | Purpose |
| --- | --- |

## Design and testing

The app uses markup from 98 screen variants from the supplied HTML boards. The runtime picks responsive and theme variants, populates them with local data and replaces the illustrative map with Leaflet. Typography and artwork are served from the project. See [Design notes](DESIGN_NOTES.md) and [font licences](public/font-licenses.txt).

The compiled views and assets are included. To regenerate them, put the original boards at `_reference/page1.html` through `_reference/page9.html` and run `python3 extract.py`. The original boards remain in the Cloud workspace and are unnecessary to run the app.

For browser tests, install the Python Playwright package and Chromium, then run `npm test`. The test starts its own server on port 3218. It checks phone and desktop flows, dark mode, simulated Chennai GPS, area and radius filters, Ask, saving, benefit details, nearby matches, custom cards and onboarding.

For additional interactive tests, run `python3 tests/nearby.py` and `python3 tests/conversation.py` with the preview running on port 3000.
