#!/bin/bash
set -e
cd "$(dirname "$0")"
PY=".venv/bin/python"
cp reference/preFront.json analysis/choice.json
"$PY" src/comparison.py
"$PY" src/rear_search.py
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
node src/export_skin.cjs
"$PY" src/view.py
"$PY" src/plates.py

