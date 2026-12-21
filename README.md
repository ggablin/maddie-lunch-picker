# Maddie's Lunch Picker

A kiosk-style lunch ordering app for the family iPad. Zero dependencies: Node 18+ only.

## Maddie's Sticker Book

The school lunch screen shows the meal with a big green check (yes) and red X (no). When school offers alternate entrées, the X opens the On the Go menu first. Each pick fills a compartment in Maddie’s own lunchbox. Tap a compartment on the review page to change one choice, including a skipped treat (shown as a candy with a red no-sign). Changing the school meal reopens the meal options and keeps her snack.

**One order per lunch day.** Once she sends an order, the home screen switches to "All set": it shows pictures of what she picked, and the only button is **Play for stars**. That button runs rounds of three games (a reading game, then a number game or matching, then a sentence or matching game) using foods from her menu, then a cheer screen with Play again / All done. Ordering opens again by itself when the next school day comes up (after midnight). The server enforces it too: a second order for the same day gets 423 and the kiosk reloads to "All set". To let her pick again (a mistake or a change of plans), open admin > Order history > **Let her pick again**, then reload the iPad. Stars still follow the usual rule (one star per word or level per day), so extra rounds help her earn stars on words she hasn't done that day; replaying the same word doesn't add more.

TT occasionally sneaks a bite. After a successful order, the box flies off and Maddie and TT celebrate together. Turn on Reduce Motion for still poses. The kiosk uses the drawings in `public/art.js` with sticker shading in `public/book.js` and page styles in `public/book.css`. Custom food photos still take priority.

When she sends it, both parents get: `Maddie's lunch for Friday, Dec 18: Buying school lunch (Tacos). Snack: Funyuns.`

## Kids
With more than one kid switched on (admin > Settings > Kids), the kiosk opens on **Who's playing?** and each kid taps her picture. The two faces in the corner of the home screen go back to it, and so does 5 minutes without a tap, even mid-game, so one kid's answers don't land on another's report card.

- **Maddie** (the first kid) orders lunch and plays the kindergarten games. Her settings are the top-level ones in `menu.json` and her progress stays in `/data/learning.json` and `/data/attempts.json`.
- **Millie** plays only (no ordering), at the preschool level. She is an entry in `menu.kids` (built in until admin saves one), and her progress is in `/data/kids/millie/`.
- API calls take `?kid=millie`; no `kid` means the first kid, and an unknown one is refused (404).
- Avatars are `public/<avatar>.svg` (list in `AVATARS` in `server.js`).

**Preschool games** need no reading; TT asks and every answer is a big tap. A round is three games:
- **Find the letter:** capitals, her own name's letters first, six at a time. A letter with 3 stars is learned and the next one joins. Look-alikes (M/N/W, O/Q) never share a screen.
- **Find the food:** TT names a food and she picks its picture; the word shows once she finds it.
- **Count them:** TT counts along as she taps, then she finds that number (to 3, to 5, to 10).
- **Colors and shapes:** colors, then shapes, then both ("Find the blue star!").
- **Which has more?:** two groups of food, getting closer in size.

Levels, stars and stickers follow the same rules as Maddie's math games.

## Test copy (`/test/`)
The real kiosk on throwaway data: same menu, same recorded voices, but progress and orders go to a temp folder that starts as a copy of the real progress. It sends no emails or texts and has no admin. **Start over** in the corner tag makes a fresh copy; so does every deploy. New voice clips it needs are saved with the real ones.

## Run locally
```
node server.js
```
Open http://localhost:3000 (kiosk) and http://localhost:3000/admin (PIN `dev` locally).

## Parent admin (`/admin`)
Tabs along the sticky header: **Today** (next lunch, order status, today's games, order history), **Menu** (school lunch and the item lists), **Report card**, **Words & math** (trick words, math settings, stickers) and **Settings** (name, sounds, TT's voice, notifications). The URL hash keeps the tab (`/admin#report`).
- **School lunch:** type the lunch next to each date. Blank = she goes straight to packing. Tick **No school** for holidays and the kiosk skips that day (Friday dinner asks about Monday automatically).
- **Out of something?** Flip its switch off and it disappears from the kiosk. Flip it back on when you restock.
- **Photos:** tap any picture to use a real photo (snap the actual Funyuns bag). Real packaging is easier for a 5-year-old to recognize than a drawing.
- **Hidden door on the iPad:** press and hold the orange "Hi Maddie!" sign for 2 seconds to open admin from the home-screen app.
- **Order history** is on the Today tab.

## Report card
Every reading and math question she answers is logged in `/data/attempts.json` (last 5,000): the game, the question, the right answer, the tiles she tried first, and whether she got it on the first try. Admin > **Report card** has:
- 7 / 30 / 90 day / all-time ranges and an Everything / Reading / Math filter, which scope everything below them.
- Stat tiles: first-try score (with the change from the period before), questions answered, reading and math scores, trick words learned.
- Charts: first-try score by day (reading blue, math orange) and questions per day, with hover details and a daily numbers table.
- First-try score by game, math levels, the trick words she misses most, and every question grouped by day (switch to show only misses).

**Order email:** each order sends an HTML email in the sticker book style: her lunch with pictures, then today's report card (score, reading vs math, new stars, and each question she needed another try on, with the answer and what she tapped first). Texts and push get the same summary in one line. Admin > Settings > **Preview the email** shows it with her latest order.

## TT's voice (ElevenLabs)
TT does all the talking in an ElevenLabs voice: Teddy Twinkle normally, Tony (a custom Jersey wiseguy voice) in **wiseguy mode** (admin > Settings > TT's voice). Wiseguy mode also swaps his lines, which live in `public/lines.js`.
- Set `ELEVENLABS_API_KEY` on Railway (or in a local `.env`). Without it, TT uses the iPad's built-in voice.
- Each phrase is generated once and saved in `/data/tts`, so it is only paid for the first time. On startup and after every admin save, the server records any new phrases for the active mode in the background (about 57 phrases; roughly 1,500 characters for a full set).
- The server only sends TT's own lines and the words on the menu to ElevenLabs, and caps new recordings at 400 per day.
- Optional: `ELEVENLABS_MODEL` (default `eleven_v4`; falls back to `eleven_multilingual_v2` if the account rejects it).
- If a voice errors with "voice not found", add that voice to My Voices in the ElevenLabs Voice Library first.

## Public demo (GitHub Pages)
https://ggablin.github.io/maddie-lunch-picker/ is rebuilt from `main` on every push by `.github/workflows/pages.yml`.
- Kiosk only, no admin. `demo/demo.js` stands in for the server: it serves the sample menu from `seed-menu.json`, sends no orders, and TT uses the device voice.
- Add `?wiseguy=1` to the URL (or use the link in the corner tag) to try wiseguy mode's lines.
- Keep the kiosk's paths relative (`style.css`, `api/menu`) so it works under the `/maddie-lunch-picker/` path.

## School lunch (Nutrislice)
Oakview's menu comes from the district's Nutrislice site. Its public JSON feed, one week per request:
`https://wdeptfordk12.api.nutrislice.com/menu/api/weeks/school/oakview-elementary/menu-type/lunch/YYYY/MM/DD/`
- The server reads the next 4 weeks on startup and every 6 hours. Each school day gets the main lunch (the first entree under "Lunch") with its food photo, plus the "On the Go" entrees (the grab-and-go alternates). Weekdays with no menu between published days are marked no school (winter break).
- Days a parent edits by hand in admin are marked manual and never overwritten.
- Admin > School lunch has the menu link (paste a different Nutrislice page to switch schools) and a Sync now button.

## Reading challenges

Maddie gets a short reading game before the menu starts and after each part of it (school lunch, lunch, fruit, treat, snack):

- **Today's word / Find the word:** TT says one of her kindergarten trick words and she finds it among 3-4 word tiles.
- **Match them up:** drag each word onto its picture (tapping a word, then its picture, works too).
- **Which one says it?:** TT says a food and she finds its name with no pictures.
- **Fill in the words:** TT reads "My snack is Funyuns." or "I have Funyuns for my snack." and she drags two missing trick words into the blanks (or taps them in order), then TT reads it back.

Wrong taps wiggle; after two misses the answer glows, so she always finishes. Whenever TT talks, the matching words on screen light up one by one (read-along). A trick word earns a star each night she reads it right on the first try, up to 3; her stars are in **My words** on the welcome screen. Progress is saved in `learning.json` on the volume.

**My lunchbox:** she starts with a TT sticker plus a gift of 3 more (change the gift in admin > Words & math), and unlocks a new one every time a word reaches 3 stars (28 stickers). Every fifth one (star, heart, gem, crown, rainbow) is a special holographic sticker: rainbow sheen, multicolor glitter, a silvery glitter border, a sweeping glint and twinkling stars. On the My lunchbox screen she drags stickers onto her lunchbox, drags them around, taps to spin, and drags them off to peel them. Only one of each sticker can be on the lunchbox: stickers already on it look faded in the tray. Dragging a faded one moves the one on the box, and tapping it makes the one on the box wiggle while TT says it's already there. She can paint it one of six colors (purple to start). Her decorated lunchbox is the "Pack my lunch" picture. Saved in `learning.json`.

In admin (**Words & math**): turn challenges to every section, start and end only, or off; paste her class's trick-word list; see each word's stars and today's word.

## Math challenges

With math on (admin > Words & math, on by default), the reading game comes at the start and after lunch, and a math game comes after fruit, treat and snack:

- **Count them:** pictures of the food she just picked. She counts them herself (TT stays quiet); tapping one marks it with a check so she can keep her place. Then she drags the number into the box.
- **Number train:** "What comes after 46?" A train with one empty car; she drags the right number in. Wrong choices are the ones kids mix up: the other direction, the digits swapped (64), ten off, two off.
- **Add them up:** two groups of her food, like 3 + 2 = ?. TT asks "What is 3 plus 2?"
- **TT eats:** "Maddie has 5 snacks. TT eats 2. How many are left?" The eaten ones fly into TT's mouth and leave dashed outlines.

The four games rotate so she doesn't get the same one twice in an order.

Each game has 3 levels (counting: 1-10 in ten frames, 1-10 scattered, 11-20 in two ten frames; number train: to 20, to 50, to 99; adding: sums to 5, sums to 10, counting on from a number; TT eats: from 5, from 10, from 10 with "7 - 3 = ?" written). Five right on the first try in a row moves her up, two misses in a row move her down. The admin "Highest number" setting caps the number train. A level earns a star per night she gets it right on the first try; 3 stars on a level unlock a lunchbox sticker. Her number stars show at the bottom of My words. Numbers 0-100 and every question are recorded whole (about 400 clips, made by the voice warm-up). Progress is saved in `learning.json` under `math`.

## TT's pronunciation
`public/lines.js` has a `PRONOUNCE` table per mode. The screen keeps the normal spelling; only the text sent to ElevenLabs is respelled (for example "Fuhgeddaboudit" is sent as "forget about it"). Changing a respelling re-records just the affected lines.

## Deploy to Railway
1. Push this folder to a GitHub repo and create a Railway service from it (start command `node server.js` is picked up from package.json).
2. Add a **volume** mounted at `/data` (menu edits, photos and order history live there; without it they reset on every deploy).
3. Set variables:
   - `ADMIN_PIN` (required on Railway; admin stays locked without it)
   - `ELEVENLABS_API_KEY` (TT's voice)
   - `GEMINI_API_KEY` (optional): turns on the sparkle **Make a photo** button in admin, which creates a food photo for an item from its name (Google `gemini-nano-banana-3`, about 3 cents a photo, override with `GEMINI_IMAGE_MODEL`; capped at 25 photos a day). Uses Gemini's Interactions API and falls back to `generateContent` for older models.
   - `OPENAI_API_KEY` (optional): the same button using OpenAI `gpt-image-2.6-flare` (override with `OPENAI_IMAGE_MODEL`). Only used when no Gemini key is set.
   - Text messages via Twilio: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM=+1...` (your Twilio number), `NOTIFY_PHONES=+1...,+1...`. US numbers must be registered for texting (toll-free verification) before Twilio will deliver.
   - Email via Resend: `RESEND_API_KEY`, `NOTIFY_EMAILS=you@x.com,wife@y.com`, `NOTIFY_FROM="Lunch Counter <lunch@your-verified-domain>"`. Pictures and links in the email use `RAILWAY_PUBLIC_DOMAIN` (set by Railway); set `PUBLIC_URL` to override.
   - and/or phone push via ntfy (free, no account): `NTFY_TOPIC=<long random string>`, then subscribe to that topic in the ntfy app on both phones.
4. Generate a domain, open `/admin`, tap **Send test message**.

## iPad setup
1. Open the Railway URL in Safari, Share -> **Add to Home Screen**. It launches full screen with its own icon.
2. Optional: Settings -> Accessibility -> **Guided Access** keeps her inside the app (triple-click to start/stop).

## Notes
- Animations turn off automatically if the iPad has Settings > Accessibility > Motion > Reduce Motion switched on.
- The celebration screen pairs TT with `public/maddie.svg`. The illustration includes its own animation and reduced-motion styles.

## Later (doors left open)
- `GET /api/order/next?pin=...` returns the next school day's order as JSON plus a plain-text sentence: ready for an Alexa skill or an iOS Shortcut ("Hey Siri, what's Maddie having for lunch?").
- History is stored in `/data/orders.json` (one order per school day; a second order is refused until a parent clears it in admin).
- Kids beyond the first are entries in `menu.kids`; adding another needs an entry and an avatar.
