# Safar

*Safar* (سفر) is Urdu for journey. One Pakistani art truck, one life, one long day's drive.

You start before dawn at sixteen with a bare truck. The road forks seven times, and you steer. Each turning paints a panel and ties something new to the roof. Small lights along the road are small good things; drive through them and they light the truck. At every fork, another you takes the other road. At the top of the pass, at night, you can see all 127 of them in the valley, and you can sound your horn.

The road runs through Pakistan: Punjab, Multan, Lahore, Karachi, Makran, Skardu, Hunza, Islamabad, Cholistan, Gojal and Khunjerab. Which of them you see depends on how you turn. Each has its own landmark, and its own people singing as you pass.

A drive takes about four and a half minutes. Headphones help.

## Controls

| | |
|---|---|
| Steer | drag, tap a side, or ← → / A D |
| Horn | the horn button, or Space |
| Pause | P or Esc |
| Mute | M |

## Run it

```sh
npm install
npm run dev      # http://localhost:5173, also reachable from a phone on the same network
npm test         # the road, the land under it, the songs
npm run build    # type check, then dist/
```

`dist/` is a static site; put it on any host. After you know its address, change `og:image` in `index.html` to a full URL, because most apps ignore a relative one when they draw a link preview.

## How it is made

TypeScript and three.js, nothing else. There are no models, photos, textures or sound files: the truck, its paint, the land, the sky and the music are all generated in the browser. The only downloads are the code and four Google fonts.

| File | What it does |
|---|---|
| `src/story.ts` | every word: forks, consequences, memories. Start here to change the story. |
| `src/path.ts` | the shape of the road, and age by distance |
| `src/biomes.ts` | what each landscape looks like |
| `src/world.ts`, `nature.ts`, `city.ts` | the land, trees and buildings, laid out ahead of the truck |
| `src/pakistan.ts` | the landmarks, houses and animals of each region |
| `src/truck.ts`, `art.ts` | the truck and its painting |
| `src/shader.ts`, `sky.ts` | light, materials, weather, film look, time of day |
| `src/audio.ts`, `chant.ts` | the score, engine, wind and horn; the singing in each region |
| `src/main.ts` | camera, steering, story beats, the loop |
| `src/poster.ts` | the picture you keep at the end |

At load it times a few real frames and picks the sharpest picture the device can hold, then keeps adjusting while you drive.

[LOOK.md](LOOK.md) lists every visual technique, place and song.

In development, `safar.at(metres, [-1, 1, …])` in the console jumps to a point on the road with those turnings taken.
