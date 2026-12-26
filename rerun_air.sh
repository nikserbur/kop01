#!/bin/bash
set -eu
cd "$(dirname "$0")"
dir=${1:-.venv/tunnel-r5}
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
c++ -std=c++20 -O3 -ffast-math -DCLASSIC -DSLIP -DEMPTY src/air.cpp -o "$dir/empty"
"$dir/empty" 80 500 "$threads" "$dir/empty.bin"
.venv/bin/python src/check_empty.py "$dir/empty.bin"
calc gt8 "45 36 32" -DSLIP
calc flat5 "45 32" -DSLIP -DFLAT
calc nofoil 45 -DSLIP -DNO_WING
calc moving "45 32"
calc moving_flat "45 32" -DFLAT
calc belt 45 -DBELT
.venv/bin/python src/analyze_gt.py "$dir"
.venv/bin/python src/stream.py "$dir/gt8"
c++ -DCLASSIC -DSLIP -std=c++20 -O3 src/mask.cpp -o .venv/mask
.venv/mask flow/mask.bin
node src/warm.cjs 9000
node src/check_live.cjs
node src/check_paths.cjs
.venv/bin/python src/check_aero.py
.venv/bin/python src/inspection.py
.venv/bin/python src/view.py
