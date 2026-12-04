# Assistant avatar assets

`body-*.webp` (128 px) and `face-*.webp` (128 px, `-small` 64 px) draw the static avatar from CSS. `pose-<shape>.webp` is the sprite sheet behind 40 px avatars and `pose-<shape>-small.webp` the one behind 24 px and smaller. A sheet is fetched only once an avatar animates or follows the pointer.

## Sheet layout

Columns are head turns, 11 per sheet from -5 to 5. Rows come in frame units: 5 body tilts (-18 to 18 degrees), then eye sets of 5 tilts each, 0.625 frame tall, in this order: default, happy, wink, surprised, sleepy, love, (small sheet only) surprised-small, love-small, then the left and right busy eyes. The large sheet uses 80 px frames and 30 frame rows, the small sheet 48 px frames and 36.25 frame rows. `AssistantAvatar.module.scss` reads those numbers from `--pose-rows` and the `--assistant-avatar-*-row` variables, so a new layout only changes that block.

## Source

The Blender project `assistant-avatars.blend` is kept with the design files, outside this repository. Re-export each sheet with the layout above at 96 px frames, then for the large sheets drop the two small eye sets and scale to 80 px frames.
