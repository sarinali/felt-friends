#!/bin/zsh
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
asset="${1:-$(osascript -e 'POSIX path of (choose file with prompt "Choose a 3D mesh to felt")')}"
[[ -f "$asset" ]] || exit 1
if [[ ! -x .venv/bin/python ]]; then
 uv venv --python 3.13 .venv && uv pip install --python .venv/bin/python bpy==5.3.1 numpy || exit 1
fi
.venv/bin/python feltify.py "$asset" && open "${asset:r} - felt"
