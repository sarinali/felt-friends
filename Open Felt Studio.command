#!/bin/zsh
cd "${0:A:h}"
export PATH="$HOME/.nvm/versions/node/v22.22.3/bin:/opt/homebrew/bin:$PATH"
if curl -fsS http://127.0.0.1:5188/ 2>/dev/null | grep -q '<title>Felt friends'; then
 open http://127.0.0.1:5188/
else
 (sleep 1; open http://127.0.0.1:5188/) &
 node serve.mjs
fi
