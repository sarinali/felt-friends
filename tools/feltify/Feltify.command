#!/bin/zsh
cd "${0:A:h:h:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
asset="${1:-$(osascript -e 'POSIX path of (choose file with prompt "Choose a 3D mesh to felt")')}"
[[ -f "$asset" ]] || exit 1
./feltify "$asset" && open "${asset:r} - felt"
