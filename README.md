# Kangra Valley — 3D Himachal Countryside & Mountain Trek

Step into **Kangra Valley, Himachal Pradesh** right from your browser—built with plain HTML, CSS, and vanilla ES Modules powered by Three.js via CDN (no build step required, ready for GitHub Pages).

**Live Link (after enabling GitHub Pages):** `https://kevalshingala4.github.io/kangra-valley-3d/`

---

## Highlights & Valley Experiences
* **Crystal-Clear Glacial Stream:** Wade right into the stream with animated footstep ripples, underwater sunlight caustics, mossy boulders, river-stone cairns, lily pads, a moored rowboat, and **28 colorful swimming fish**.
* **Authentic Pahadi Landmarks:**
  * **Wooden Arch Bridge & *Jhula Pul* Suspension Bridge** strung with fluttering *Lungta* prayer flags
  * **Traditional *Gharat* Watermill** with a spinning wooden paddle wheel
  * **Palampur Tea Terraces & Step-Farms** with woven *tokri* baskets
  * **Meera Didi's *Kath-Kuni* Cottage** (*"Siddu khaoge kya?"*) — eat hot Siddu for a **+50% sprint stamina boost**
  * **Chacha Ji's Pahadi Chai Tapri** — enjoy warm ginger-cardamom *kulhad chai*
  * **Lala Ji's Kiryana Store** — pick up biscuits to feed **Sheru the Golden Dog**
  * **Riverside Stone Mandir** — ring the hanging brass *Ghanti* bell and receive *Tilak* & *Prasad* from **Pandit Sharma Ji**
  * **Hilltop Bodh Math Summit** — hike past yellow-and-black kilometer stones to spin the golden Prayer Wheels, strike the bronze **Singing Bowl**, greet **Lama Tenzin**, and view the whole valley beneath the **snow-crowned Dhauladhar peaks**
* **Living Wildlife & Vehicles:** Grazing sheep, upper-ridge mountain goats, soaring birds, a Bir-Billing paraglider, a sculpted Himachal mountain jeep, and a village cyclist.
* **Hindi NPC Voices & Procedural Audio:** Spoken Hindi (`hi-IN`) lines with English subtitles, location-aware mountain wind, babbling river water, distant *bansuri* flute, bird calls, and temple/bowl harmonics.

---

## Controls
* **Desktop:** `WASD` or `Arrow Keys` to walk • `Shift` to jog • **Drag mouse** to look around • `E` to interact
* **Mobile / Tablet:** **Left virtual thumbstick** to walk • **Drag open screen** to look around • **`JOG`** & **`AUTO WALK`** circular buttons • **`TAP`** prompt pill to interact

---

## File Structure
* `index.html` — Viewport, start overlay, circular radar canvas, HUD controls, and mobile touch UI
* `styles.css` — Frosted-glass HUD styling, touch locks, and responsive mobile layout
* `src/world.js` — Rolling terrain, crystal-clear water shader, Dhauladhars, trees, grass, and all landmarks
* `src/entities.js` — Villagers, Sheru, sheep, goats, colorful fish, birds, paraglider, jeep, and cyclist
* `src/dialogue.js` — Bilingual Hindi/English NPC dialogues and Web Speech synthesis
* `src/audio.js` — Zero-asset procedural mountain wind, river water, bansuri, bell, and singing bowl
* `src/minimap.js` — Rotating GTA-style circular radar with task waypoint rings
* `src/main.js` — Main loop, movement, buffs, sky mood switching, and interactions
