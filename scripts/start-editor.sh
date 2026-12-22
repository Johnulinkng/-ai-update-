#!/usr/bin/env bash
set -euo pipefail
image=ollama/ollama@sha256:151985a4d3005beb98698707ed1b55f71b891cf339c8af3e8917e63e52694931
docker run -d --name editor -e OLLAMA_NO_CLOUD=1 -p 127.0.0.1:11434:11434 "$image"
curl --retry 10 --retry-all-errors --retry-delay 2 -fsS http://127.0.0.1:11434/api/version
curl -fsS --retry 2 --max-time 450 http://127.0.0.1:11434/api/pull -d '{"model":"qwen3:4b-instruct","stream":false}' | jq -e '.status=="success"'
curl -fsS http://127.0.0.1:11434/api/tags | jq '.models[] | [.name,.digest]'
curl -fsS http://127.0.0.1:11434/api/tags | jq -e '.models[] | select(.name=="qwen3:4b-instruct") | .digest=="0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0"'
