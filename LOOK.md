# What makes it look and sound real

The keywords behind the picture, and where each one lives. Everything here is running in the site unless it is in the last list.

## Added in the detail pass

| Keyword | What you see | Where |
|---|---|---|
| Spalled plaster, exposed brick | old city walls with the plaster fallen away | `shader.ts` PLASTER, FACADE |
| Hairline cracks, plaster grit | walls that hold up close to the camera | `shader.ts` PLASTER |
| Moss and lichen | green in damp corners, only where the land is green | `shader.ts`, `uMoss` |
| Snow accumulation | snow on roofs, branches and the tops of rocks | `shader.ts`, `uSnow` |
| Rock strata, cavity darkening | layered cliffs with dark clefts | `shader.ts` GROUND |
| Wind ripples, snow drifts, ice glints | sand and snow that the wind has worked | `shader.ts` GROUND |
| Pebbles and clods | ground with grain, not a flat colour | `shader.ts` GROUND |
| Road aggregate, tar seams, oil stains | a road that lorries use | `shader.ts` ROAD |
| Clear-coat lacquer | a second, sharper reflection over the truck's enamel | `shader.ts` PAINTED |
| Bark ridges, leaf hue variation, waxy leaf sheen | no two trees the same green | `shader.ts` LEAF |
| Root-to-tip grass gradient, dry tips | grass with depth | `shader.ts` GRASS |
| Water foam, glitter, depth tint | the sea at Makran, the lake at Attabad | `shader.ts` WATER |
| Cloud shadows | light moving across the land | `cloudShade` |
| Specular anti-aliasing | no sparkling on fine detail | `shader.ts` |
| Atmospheric scattering by sun direction | dusk is warm on one side of the sky, cool on the other | `skyBase` |
| Distance dissolve | far buildings rise out of haze, nothing pops in | `shader.ts` vertex stage |
| Halation, contrast-adaptive sharpening | film glow round lights, crisp edges | `shader.ts` lens |

## Already in the engine

PBR metal and roughness (GGX), Fresnel, soft shadows, contact shadow, HDR, bloom, god rays, ACES tone mapping, film grain, vignette, chromatic fringe, letterbox, MSAA and FXAA, wind sway, leaf translucency, wet asphalt, puddles, tyre tracks, worn lane paint, embossed truck paint, brass and steel leaf, dust, rust, scratches, streak weathering, ambient occlusion at wall bases, lit windows, valley mist, aerial perspective, sun-lit clouds, stars, Milky Way, crescent moon, headlight beams, retroreflective signs, petals, fireflies, snowfall, golden hour, blue hour.

## Places

| On the road | Modelled on | What is there |
|---|---|---|
| Punjab | mustard country | brick kiln, buffalo, roadside shrine |
| Multan | tomb of Shah Rukn-e-Alam | brick, turquoise tile bands, white dome |
| Lahore | Badshahi Mosque, Minar-e-Pakistan, the Walled City | carved timber jharokhas over the street |
| Karachi | Mazar-e-Quaid | white marble, towers |
| Makran | Hingol, the Princess of Hope | eroded clay cliffs, camels, sailing boats |
| Skardu | northern timber-laced stone houses | deep snow, pines |
| Hunza | Baltit Fort | terraces, dry-stone walls, blossom |
| Islamabad | Faisal Mosque under the Margallas | gulmohar in flower |
| Cholistan | Derawar Fort | round thatched chaunra, ralli quilts, camels |
| Gojal | Attabad Lake, the Passu Cones | turquoise water, ferries |
| Khunjerab | the pass | snow, and the valley of other lives |

They are impressions built from photographs, not surveys. Proportions are close; details are simplified.

## Songs

One for each place, in `chant.ts`: boliyan with claps, a malang at a shrine, qawwali with harmonium, Ho Jamalo, a zahirok, a wedding surnai in Hunza, women at a dholki, a lullaby. They are sung by synthesised voices: a vocal source, moving mouth resonances, breath, consonants, slides and grace notes, with each singer slightly out of step. The tunes are original, written in the manner of each region and pulled into the raag of the hour. They use folk refrains and open vowels, not verses. There is no recitation or call to prayer.

## Left out so that phones stay smooth

Screen-space ambient occlusion, depth of field, screen-space reflections, ray tracing, 4K texture scans, volumetric clouds, interior mapping, motion blur.
