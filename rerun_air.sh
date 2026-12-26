#!/bin/bash
set -eu
cd "$(dirname "$0")"
dir=${1:-.venv/tunnel-r7}
threads=${THREADS:-8}
mkdir -p "$dir"
calc() {
  name=$1
  grids=$2
  shift 2
  mkdir -p "$dir/$name"
  c++ -std=c++20 -O3 -ffast-math -DCLASSIC "$@" src/air.cpp -o "$dir/$name/lbm"
  for h in $grids; do
    case "$h" in
      45) steps=6250;;
      36) steps=7800;;
      32) steps=8800;;
    esac
    echo "$name, dx=$h, n=$steps"
    "$dir/$name/lbm" "$h" "$steps" "$threads" "$dir/$name/field$h.bin" 20000 2>"$dir/$name/log$h"
  done
}
.venv/bin/python src/verify_wall.py
.venv/bin/python src/verify_fan.py
calc road6 "45 36 32" -DDIFFUSE
calc slip6 45 -DSLIP
calc reference5 45 -DR5 -DDIFFUSE
calc fan6 45 -DDIFFUSE -DFAN
calc long6 "45 36 32" -DDIFFUSE -DFASTBACK
calc road7 "45 36 32" -DDIFFUSE -DFASTBACK -DFILLETS
calc slip7 45 -DSLIP -DFASTBACK -DFILLETS
calc fan7 45 -DDIFFUSE -DFASTBACK -DFILLETS -DFAN
calc lower7 45 -DDIFFUSE -DFASTBACK -DFILLETS -DLOWMOUNT
calc cut7 "45 32" -DDIFFUSE -DFASTBACK -DFILLETS -DUNDERCUT
.venv/bin/python src/air_mask_check.py "$dir"
.venv/bin/python src/analyze_gt.py "$dir"
.venv/bin/python src/stream.py "$dir/road7" "$dir/road6" "$dir/long6" "$dir/cut7"
c++ -DCLASSIC -DDIFFUSE -DFASTBACK -DFILLETS -std=c++20 -O3 src/mask.cpp -o .venv/mask
.venv/mask flow/mask.bin
node src/warm.cjs 9000
node src/check_live.cjs
node src/check_paths.cjs
.venv/bin/python src/inspection.py
.venv/bin/python src/check_aero.py
.venv/bin/python src/view.py
