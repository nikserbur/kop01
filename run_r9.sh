#!/bin/bash
set -eu
cd "$(dirname "$0")"
dir=${1:-.venv/tunnel-r9}
threads=${THREADS:-8}
flags=(-std=c++20 -DCLASSIC -DDIFFUSE -DFASTBACK -DFILLETS -DUNDERCUT -DR8 -DR9 -O3)
for variant in road9 control9 long9; do
 mkdir -p "$dir/$variant"
 rise=93
 if [[ "$variant" = control9 ]]; then rise=66; fi
 extra=()
 if [[ "$variant" = long9 ]]; then extra=(-DLONG_CENTER); fi
 c++ "${flags[@]}" "${extra[@]}" -ffast-math -DRAMP_RISE=$rise src/air.cpp -o "$dir/$variant/lbm"
done
for dx in 32 30; do
 steps=8800
 if [[ $dx = 30 ]]; then steps=9400; fi
 for variant in road9 control9 long9; do
   echo "$variant $dx mm"
   "$dir/$variant/lbm" "$dx" "$steps" "$threads" "$dir/$variant/field$dx.bin" 20000 2>"$dir/$variant/log$dx"
 done
done
.venv/bin/python src/r9.py "$dir"
c++ "${flags[@]}" -DLONG_CENTER src/mask.cpp -o .venv/mask
.venv/mask flow/mask.bin
node src/warm.cjs 6000
node src/check_live.cjs
node src/check_paths.cjs long9
.venv/bin/python src/inspection.py
.venv/bin/python src/check_aero.py
.venv/bin/python src/check_r9.py
.venv/bin/python src/view.py
