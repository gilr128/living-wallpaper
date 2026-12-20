# Master-painting brief for ChatGPT (style tests)

Editable copy with a composition sketch: https://claude.ai/artifact/CdQmzzDKK1g2NtScVHa3Xi

This brief is for style tests only. Generate test paintings of the whole scene and pick one art direction.
Production layers come in M5 and will be cut from the master you choose.

## 1. Leave out (the engine adds these)

| Leave out | Why |
|---|---|
| Sun, moon, stars | Drawn by code in their real positions |
| Clouds, mist, fog, rain, falling snow | Separate moving layers driven by live weather |
| Strong cast shadows, sunbeams, golden-hour or sunset colours | Lighting changes all day |
| Lit windows, lanterns | Windows light up after sunset through a mask |
| Chimney smoke, birds, people, animals | Animated separately, or left out |
| Strong reflections in the river | Reflections are a shader effect |
| Text, signature, frame, vignette, watermark | Would show on the desktop |

## 2. Composition (16:9; x from the left, y from the top, in % of the frame)

| Element | Position | Notes |
|---|---|---|
| Sky | y 0–38% | Plain, flat, pale blue-grey |
| Far snow peaks | ridgeline ~y 25–40%, full width | Alpine, hazy blue, snow-capped |
| Forested foothills | y 40–55%, left and right | Open in the centre |
| Valley meadows | y 55–88% | Rolling fields, hedgerows, paths |
| River | from x 50%, y 55% down to the bottom edge at x 55–65% | Narrow far away, wider in front; calm |
| Watermill | left bank, x 33–41%, y 60–70% | Wheel on the river side, seen from the side, fully visible |
| Village | x 60–85%, y 54–66% | 5–8 cottages, thatched or slate roofs, chimneys; no round doors |
| Trees | left x 3–20%, right x 86–98% | Summer green |
| Foreground | y 88–100% | Grass only |
| Left edge | x 0–15% | Calm, low contrast (desktop icons) |

If the output isn't 16:9, keep important elements out of the outer 8% of each edge.

## 3. Style and lighting

- Soft, even, bright overcast daylight from above; minimal soft shadows.
- One eye level, slightly above the valley; a single horizon line.
- Painterly, but not busy. Natural, slightly muted colour.
- Original design: no film sets and no named living artists' styles.

## 4. Prompts

Base prompt (paste first):

```
Create a wide 16:9 landscape painting for a desktop wallpaper.

Scene: a peaceful pastoral valley in summer, an English countryside village meeting the Swiss Alps. Distant snow-capped Alpine peaks across the full width, hazy blue. Forested foothills on the left and right, opening in the centre so the valley recedes into the distance. Gentle green meadows with hedgerows. A calm river enters from the far valley at the centre and winds toward the bottom edge, slightly right of centre, narrow in the distance and wider in front. On the river's left bank, a little left of centre, a small stone-and-timber watermill with its wooden water wheel seen from the side, fully visible. Right of centre, a cluster of 5 to 8 cottages with thatched or slate roofs and chimneys. Clusters of leafy trees at the left and right edges. A strip of grass along the bottom.

Lighting: soft, even, bright overcast daylight from above; minimal soft shadows; no strong cast shadows, no sunbeams, no sunset or golden-hour colours.

Sky: plain, flat, pale blue-grey, with no clouds, no sun, no moon and no stars.

Do not include: smoke, birds, people, animals, lit windows, lanterns, fog, mist, rain, snow falling, strong water reflections, text, signature, border or vignette.

Keep the left 15% of the image calm and low in contrast. Keep important elements away from the outer edges.
```

Style lines (add one per test):

- A, storybook gouache: `Style: classic storybook illustration in gouache, soft edges, gentle painterly brushwork, warm and inviting.`
- B, romantic oil landscape: `Style: 19th-century romantic oil landscape painting, rich but natural colour, fine atmospheric depth, visible brushwork.`
- C, watercolour and ink: `Style: loose watercolour with light ink linework, airy and calm, soft washes, restrained detail.`

Fix-up prompts:

- `Same image, but make the lighting flat and overcast; remove all cast shadows and any warm sunset tones.`
- `Same image, but replace the sky with a plain flat pale blue-grey sky with no clouds, sun or moon.`
- `Same image, but make the mill's water wheel fully visible from the side, not hidden by trees or the building.`
- `Same image, but make the left 15% calmer: lower contrast, less detail.`

## 5. Judging checklist

- [ ] Plain sky (no clouds, sun or moon)
- [ ] Neutral lighting (no strong shadows, no warm tint)
- [ ] One horizon line; peaks across the full width
- [ ] River path clear from the distance to the bottom edge
- [ ] Mill wheel fully visible, on the river, from the side
- [ ] Clear gaps between village, mill, trees and mountains (cuttable into layers)
- [ ] Calm left edge
- [ ] Works as a thumbnail
- [ ] Nothing from the leave-out list

Send 1–3 finalists to Claude for a layer-separation check before M5.
