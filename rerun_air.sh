#!/bin/bash
set -eu
cd "$(dirname "$0")"
dir=${1:-.venv/tunnel}
mkdir -p "$dir"/{lip,wing,base,vent,classic,classicLip}
for version in classic classicLip wing base lip vent; do
 extra=-DNDEBUG
 case "$version" in
  classic) opt=-DCLASSIC;;
  classicLip) opt=-DCLASSIC;extra=-DNO_WING;;
  base) opt=-DBASE_NOSE;;
  wing) opt=-DSPLITTER;;
  vent) opt=-DLOUVRE;;
  lip) opt=-DNO_WING;;
 esac
 c++ -std=c++20 -O3 -ffast-math "$opt" "$extra" src/air.cpp -o "$dir/$version/lbm"
 "$dir/$version/lbm" 45 4100 "${THREADS:-8}" "$dir/$version/field45.bin" 2>"$dir/$version/log45"
 if [ "$version" != vent ]; then
  "$dir/$version/lbm" 32 5800 "${THREADS:-8}" "$dir/$version/field32.bin" 2>"$dir/$version/log32"
 fi
done
.venv/bin/python src/compare_air.py "$dir"
.venv/bin/python src/stream.py "$dir/classic"
c++ -DCLASSIC -std=c++20 -O3 src/mask.cpp -o .venv/mask
.venv/mask flow/mask.bin
node src/warm.cjs
node src/check_live.cjs
.venv/bin/python src/inspection.py
.venv/bin/python src/view.py
