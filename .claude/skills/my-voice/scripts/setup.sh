#!/usr/bin/env bash
# Builds the local voice engine once per container (about 3 minutes). No API key.
set -euo pipefail
H="${MY_VOICE_HOME:-$HOME/.cache/my-voice}"; mkdir -p "$H/model"
command -v uv >/dev/null || pip install -q uv
if [ ! -x "$H/venv/bin/python" ]; then uv venv -q --python 3.11 "$H/venv"; fi
"$H/venv/bin/python" -c "import chatterbox, faster_whisper" 2>/dev/null || \
  uv pip install -q --python "$H/venv/bin/python" chatterbox-tts faster-whisper "setuptools<81"
for f in ve.pt t3_mtl23ls_v2.safetensors s3gen.pt grapheme_mtl_merged_expanded_v1.json conds.pt Cangjie5_TC.json; do
  [ -s "$H/model/$f" ] && continue
  curl -fsSL --retry 3 -o "$H/model/$f.part" "https://huggingface.co/ResembleAI/chatterbox/resolve/main/$f"
  mv "$H/model/$f.part" "$H/model/$f"
done
# Plain HTTPS on purpose: the hub client's cas-server host is blocked in cloud sessions.
mkdir -p "$H/whisper"
for f in config.json model.bin preprocessor_config.json tokenizer.json vocabulary.json; do
  [ -s "$H/whisper/$f" ] && continue
  curl -fsSL --retry 3 -o "$H/whisper/$f.part" "https://huggingface.co/mobiuslabsgmbh/faster-whisper-large-v3-turbo/resolve/main/$f"
  mv "$H/whisper/$f.part" "$H/whisper/$f"
done
echo "ready: $H/venv/bin/python"
