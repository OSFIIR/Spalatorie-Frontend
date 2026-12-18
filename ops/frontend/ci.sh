#!/usr/bin/env bash
set -Eeuo pipefail

ops=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
source_dir=$(cd -- "${1:?Specify the application checkout}" && pwd)
image=${2:?Specify the release image tag}
build_env=${FRONTEND_BUILD_ENV:?Set the path to the frontend environment file}
container=
built=false

if ! awk '
    /^[[:space:]]*($|#)/ { next }
    /^VITE_(CAMIN_NAME|DORM_SELECT_URL|SUPERADMIN_URL|GA_ID|CLARITY_ID|CAPTCHA_PROVIDER|CAPTCHA_SITE_KEY)=/ { next }
    { exit 1 }
' "$build_env"; then
    echo "The frontend environment file must contain only the public keys listed in ops/frontend/build.env.example." >&2
    exit 1
fi

cleanup() {
    if [[ -n "$container" ]]; then
        docker rm -f "$container" >/dev/null || true
    fi
    if [[ "$built" == true ]]; then
        docker image rm "$image" >/dev/null || true
    fi
}
trap cleanup EXIT

docker buildx build --target lint --output type=cacheonly "$source_dir"
docker build --secret "id=frontend_env,src=$build_env" \
    --build-arg "RELEASE_ID=$image" --tag "$image" "$source_dir"
built=true
container=$(docker create --network none "$image")
docker start "$container" >/dev/null
origin=http://127.0.0.1:8080
for attempt in {1..15}; do
    if docker exec "$container" wget -q -T 2 -O /dev/null "$origin/"; then
        break
    fi
    sleep 1
done
SMOKE_CONTAINER="$container" bash "$ops/smoke.sh" "$origin"
# Stream the tested static tree. Only this artifact is sent to the deploy agent.
docker exec "$container" tar -C /site/current -cf - . | gzip > frontend.tar.gz
docker save "$image" | gzip > frontend-image.tar.gz
