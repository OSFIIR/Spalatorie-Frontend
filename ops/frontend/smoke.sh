#!/usr/bin/env bash
set -euo pipefail

origin=${1:?Specify the frontend origin}
shift
scratch=$(mktemp -d)
trap 'rm -f -- "$scratch/index" "$scratch/login"; rmdir -- "$scratch"' EXIT
request=(curl --silent --show-error --max-time 10 "$@")

"${request[@]}" --fail "$origin/" --output "$scratch/index"
"${request[@]}" --fail "$origin/login" --output "$scratch/login"
cmp "$scratch/index" "$scratch/login"
if [[ -n ${EXPECTED_INDEX:-} ]]; then
    cmp "$EXPECTED_INDEX" "$scratch/index"
fi

asset=$(sed -nE 's@.*src="(/assets/[^"[:space:]]+\.js)".*@\1@p' "$scratch/index" | sed -n '1p')
[[ -n "$asset" ]]
type=$("${request[@]}" --fail "$origin$asset" --output /dev/null --write-out '%{content_type}')
[[ "$type" == *javascript* ]]
missing=$("${request[@]}" "$origin/assets/ci-missing-frontend.js" --output /dev/null --write-out '%{http_code}')
[[ "$missing" == 404 ]]
