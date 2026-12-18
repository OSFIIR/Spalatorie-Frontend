#!/usr/bin/env bash
set -euo pipefail

origin=${1:?Specify the frontend origin}
shift
scratch=$(mktemp -d)
trap 'rm -f -- "$scratch/index" "$scratch/login"; rmdir -- "$scratch"' EXIT
request=(curl --silent --show-error --max-time 10 "$@")

fetch_page() {
    if [[ -n ${SMOKE_CONTAINER:-} ]]; then
        docker exec "$SMOKE_CONTAINER" wget -q -T 10 -O - "$1"
    else
        "${request[@]}" --fail "$1"
    fi
}

response_details() {
    if [[ -n ${SMOKE_CONTAINER:-} ]]; then
        local headers
        headers=$(docker exec "$SMOKE_CONTAINER" wget -S -T 10 -O /dev/null "$1" 2>&1) || true
        awk '/^ *HTTP\// { status = $2; type = "" }
             tolower($1) == "content-type:" { type = $2 }
             END { print status, type }' <<< "$headers"
    else
        "${request[@]}" "$1" --output /dev/null --write-out '%{http_code} %{content_type}\n'
    fi
}

fetch_page "$origin/" > "$scratch/index"
fetch_page "$origin/login" > "$scratch/login"
cmp "$scratch/index" "$scratch/login"
if [[ -n ${EXPECTED_INDEX:-} ]]; then
    cmp "$EXPECTED_INDEX" "$scratch/index"
fi

asset=$(sed -nE 's@.*src="(/assets/[^"[:space:]]+\.js)".*@\1@p' "$scratch/index" | sed -n '1p')
[[ -n "$asset" ]]
read -r status type <<< "$(response_details "$origin$asset")"
[[ "$status" == 200 && "$type" == *javascript* ]]
read -r missing _ <<< "$(response_details "$origin/assets/ci-missing-frontend.js")"
[[ "$missing" == 404 ]]
