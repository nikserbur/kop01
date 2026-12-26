#!/bin/bash
set -e
cd "$(dirname "$0")"
PY=".venv/bin/python"
cp reference/preFront.json analysis/choice.json
"$PY" src/comparison.py
"$PY" src/rear_search.py
"$PY" src/local_size.py
"$PY" src/floor_test.py
"$PY" src/frame_audit.py
"$PY" src/rear_test.py
"$PY" src/solve.py
"$PY" src/safety.py
"$PY" src/distances.py
"$PY" src/suspension.py
"$PY" src/rack.py
"$PY" src/reactions.py
"$PY" -u src/cad.py --check
"$PY" src/check_pack.py
"$PY" src/short_chin.py
c++ -DCLASSIC -DDIFFUSE -DFASTBACK -DFILLETS -DUNDERCUT -DR8 -DR9 -DLONG_CENTER -O3 -std=c++20 src/mask.cpp -o .venv/mask
.venv/mask flow/mask.bin
"$PY" src/inspection.py
node src/export_skin.cjs
"$PY" src/view.py
"$PY" src/plates.py

