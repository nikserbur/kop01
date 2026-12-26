#!/bin/bash
set -eu
d=$1
t=${2:-4}
c++ -O3 -ffast-math -std=c++20 -DCLASSIC -DDIFFUSE -DFASTBACK -DFILLETS -DUNDERCUT -DR8 -DSHORT_RETURN src/refine_air.cpp -o "$d/short8/local"
for h in 16 12 8; do
  "$d/short8/local" "$h" "$t" "$((28800/h))" 0 "$d/short8/field32.bin" 32 0 "$d/short8/patch0-$h.bin"
done
"$d/short8/local" 12 "$t" 2400 0 "$d/short8/field32.bin" 32 96 "$d/short8/check0.bin"
