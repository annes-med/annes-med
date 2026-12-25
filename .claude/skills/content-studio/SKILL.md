---
name: content-studio
description: Set up and open the large content-creation kits that are too big for this repository - OpenMontage, Herk Edit Kit, Video Shotcraft, Stickman Video Director and Remotion Skills. Use when the user names one of them, or asks for a full video production (promo, stickman story, long-form edit, documentary) that the smaller skills do not cover.
---

# Content studio

The kits live outside the repository and a new cloud session starts without them.
Install what the task needs, from the repository root:

```bash
bash scripts/install-content-tools.sh herk          # one kit
bash scripts/install-content-tools.sh               # everything
```

Names: `remotion`, `shotcraft`, `stickman`, `herk`, `openmontage`, `shorts`, `notebooklm`.
Versions are pinned in the script. A finished kit is skipped on the next run.

| Kit | Where | Start with |
| --- | --- | --- |
| Remotion Skills | `~/content-tools/remotion-skills` | `skills/<name>/SKILL.md` |
| Video Shotcraft | `~/content-tools/video-shotcraft` | `SKILL.md` |
| Stickman Video Director | `~/content-tools/stickman-video-director` | `skills/directing-stickman-videos/SKILL.md` |
| Herk Edit Kit | `~/content-tools/herk-edit-kit` | `CLAUDE.md`, then `.claude/skills/edit-video/SKILL.md` |
| OpenMontage | `~/content-tools/OpenMontage` | `AGENT_GUIDE.md`; Python is `.venv/bin/python` |

Read the start file and run the kit's commands from inside its folder.
Remotion, Shotcraft and Stickman are also linked into `~/.claude/skills`.
Copy finished videos into this repository or send them to the user: the kit folders are lost with the container.
