# Multiverse of Your 20s — Pakistan Edition (3D Interactive Simulator)

An interactive **3D future-life simulator** built with **React Three Fiber, Three.js, custom GLSL shaders, procedural PBR textures, stylized persona voice-blips, and procedural Web Audio spatial soundscapes**.

Drop into a micro-detailed floating 3D Pakistani student bedroom at **Age 18 (2026)**, pick one of **5 sculpted 3D Decision Artifacts** orbiting a glowing quantum vortex, and watch your entire room, weather, bank balance, sanity, and destiny morph year by year until **Age 28 (2036)**.

---

## Highlights

- **Micro-Detailed Morphing 3D Room:** Procedural walnut/oak/mahogany PBR wood grain, lime plaster walls, a `1024×1024` woven Pakistani Tekke Bokhara rug, Truck-Art & Lahore Synthwave wall posters, split AC unit, clickable UPS inverter, retro digital alarm clock, steaming GLSL chai cup, articulated brass desk lamp, and evolving laptop → curved dual-monitor battlestation.
- **5 Sculpted 3D Decision Artifacts & Authentic Pakistani Paths:**
  1. **MBBS / Doctor Grind** *(Sculpted Chrome Stethoscope)* — House job, ICU ECG vital-signs tower, USMLE/PLAB crucible.
  2. **CS / Remote Tech & Freelancing** *(RGB Mechanical Keyboard + Emerald USD Prism)* — Dual ultrawide setup, tempered-glass RGB PC tower, rising USD crystals vs. AI disruption.
  3. **Study Abroad Gamble** *(Pakistani Green Passport + Orbiting Jet)* — Room physically transforms into a snowy European studio with a cast-iron radiator, courier delivery backpack, commuter bike wheel, and glowing holographic Visa Countdown Clock.
  4. **CSS / Bureaucracy Gamble** *(Brass Fountain Pen + Crimson Wax Seal)* — Ribbon-tied *Dawn* newspaper fortresses, brass globe, and potential metamorphosis into a Commissioner's office with a rippling Pakistani flag.
  5. **Startup / Wildcard Creator** *(Chrome & Neon Retro Rocket)* — Espresso cart, podcast boom mic & ring light, founder whiteboard, and levitating holographic MRR bar chart.
- **Interactive Desi Chaos Physics:**
  - **Overclock Pak Ceiling Fan (Speed 99):** High-RPM motion blur disc, spraying electric sparks, jet-turbine roar, and 14 swirling 3D sticky notes orbiting the room.
  - **WAPDA Load-Shedding Mode:** Breaker clunk, blinking red UPS LED, 50Hz inverter hum, and an interactive mouse-following **3D flashlight cone** to explore the blackout room.
  - **Sip Chai:** Click the steaming clay cup anytime for ceramic foley, bounce animation, and a `+Sanity` boost.
  - **Aunty / Phuppo Voice Roast:** Instant dynamic voice roasts tuned to your real-time PKR income, sanity, and age.
- **Procedural Spatial Audio & Stylized Game Voice Blips:** Zero external MP3 bloat and zero robotic TTS — 100% Web Audio API soundscapes (lo-fi harmonic pads, Pak Fan whirr/turbine, monsoon rain/thunder, 50Hz UPS hum, 15 synthesized foley SFX) paired with *Celeste/Undertale*-style persona musical voice blips, live 12-bar audio equalizer, and typewriter Roman-Urdu subtitles.
- **21 Plot-Twist Dilemmas & 16 Archetype Endings:** High-stakes choices at key ages leading to shareable **1200×1500 downloadable PNG 2036 Multiverse Dossier Cards** embedded with a live snapshot of your 3D room.
- **Parallel Universe Split-Screen Mode:** Compare two live-morphing 3D rooms side-by-side (*"Abu's MBBS vs. My Remote CS"*) with a synchronized Age 18 → 28 timeline scrubber and real-time PKR / sanity / family-approval deltas.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause Age 18 → 28 timeline |
| `1` – `5` | Switch 3D Camera Presets (`Overview`, `Desk`, `Window`, `Portal`, `Ceiling`) |
| `L` | Trigger / Restore WAPDA Load-Shedding (3D Flashlight Mode) |
| `F` | Overclock Pak Ceiling Fan to Speed 99 |
| `C` | Sip Steaming Chai (`+Sanity`) |
| `P` | Toggle Parallel Universe Dual-Viewport Split-Screen |

---

## Tech Stack

- **3D & Shaders:** `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` (ACES Filmic tone mapping + selective mipmap Bloom + Vignette), custom GLSL ES 1.00 shaders (`ChaiSteam`, `QuantumPortal`, `WindowSky`, `RainGlass`, `HologramBeam`, `EcgWaveform`)
- **UI & State:** React 18, TypeScript, Vite 6, Tailwind CSS v4, Zustand v5, Lucide Icons
- **Audio & Sound Design:** Pure Web Audio API procedural synthesis (ambience, 15 foley SFX, and musical persona voice-blip engine)

---

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```
