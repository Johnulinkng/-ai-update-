#!/usr/bin/env bash
set -euo pipefail
test "$(git branch --show-current)" = main
test "$GITHUB_REPOSITORY" = "Johnulinkng/-ai-update-"
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.helper GIT_CONFIG_VALUE_0='!gh auth git-credential'
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -- content/records content/models content/reports content/benchmarks/snapshot.json
git diff --cached --check
targets=()
while IFS= read -r path; do
  if [[ "$path" =~ ^content/records/([0-9]{4}-[0-9]{2}-[0-9]{2})\.json$ ]]; then
    targets+=("${BASH_REMATCH[1]}")
  elif [[ "$path" =~ ^content/((models|reports)/[a-z0-9-]+)\.json$ ]]; then
    targets+=("${BASH_REMATCH[1]}")
  elif [[ "$path" == content/benchmarks/snapshot.json ]]; then
    continue
  else
    echo 'Unexpected staged filename'; exit 1
  fi
  if git cat-file -e "HEAD:$path" 2>/dev/null || [[ ! -f "$path" || -L "$path" ]]; then
    echo 'Refusing to replace existing edition or use non-file'; exit 1
  fi
done < <(git diff --cached --name-only)
test -z "$(git diff --name-only)"
if ! git diff --cached --quiet; then
  git diff --cached --stat
  git commit -m "Update public AI observatory for $(TZ=Asia/Shanghai date +%F)"
  git push origin HEAD:main
fi
sha=$(git rev-parse HEAD)
test "$sha" = "$(git ls-remote origin refs/heads/main | cut -f1)"
base=https://johnulinkng.github.io/-ai-update-
if [[ "$(curl -fsSL --max-time 20 "$base/source-commit.txt?rev=$sha" || true)" != "$sha" ]]; then
  npm run publish:pages
  # The automatic Pages trigger is suppressed for pushes from GITHUB_TOKEN.
  gh api -X POST "repos/$GITHUB_REPOSITORY/pages/builds" --silent
fi
if (( ${#targets[@]} == 0 )); then
  latest=$(ls content/records/*.json | sort | tail -1)
  targets+=("$(basename "$latest" .json)")
fi
npm run verify:pages -- "${targets[@]}" | tee -a "$GITHUB_STEP_SUMMARY"
