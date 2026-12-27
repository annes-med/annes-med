---
name: my-voice
description: Add the user's own saved voice to a video, or make a voice-over in it, without ElevenLabs or any API key. Use whenever the user sends a video with no sound, or asks for a voice-over, تعليق صوتي, or "بصوتي". Runs locally on Habibi-TTS (Algerian model).
---

# My voice

Engine: Habibi-TTS, Algerian checkpoint. The user compared engines on 2026-12-27 and rejected Chatterbox ("سيئ جدا جدا"): do not go back to it. Habibi's weights are CC BY-NC-SA 4.0, so not licensed for commercial use: say so when a video is an ad.

`voice/` holds the user's own recordings (they asked for this, 2026-12-27). Use them only for the user's own content. The folder is git-ignored because this repository is public: never commit it here. If it is missing, ask the user for their original demo video and run `bash scripts/restore_voice.sh video.mp4`.

## When the user sends a silent video

Do it directly, without asking for a script first:

1. Look at the frames (one every 1-2 s) and note what is shown and when.
2. Write the script with the `darijadz` skill. Say only what the video shows or the user stated: no invented prices, numbers or reviews. Leave room: about 12 letters a second, plus 0.7 s between lines.
3. `bash scripts/setup.sh` (first time in a container: a few minutes).
4. Write `script.json` and run, in the background:
   `~/.cache/my-voice/venv/bin/python scripts/voiceover.py script.json out.mp4 --video in.mp4`
   Without `--video`, an `.mp3` or `.wav` output gives the voice alone.
5. Read the log, fix any WARNING, send the file.

## Script format

`[{"text": "...", "style": "question", "at": 0.5, "speed": 0.88}]`

- `style` picks which of the user's recordings the intonation copies: `question` (استفهام), `problem` (a pain point), `solution` (the answer), `benefit` (lively, تعجب and calls to action).
- `at`: start time in seconds, to match the picture. Optional.
- `speed`: 0.88 by default; lower is slower. Optional.
- Punctuation matters: ؟ and ! change the delivery. One sentence per line.

Each line gets 2 takes, about a minute each. The script keeps the best by voice similarity, correct words (Whisper) and, for questions, a rising end. If a word keeps coming out wrong, respell it, add harakat or raise `--takes`. A video's own sound is dropped unless you pass `--keep-audio 0.15`.

All lines are then moved to one base pitch (182 Hz, the user's own median) and one tone colour by `scripts/unify.py`: the user asked for the same voice across pauses (2026-12-27). Keep that step.
