#!/usr/bin/env bash
set -Eeuo pipefail
umask 022

branch=${1:?Specify develop or master}
release=${2:?Specify a release ID or rollback}
case "$branch" in
    develop) host=develop.spalatorie.osfiir.ro; default_port=18087 ;;
    master) host=spalatorie.osfiir.ro; default_port=18086 ;;
    *) echo "Unknown frontend branch: $branch" >&2; exit 2 ;;
esac

ops=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
export FRONTEND_ROOT="${SPALATORIE_FRONTEND_ROOT:-/srv/spalatorie-frontend}/$branch"
export FRONTEND_PORT=${FRONTEND_PORT:-$default_port}
if [[ ! -f "$FRONTEND_ROOT/ready" ]]; then
    if [[ "$release" == rollback ]]; then
        echo "$branch deployment is not enabled on this host." >&2
        exit 1
    fi
    echo "$branch build verified. Deployment is waiting for its HTTPS vhost."
    exit 0
fi
compose=(docker compose --project-name "spalatorie-frontend-$branch" -f "$ops/../../compose.yaml")
releases="$FRONTEND_ROOT/releases"
assets="$FRONTEND_ROOT/assets"
current="$FRONTEND_ROOT/current"
previous="$FRONTEND_ROOT/previous"
mkdir -p -- "$releases" "$assets"

exec 9>"$FRONTEND_ROOT/deploy.lock"
flock -w 120 9
"${compose[@]}" config --quiet
old=$(readlink -- "$current" || true)
scratch=$(mktemp -d "$FRONTEND_ROOT/.deploy.XXXXXX")
switched=false

point() {
    local target=$1 link=$2
    ln -s -- "$target" "$scratch/link"
    mv -Tf -- "$scratch/link" "$link"
}

cleanup() {
    local result=$?
    trap - EXIT INT TERM
    if [[ "$switched" == true ]]; then
        if [[ -n "$old" ]]; then
            rm -f -- "$scratch/link"
            point "$old" "$current"
            echo "Restored frontend release $old" >&2
        else
            rm -f -- "$current"
        fi
    fi
    rm -rf -- "$scratch"
    exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ "$release" == rollback ]]; then
    target=$(readlink -- "$previous")
else
    archive=${3:?Specify the tested frontend archive}
    revision=${4:?Specify the source revision}
    repo=${5:?Specify the source repository}
    if [[ ! "$revision" =~ ^[0-9a-f]{40}$ || ! "$release" =~ ^$branch-$revision-[0-9]+$ ]]; then
        echo "Invalid frontend release ID." >&2
        exit 2
    fi
    tip=$(git ls-remote --exit-code "$repo" "refs/heads/$branch")
    if [[ "${tip%%[[:space:]]*}" != "$revision" ]]; then
        echo "$branch has moved. Release the latest build." >&2
        exit 1
    fi
    target="releases/$release"
    if [[ ! -d "$releases/$release" ]]; then
        mkdir -- "$scratch/site"
        python3 - "$archive" "$scratch/site" <<'PY'
import sys
import tarfile

with tarfile.open(sys.argv[1], "r:gz") as archive:
    members = archive.getmembers()
    if any(not (entry.isdir() or entry.isfile()) for entry in members):
        raise SystemExit("Release archive may only contain files and directories")
    archive.extractall(sys.argv[2], members=members, filter="data")
PY
        test -s "$scratch/site/index.html"
        test -d "$scratch/site/assets"
        while IFS= read -r -d '' asset; do
            destination="$assets/${asset#"$scratch/site/assets/"}"
            if [[ -f "$destination" ]]; then
                cmp -- "$asset" "$destination"
            else
                mkdir -p -- "$(dirname -- "$destination")"
                install -m 644 -- "$asset" "$scratch/asset"
                mv -T -- "$scratch/asset" "$destination"
            fi
        done < <(find "$scratch/site/assets" -type f -print0)
        mv -T -- "$scratch/site" "$releases/$release"
    fi
fi

if [[ ! "$target" =~ ^releases/$branch-[0-9a-f]{40}-[0-9]+$ || ! -s "$FRONTEND_ROOT/$target/index.html" ]]; then
    echo "Frontend release is unavailable." >&2
    exit 1
fi

"${compose[@]}" up -d --no-recreate frontend
switched=true
point "$target" "$current"
for attempt in {1..15}; do
    if curl --fail --silent --max-time 2 "http://127.0.0.1:$FRONTEND_PORT/" >/dev/null; then
        break
    fi
    sleep 1
done
origin="https://$host"
resolve=(--noproxy "$host" --resolve "$host:443:127.0.0.1")
EXPECTED_INDEX="$FRONTEND_ROOT/$target/index.html" bash "$ops/smoke.sh" "$origin" "${resolve[@]}"
curl --fail --silent --show-error --max-time 10 "${resolve[@]}" "$origin/api/v1/camin/all" --output /dev/null
if [[ -n "$old" && "$old" != "$target" ]]; then
    point "$old" "$previous"
fi
switched=false
echo "$branch is serving $target"
