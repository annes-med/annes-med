#!/usr/bin/env bash
# Installs the content-creation kits that are too large to keep in this repository.
# Usage: bash scripts/install-content-tools.sh [remotion|shotcraft|stickman|herk|openmontage|shorts|notebooklm|plugins|hyperframes|marketing|design|cli|threejs|adskills|blender|rtk|headroom ...]
# With no names, installs all of them in parallel. Safe to run again.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="${CONTENT_TOOLS_DIR:-$HOME/content-tools}"
LOGS="$DEST/logs"
SKILLS="$HOME/.claude/skills"
export PUPPETEER_SKIP_DOWNLOAD=1 PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
mkdir -p "$DEST" "$LOGS" "$SKILLS"

# fetch <owner/repo> <commit> <folder> [sparse pattern ...]
fetch() {
  local repo=$1 sha=$2 dir="$DEST/$3"; shift 3
  [ "$(git -C "$dir" rev-parse HEAD 2>/dev/null)" = "$sha" ] && return 0
  git init -q "$dir"
  git -C "$dir" config remote.origin.url "https://github.com/$repo.git"
  git -C "$dir" config remote.origin.promisor true
  git -C "$dir" config remote.origin.partialclonefilter blob:none
  if [ $# -gt 0 ]; then git -C "$dir" sparse-checkout set --no-cone "$@"; fi
  GIT_LFS_SKIP_SMUDGE=1 git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$sha"
  GIT_LFS_SKIP_SMUDGE=1 git -C "$dir" checkout -q "$sha"
}

link() { ln -sfn "$1" "$SKILLS/$(basename "$1")"; }

install_remotion() {
  fetch remotion-dev/skills 2d814248b8204fd4ee081ec67a8d334f020a3b88 remotion-skills
  local d; for d in "$DEST"/remotion-skills/skills/*/; do link "${d%/}"; done
}
install_shotcraft() {
  fetch Vincentwei1021/video-shotcraft ab34074c46f78e9bce3ea8455203d5c684f136eb video-shotcraft
  link "$DEST/video-shotcraft"
}
install_stickman() {
  # Sample films and reference audio (about 700 MB) are left out; git fetches one when it is checked out.
  fetch doorlessai/stickman-video-director cfe229e4ef6dd36febd540c9af40808a14124ed4 stickman-video-director \
    '/skills/' '/LICENSE' '!*.mp4' '!*.wav'
  (cd "$DEST/stickman-video-director/skills/directing-stickman-videos" && npm ci --silent --no-audit --no-fund)
  link "$DEST/stickman-video-director/skills/directing-stickman-videos"
}
install_herk() {
  fetch nateherkai/herk-edit-kit 10511e5af86fc47756ea89803b397422e2d89284 herk-edit-kit
  (cd "$DEST/herk-edit-kit" && npm ci --silent --no-audit --no-fund && npm run --silent setup)
}
install_openmontage() {
  fetch OpenMontageInc/OpenMontage cdf36a075870201b164c1d865c00dbf7243c9ac0 OpenMontage
  cd "$DEST/OpenMontage"
  [ -x .venv/bin/python ] || python3 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt piper-tts
  (cd remotion-composer && npm install --silent --no-audit --no-fund)
}
install_shorts() {
  # The skill itself is in .claude/skills/shorts; this adds what it runs on.
  [ -x "$HOME/.shorts-skill/bin/python3" ] || python3 -m venv "$HOME/.shorts-skill"
  "$HOME/.shorts-skill/bin/pip" install -q -r "$ROOT/.claude/skills/shorts/requirements.txt"
  (cd "$ROOT/.claude/skills/shorts/remotion" && npm install --silent --no-audit --no-fund --no-package-lock)
}
install_notebooklm() {
  # A separate environment, so its packages cannot change the system ones.
  [ -x "$HOME/.notebooklm-skill/bin/python3" ] || python3 -m venv "$HOME/.notebooklm-skill"
  "$HOME/.notebooklm-skill/bin/pip" install -q 'notebooklm-py==0.8.7' 'markitdown[all]' beautifulsoup4 lxml
  ln -sfn "$HOME/.notebooklm-skill/bin/notebooklm" /usr/local/bin/notebooklm
  ln -sfn "$HOME/.notebooklm-skill/bin/markitdown" /usr/local/bin/markitdown
}
install_plugins() {
  # The plugins that .claude/settings.json enables; cloud sessions do not always install them.
  command -v claude >/dev/null || { echo "claude is not on PATH; skipped"; return 0; }
  local r p
  for r in jordanrendric/claude-video-vision greensock/gsap-skills pbakaus/impeccable iart-ai/motion-skills; do
    p=${r#*/}
    claude plugin marketplace add "$r"
    claude plugin install "$p@$p" --scope user
  done
  claude plugin marketplace add alexgreensh/token-optimizer
  claude plugin install token-optimizer@alexgreensh-token-optimizer --scope user
}
install_hyperframes() {
  fetch heygen-com/hyperframes c8f5d5fd0ff649393c85dc96c7ca01f1a1b0c4ea hyperframes '/skills/' '/LICENSE'
  local s; for s in hyperframes hyperframes-cli hyperframes-registry media-use reverse-any-video remotion-to-hyperframes slideshow; do
    link "$DEST/hyperframes/skills/$s"
  done
}
install_marketing() {
  # Only the skills that help with content and ads; "ads" is left out because this repository has its own /ads.
  fetch coreyhaines31/marketingskills 52e78c716af775e50b80f72025413872aa0b09b5 marketingskills '/skills/' '/LICENSE'
  local s; for s in ad-creative copywriting copy-editing social image video content-strategy marketing-psychology offers cro; do
    link "$DEST/marketingskills/skills/$s"
  done
}
install_design() {
  fetch anthropics/skills 719bc4d770751e89b8937629f83a2f87bcdef070 anthropic-skills '/skills/canvas-design/'
  link "$DEST/anthropic-skills/skills/canvas-design"
  fetch nextlevelbuilder/ui-ux-pro-max-skill e9d49eefb2d06d74e558456a66f664bd4c3e9486 ui-ux-pro-max
  local s; for s in banner-design design ui-ux-pro-max; do link "$DEST/ui-ux-pro-max/.claude/skills/$s"; done
}
install_cli() {
  # auto-editor cuts silences, edge-tts has the Algerian voices (ar-DZ), rembg removes image backgrounds.
  [ -x "$HOME/.content-cli/bin/python3" ] || python3 -m venv "$HOME/.content-cli"
  "$HOME/.content-cli/bin/pip" install -q 'auto-editor==31.13.0' 'edge-tts==7.4.2' 'rembg[cpu,cli]==2.0.98'
  local t; for t in auto-editor edge-tts rembg; do ln -sfn "$HOME/.content-cli/bin/$t" "/usr/local/bin/$t"; done
}
install_threejs() {
  fetch cloudai-x/threejs-skills 9dd1234d3a3bbc23be6d0d46bce63c2962b940c6 threejs-skills
  local s d; for s in fundamentals geometry materials textures lighting animation postprocessing loaders; do
    d=$(find "$DEST/threejs-skills" -type d -name "threejs-$s" | head -1); [ -f "$d/SKILL.md" ]; link "$d"
  done
}
install_adskills() {
  fetch iart-ai/ad-video-skills b4375b43d573c0a93257bcfbcdd907ce7d83be1d ad-video-skills '/skills/' '/LICENSE'
  fetch iart-ai/javascript-animation-skills 096fc18e7db291ea4e00f124df5da370113156b6 javascript-animation-skills '/skills/' '/LICENSE'
  fetch mbfinotti/advertising-skills ab1eb51a249978c9b7bd24b3d589c713a6198fd3 advertising-skills
  fetch jwynia/agent-skills e02ec7e226a6e4f8419fd3b88a1d8e472d421b32 jwynia-skills
  local s d; for s in ad-video-skills/ad-creative-video ad-video-skills/testimonial-video ad-video-skills/launch-video \
      javascript-animation-skills/soundtrack advertising-skills/ugc-ad-scripts advertising-skills/ad-hook-analyzer \
      advertising-skills/ad-creative-brief jwynia-skills/book-marketing; do
    d=$(find "$DEST/${s%/*}" -type d -name "${s#*/}" -not -path '*/.git/*' -exec test -f {}/SKILL.md \; -print | head -1); [ -n "$d" ]; link "$d"
  done
}
install_blender() {
  # Blender as a Python module, for videos/book-blender (3D book, curling pages).
  [ -x "$HOME/.blender-py/bin/python" ] || python3 -m venv "$HOME/.blender-py"
  "$HOME/.blender-py/bin/pip" install -q 'bpy==5.3.1'
}
install_rtk() {
  # Shortens command output before Claude reads it; the hook is in .claude/settings.json.
  # Built from source (Apache-2.0 edition) with light optimisation, to finish within the setup time limit.
  command -v rtk >/dev/null && return 0
  fetch rtk-ai/rtk 71ee8894753c3069f1d7170af8018e20cae2e998 rtk
  (cd "$DEST/rtk" && CARGO_PROFILE_RELEASE_LTO=off CARGO_PROFILE_RELEASE_CODEGEN_UNITS=256 \
    CARGO_PROFILE_RELEASE_OPT_LEVEL=1 cargo build --release --locked --no-default-features)
  install -m 755 "$DEST/rtk/target/release/rtk" /usr/local/bin/rtk
  rm -rf "$DEST/rtk/target"
}
install_headroom() {
  # Downloads the packages now, so the headroom server in .mcp.json starts quickly.
  uvx --python 3.13 --from 'headroom-ai[mcp]==0.46.0' headroom --version
}

ALL=(remotion shotcraft stickman herk openmontage shorts notebooklm plugins hyperframes marketing design cli threejs adskills blender rtk headroom)
[ $# -gt 0 ] || set -- "${ALL[@]}"
for t in "$@"; do
  [[ " ${ALL[*]} " == *" $t "* ]] || { echo "Unknown tool: $t (choose from: ${ALL[*]})" >&2; exit 2; }
done

declare -A pid
for t in "$@"; do
  # A separate bash keeps "set -e" working inside each installer.
  ( set -euo pipefail; "install_$t" ) >"$LOGS/$t.log" 2>&1 & pid[$t]=$!
done
failed=0
for t in "$@"; do
  if wait "${pid[$t]}"; then echo "ok      $t"
  else failed=1; echo "FAILED  $t (log: $LOGS/$t.log)"; tail -5 "$LOGS/$t.log"; fi
done
exit $failed
