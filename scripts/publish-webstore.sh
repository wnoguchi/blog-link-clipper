#!/usr/bin/env bash
# Upload a zip to the Chrome Web Store and submit it for review (API v2).
# Usage: publish-webstore.sh <zip> <version>
# Environment: ACCESS_TOKEN, PUBLISHER_ID, EXTENSION_ID
set -euo pipefail

zip=$1
version=$2
api=https://chromewebstore.googleapis.com
item="publishers/${PUBLISHER_ID}/items/${EXTENSION_ID}"
poll_interval=${POLL_INTERVAL:-10}
poll_attempts=${POLL_ATTEMPTS:-30}

# Prints the response body, also for HTTP errors so the reason reaches the log.
request() {
  local body
  if ! body=$(curl -sS --fail-with-body -H "Authorization: Bearer ${ACCESS_TOKEN}" "$@"); then
    echo "Request failed: ${body}" >&2
    return 1
  fi
  printf '%s' "$body"
}

status=$(request "${api}/v2/${item}:fetchStatus")
if jq -e --arg v "$version" \
  '[.publishedItemRevisionStatus, .submittedItemRevisionStatus] | map(.distributionChannels // [] | .[].crxVersion) | index($v)' \
  <<<"$status" >/dev/null; then
  echo "Version ${version} is already published or submitted. Bump the version in public/manifest.json." >&2
  exit 1
fi

echo "Uploading version ${version}"
upload=$(request -X POST -T "$zip" "${api}/upload/v2/${item}:upload")
state=$(jq -r '.uploadState // empty' <<<"$upload")

for ((i = 0; i < poll_attempts; i++)); do
  [[ $state == IN_PROGRESS || $state == UPLOAD_IN_PROGRESS ]] || break
  sleep "$poll_interval"
  status=$(request "${api}/v2/${item}:fetchStatus")
  state=$(jq -r '.lastAsyncUploadState // empty' <<<"$status")
done

if [[ $state != SUCCEEDED ]]; then
  echo "Upload did not succeed (state: ${state:-unknown}): ${upload}" >&2
  exit 1
fi

echo "Submitting for review"
result=$(request -X POST -H 'Content-Type: application/json' -d '{}' "${api}/v2/${item}:publish")
state=$(jq -r '.state // "unknown"' <<<"$result")
jq -r '.warningInfo.warnings // [] | .[] | "::warning::\(.reason): \(.description)"' <<<"$result"
echo "Version ${version}: ${state}" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"

if [[ $state == REJECTED || $state == CANCELLED ]]; then
  exit 1
fi
