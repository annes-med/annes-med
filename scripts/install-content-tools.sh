#!/usr/bin/env bash
# Installs the content-creation kits that are too large to keep in this repository.
# Usage: bash scripts/install-content-tools.sh [remotion|shotcraft|stickman|herk|openmontage|shorts|notebooklm|plugins ...]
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
}

ALL=(remotion shotcraft stickman herk openmontage shorts notebooklm plugins)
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
