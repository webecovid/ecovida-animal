#!/usr/bin/env bash
# Respaldo cifrado de PostgreSQL y Storage con manifiesto SHA-256.
# Uso: scripts/backup-supabase.sh <REF_REMOTA|local> [DESTINO]
#   REF_REMOTA debe coincidir con supabase/.temp/project-ref (produccion requiere autorizacion).
#   local usa el stack de WORKDIR (por defecto, este repositorio).
# La frase de cifrado vive en el llavero de macOS (servicio ecovida-backup); se crea si falta
# y nunca se imprime. Guardala tambien en el gestor institucional.
set -euo pipefail
umask 077
TARGET=${1:?Indica la referencia remota o local}
DEST=${2:-$HOME/EcovidaRespaldos}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
WD=(--workdir "${WORKDIR:-$ROOT}")
if [[ $TARGET == local ]]; then
  T=()
else
  [[ $(cat "$ROOT/supabase/.temp/project-ref") == "$TARGET" ]] || { echo "La referencia no coincide con el proyecto enlazado" >&2; exit 1; }
  T=(--remote="$TARGET")
fi
security find-generic-password -s ecovida-backup -a backup >/dev/null 2>&1 ||
  security add-generic-password -s ecovida-backup -a backup -w "$(openssl rand -base64 36)"

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/storage" "$DEST"

{
  echo "fecha_utc=$STAMP"
  echo "destino=$TARGET"
  echo "commit=$(git -C "$ROOT" rev-parse HEAD)"
  echo "cli=$(supabase --version)"
} > "$WORK/meta.txt"
if [[ $TARGET != local ]]; then
  supabase migration list "${WD[@]}" "${T[@]}" --output-format json > "$WORK/migrations.json" 2>/dev/null
fi

supabase db dump "${WD[@]}" "${T[@]}" -s public,private -f "$WORK/schema.sql"
supabase db dump "${WD[@]}" "${T[@]}" --data-only --use-copy -s public,private,auth \
  -x auth.sessions,auth.refresh_tokens,auth.flow_state,auth.one_time_tokens,auth.mfa_challenges,auth.audit_log_entries,auth.schema_migrations \
  -f "$WORK/data.sql"
supabase storage cp --experimental "${WD[@]}" "${T[@]}" -r ss:///animal-photos/ "$WORK/storage" >/dev/null
supabase db query "${WD[@]}" "${T[@]}" --read-only -f "$ROOT/scripts/backup-counts.sql" -o json 2>/dev/null \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(json.dumps(d.get("rows",d),indent=1,sort_keys=True))' > "$WORK/counts.json"

(cd "$WORK" && find . -type f ! -name MANIFEST.sha256 | LC_ALL=C sort | tr '\n' '\0' | xargs -0 shasum -a 256 > MANIFEST.sha256)

OUT="$DEST/ecovida-$TARGET-$STAMP.tar.gpg"
tar -C "$WORK" -cf - . | gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
  --passphrase-fd 3 -o "$OUT" 3< <(security find-generic-password -s ecovida-backup -a backup -w)
shasum -a 256 "$OUT" > "$OUT.sha256"
cp "$WORK/MANIFEST.sha256" "$OUT.manifest"
echo "Respaldo: $OUT ($(wc -l < "$WORK/MANIFEST.sha256" | tr -d ' ') archivos, $(find "$WORK/storage" -type f | wc -l | tr -d ' ') objetos)"
