---
name: book-video
description: Make videos and visuals that sell or explain a printed book - 3D book (opening cover, turning pages), book ads for Facebook/Instagram/TikTok, explainers of how the book works, mockups, voice-over in Algerian darija. Use for "إعلان كتاب", "شرح الكتاب", "كتاب 3D", "فيديو للكتاب", "book ad", "book trailer", "book mockup", or any video about «المرشد المعين».
---

# Book videos

Everything here runs locally and free. Start from the closest existing project in `videos/`, copy it to a new folder, and change the copy.

| Need | Start from | Notes |
|---|---|---|
| Realistic 3D, pages that curl, soft light | `videos/book-blender/book_scene.py` | Blender/Cycles on CPU |
| Fast 3D with Arabic text and zooms on real pages | `videos/book-3d/book3d.html` | CSS 3D, one browser screenshot per frame |
| Explainer of the method over real photos | `videos/book-explainer/explainer.html` | same renderer |
| Short ad | `videos/book-ad/ad.html` | 20 s |
| Reel in Remotion | `videos/openmontage` | |
| Story with a character | skill `directing-stickman-videos` | |

Missing tool? `bash scripts/install-content-tools.sh blender cli` (all names are in the script).

## Render

Blender: about 7 s per frame at 540x960 and 20 s at 1080x1920 on 4 cores, so test a few frames, then render the final in the background.

    ~/.blender-py/bin/python videos/book-blender/book_scene.py -- --out OUT --frames 1,85,170 --samples 12 --res 540x960
    ~/.blender-py/bin/python videos/book-blender/book_scene.py -- --out OUT --samples 32 --res 1080x1920

HTML scenes: `node render.js OUT 30 DURATION` for every frame, or `node render.js OUT 30 DURATION 1,5,9` for stills. Then join with ffmpeg.

## Page and cover images

- A page needs a flat, straight, full image, 1000x1400 or larger, best exported from the print PDF. Crops from angled photos leave blank corners (the current `videos/book-blender/tex/page_left.jpg` and `page_right.jpg` have them). Ask the owner for the PDF pages before a final 3D render.
- No PDF? Send the owner `assets/capture-cards.pdf` (print at 100%, cut 4 corner cards; page 2 is the how-to, also `assets/capture-guide.png`). Then straighten the photos: `python3 scripts/flatten_page.py photo.jpg --out DIR --even-light`. It measures the page size, corrects the angle, and says which photo to retake. It cannot flatten a curled page. Look at every result before using it.
- Cover cut-out from a photo: `rembg i photo.jpg cover.png`.
- Use the current edition's photos. Editions differ in cover, order and number of repetitions; read the numbers off the photos, never from memory.

## Rules when the book is a mushaf

- Never generate, retype, redraw or edit Quran text. Show real page images only, or plain strokes that stand for lines.
- Never show a page mirrored. After any change to page geometry, look at both sides of a turned page at a size where the words can be read. In Blender, no Solidify on pages with two images.
- Arabic books open from the right: the turning page travels from left to right.
- No text, sticker or logo over an ayah. No music under recitation, and never an AI voice for an ayah; ask before adding music at all.

## Words and voice

- Darija copy: skill `darijadz`, then run `.claude/skills/darijadz/scripts/darija_lint.py` on it. Ads: `/ads`, `ad-hook-analyzer`, `ugc-ad-scripts`, `book-marketing`.
- Structure that fits a book ad: problem in the first 2 seconds, the turn, how the book works shown on a real page, the cover, then one call to action (order, cash on delivery).
- Claims, price, delivery and phone come from the live order site or the owner. No invented reviews, results or scarcity.
- Voice, best first: the owner's own recording; ElevenLabs with a native Arabic voice; `edge-tts --proxy "$HTTPS_PROXY" --voice ar-DZ-IsmaelNeural` (or `ar-DZ-AminaNeural`). ElevenLabs' default English voices sound bad in darija. Send a short sample for approval before mixing. edge-tts is unofficial; its use in paid ads is unverified.

## Before delivery

Vertical 1080x1920, 30 fps, text away from the top 250 px and bottom 350 px. Look at a contact sheet of the encoded file, check that Arabic letters join and no box glyphs appear, and check loudness (about -15 LUFS).
