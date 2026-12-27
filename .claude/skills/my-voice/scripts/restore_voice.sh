#!/usr/bin/env bash
# Rebuilds voice/ from the owner's original 132 s demo video (the one that opens "باش تحفظ القرآن أصعب حاجة تواجهك").
set -euo pipefail
V="$1"; O="$(cd "$(dirname "$0")/.." && pwd)/voice"; mkdir -p "$O"
R="pan=mono|c0=c1"   # the right channel is the clearer one
ref(){ ffmpeg -v error -y -ss "$2" -to "$3" -i "$V" -vn -af "$R,highpass=f=70,loudnorm=I=-20:TP=-2,afade=t=in:d=0.02" -ar 24000 "$O/$1.flac"; }
pause(){ ffmpeg -v error -y -ss "$2" -to "$3" -i "$V" -vn -af "$R,highpass=f=80,afftdn=nr=8:nf=-42" -ar 24000 "$O/pause-$1.flac"; }
ref question 101.76 108.86; ref problem 3.64 8.72; ref solution 9.33 18.55; ref benefit 93.0 96.94
pause open 14.98 15.40; pause short 26.62 27.0; pause mid 24.36 24.92
pause breath1 8.62 9.28; pause breath2 14.66 15.44; pause breath3 18.46 19.08
