# Master-painting brief — selected cottage scene

Updated 2026-12-21 after Gil's art-direction iterations with ChatGPT. This supersedes the original village/mill style-test composition; the historical brief is available in Git history. The selected composition is an artistic reference, not yet a production clean plate. Production layers are deferred until M5.

## Approved composition

- Wide 16:9 painterly Alpine pastoral meadow, with a winding stream extending from the distant valley into the foreground.
- One stone-and-timber cottage on the left bank, a chimney, and a clearly visible footpath leading to the house. No village or watermill in this scene.
- A dramatic nearby mountain rising close behind the cottage; sharp, steep distant snow-capped peaks across the background.
- One large, impressive spreading oak in the meadow on the right bank, below the peaks in apparent height; retain clear space around it for layering.
- Farm animals on the meadow: a cow, three sheep and a hen, with varied orientations. No pig. Animals are included in the reference only; separate sprites later.
- Keep the chosen framing, brushwork, palette and relative positions. Do not redesign the scene while cleaning up the reference.

## Reference and clean plate

[Selected master reference (smoke removed)](../art/reference/alpine-cottage-master-reference.png) — 1670×941 RGB PNG, style and placement reference only. The source is approximately 16:9; the M5 production canvas and overscan remain unchanged.

- Reference: the selected scene with animals for scale, placement and style. Remove the chimney smoke now; no smoke is painted into the final source art.
- Clean plate (M5): matching scene without farm animals, smoke, sun, moon, stars, clouds, fog, precipitation, lit windows, birds, people, strong cast shadows, strong water reflections or text. Inpaint hidden terrain before extracting production layers. Retain the cottage, oak and path.
- Use soft neutral daytime lighting in production. The chosen reference has directional highlights and shadows; correct them when preparing production layers so relighting is consistent.
- Production canvas remains 2816×1584 (2560×1440 visible). Preserve composition with overscan; do not stretch the reference. Maintain stable anchor points and a single perspective. See ASSET_SPEC.md.

## Dynamic additions (engine, not painting)

- Chimney smoke when outside temperature is below 15 °C; driven by wind and smoothly faded.
- Independent animal movement, grazing/pecking, idle and varied facing directions; restrict to meadow navigation areas. No pig.
- Clouds, sun/moon, weather, seasonal changes, river animation and window lighting remain engine-driven.

## Acceptance checklist for M5

- [ ] Visually matches the selected cottage, stream, oak and dramatic mountain composition.
- [ ] No baked-in dynamic elements in production clean plate.
- [ ] Neutral daylight and minimal directional shadows; river reflections compatible with shader.
- [ ] Consistent perspective, clean alpha edges and fully inpainted occluded areas.
- [ ] Independent oak/tree assets, animal sprites, anchors and meadow navigation metadata.
- [ ] All layers and masks satisfy ASSET_SPEC.md and fit the common canvas.

Claude should review the selected reference for layer separation before M5. No final layer extraction or sprite production yet.
