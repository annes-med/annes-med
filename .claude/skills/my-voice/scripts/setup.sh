#!/usr/bin/env bash
# Builds the local voice engine once per container (a few minutes). No API key.
# Plain HTTPS downloads on purpose: the hub client's cas-server host is blocked in cloud sessions.
set -euo pipefail
H="${MY_VOICE_HOME:-$HOME/.cache/my-voice}"; mkdir -p "$H"
command -v uv >/dev/null || pip install -q uv
[ -x "$H/venv/bin/python" ] || uv venv -q --python 3.11 "$H/venv"
"$H/venv/bin/python" -c "import habibi_tts, faster_whisper, speechbrain, parselmouth" 2>/dev/null || \
  uv pip install -q --python "$H/venv/bin/python" "torch==2.8.0" "torchaudio==2.8.0" habibi-tts faster-whisper speechbrain praat-parselmouth
get(){ [ -s "$H/$1" ] && return 0; mkdir -p "$(dirname "$H/$1")"; curl -fsSL --retry 3 -o "$H/$1.part" "https://huggingface.co/$2"; mv "$H/$1.part" "$H/$1"; }
A=SWivid/Habibi-TTS/resolve/main/Specialized/ALG
get model/alg/model.safetensors $A/model_100000.safetensors
get model/alg/vocab.txt $A/vocab.txt
for f in config.yaml pytorch_model.bin; do get model/voc/$f charactr/vocos-mel-24khz/resolve/main/$f; done
for f in config.json model.bin preprocessor_config.json tokenizer.json vocabulary.json; do
  get whisper/$f mobiuslabsgmbh/faster-whisper-large-v3-turbo/resolve/main/$f; done
for f in hyperparams.yaml embedding_model.ckpt mean_var_norm_emb.ckpt classifier.ckpt label_encoder.txt; do
  get spk/$f speechbrain/spkrec-ecapa-voxceleb/resolve/main/$f; done
sed -i "s#^pretrained_path:.*#pretrained_path: $H/spk#" "$H/spk/hyperparams.yaml"
echo "ready: $H/venv/bin/python"
