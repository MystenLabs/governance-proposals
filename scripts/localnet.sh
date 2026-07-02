#!/usr/bin/env bash
#
# Start an isolated, multi-validator Sui localnet for testing the governance app.
#
# Why a custom script? `proposal::vote_as_validator` requires the transaction sender
# to be an *active validator*. A throwaway `sui start --force-regenesis` localnet keeps
# its validator keys in an ephemeral tempdir you can't sign with. So instead we generate
# a *persistent* genesis under .localnet/ and import every validator's account key into
# that isolated keystore — letting you cast validator votes from the CLI.
#
# Everything lives in .localnet/ (gitignored). Your real ~/.sui config is never touched.
#
# Usage:
#   ./scripts/localnet.sh                 # genesis (first run) + start the network
#   VALIDATORS=7 ./scripts/localnet.sh    # more validators (default 4)
#   EPOCH_MS=10000 ./scripts/localnet.sh  # shorter epochs (default 60s)
#   rm -rf .localnet && ./scripts/localnet.sh   # start over from a fresh genesis
#
# Leave this running, then in another terminal: ./scripts/publish.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR="$ROOT/.localnet"
CFG="$DIR/client.yaml"
KEYSTORE="$DIR/sui.keystore"
VALIDATORS="${VALIDATORS:-4}"
EPOCH_MS="${EPOCH_MS:-60000}"

command -v sui >/dev/null || { echo "error: 'sui' CLI not found in PATH"; exit 1; }
command -v jq  >/dev/null || { echo "error: 'jq' not found in PATH"; exit 1; }

if [ ! -f "$DIR/genesis.blob" ]; then
  echo "==> Generating genesis: $VALIDATORS validators, ${EPOCH_MS}ms epochs (.localnet/)"
  rm -rf "$DIR"
  sui genesis --working-dir "$DIR" -f \
    --committee-size "$VALIDATORS" \
    --epoch-duration-ms "$EPOCH_MS" \
    --with-faucet >/dev/null

  # The generated client.yaml points at a *relative* keystore; rewrite it to an
  # absolute path so `sui client --client.config .localnet/client.yaml ...` works
  # from any working directory.
  esc=$(printf '%s' "$KEYSTORE" | sed 's/[&/\]/\\&/g')
  sed -i.bak "s|File: \".localnet/sui.keystore\"|File: \"$esc\"|" "$CFG"
  rm -f "$CFG.bak"

  # Import each validator's account key into the isolated keystore so we can sign
  # vote_as_validator as a validator. (`sui keytool --keystore-path` is ignored by
  # this CLI, so append the raw flag||privkey values straight into the JSON array.)
  echo "==> Importing $VALIDATORS validator account keys into the isolated keystore"
  keys=$(for f in "$DIR"/127.0.0.1-*.yaml; do
    awk '/account-key-pair:/{getline; print $2; exit}' "$f"
  done | jq -R . | jq -s .)
  tmp=$(mktemp)
  jq --argjson add "$keys" '(. + $add) | unique' "$KEYSTORE" >"$tmp"
  mv "$tmp" "$KEYSTORE"
fi

echo "==> Starting localnet — RPC http://127.0.0.1:9000  faucet http://127.0.0.1:9123"
echo "    Ctrl-C to stop. Next: run ./scripts/publish.sh in another terminal."
exec sui start --network.config "$DIR" --with-faucet
