#!/bin/bash
set -eu
cd "$(dirname "$0")"
dir=${1:-.venv/tunnel-r8}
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
      30) steps=9400;;
      28) steps=10000;;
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
flags=(-DDIFFUSE -DFASTBACK -DFILLETS -DUNDERCUT -DR8)
calc road8 "32 30 28" "${flags[@]}"
calc fan8 32 "${flags[@]}" -DFAN
calc short8 "32 30 28" "${flags[@]}" -DSHORT_RETURN
c++ -O3 -ffast-math -std=c++20 -DCLASSIC "${flags[@]}" src/refine_air.cpp -o "$dir/local"
patch_run() {
  "$dir/local" "$1" "$threads" "$((28800/$1))" "$2" "$dir/road8/field32.bin" 32 "$3" "$dir/$4.bin"
}
patch_run 16 2 0 empty
for zone in 0 1; do
  for h in 16 12 8; do patch_run "$h" "$zone" 0 "patch$zone-$h"; done
  patch_run 12 "$zone" 96 "check$zone"
done
bash src/short_window.sh "$dir" "$threads"
.venv/bin/python src/refinement.py "$dir"
.venv/bin/python src/scenarios.py "$dir"
.venv/bin/python src/air_mask_check.py "$dir"
.venv/bin/python src/analyze_gt.py "$dir"
.venv/bin/python src/duct_check.py "$dir"
.venv/bin/python src/stream.py "$dir/road8" "$dir/road6" "$dir/long6" "$dir/road7" "$dir/cut7"
c++ -DCLASSIC -DDIFFUSE -DFASTBACK -DFILLETS -DUNDERCUT -DR8 -DR9 -DLONG_CENTER -std=c++20 -O3 src/mask.cpp -o .venv/mask
.venv/mask flow/mask.bin
node src/warm.cjs 6000
node src/check_live.cjs
node src/check_paths.cjs
node src/check_paths.cjs fan8
node src/check_paths.cjs short8
.venv/bin/python src/inspection.py
.venv/bin/python src/check_aero.py
.venv/bin/python src/view.py
