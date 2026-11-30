#!/usr/bin/env bash
# Ensayo de recuperacion integral en un stack Supabase local aislado (sin coste).
# Uso: scripts/restore-rehearsal.sh RESPALDO.tar.gpg [INFORME]
# Aplica las migraciones del commit registrado en el respaldo, carga primero las fotos,
# despues los datos (sin disparadores, para no generar avisos) y compara recuentos y hashes.
set -euo pipefail
umask 077
ARCHIVE=${1:?Indica el respaldo cifrado}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
START=$(date +%s)
WORK=$(mktemp -d); PROJ=$(mktemp -d)
cleanup() { supabase stop --workdir "$PROJ" --no-backup >/dev/null 2>&1 || true; rm -rf "$WORK" "$PROJ"; }
trap cleanup EXIT

shasum -a 256 -c "$ARCHIVE.sha256" >/dev/null
gpg --batch --quiet --decrypt --passphrase-fd 3 "$ARCHIVE" 3< <(security find-generic-password -s ecovida-backup -a backup -w) | tar -C "$WORK" -xf -
(cd "$WORK" && shasum -a 256 -c --quiet MANIFEST.sha256)
COMMIT=$(sed -n 's/^commit=//p' "$WORK/meta.txt")
REPORT=${2:-$(dirname "$ARCHIVE")/ensayo-$(date -u +%Y%m%dT%H%M%SZ).txt}

mkdir -p "$PROJ/supabase"
git -C "$ROOT" archive "$COMMIT" supabase/migrations | tar -C "$PROJ" -xf -
FIX=supabase/migrations/20261201000000_fix_catalog_encoding.sql
if [[ -f "$ROOT/$FIX" && ! -f "$PROJ/$FIX" ]]; then cp "$ROOT/$FIX" "$PROJ/$FIX"; fi
cat > "$PROJ/supabase/config.toml" <<'EOF'
project_id = "ecovida-restore"
[api]
port = 57321
[db]
port = 57322
shadow_port = 57320
major_version = 17
[studio]
enabled = false
[analytics]
enabled = false
[db.seed]
enabled = false
[auth.mfa.totp]
enroll_enabled = true
verify_enabled = true
EOF
supabase start --workdir "$PROJ" -x studio,imgproxy,realtime,edge-runtime,logflare,vector,mailpit,postgres-meta,supavisor >/dev/null
DB=supabase_db_ecovida-restore
psqlr() { docker exec -i "$DB" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }

# 1. Objetos de Storage en sus rutas
for d in "$WORK/storage/animal-photos"/*/; do
  if [[ -d $d ]]; then supabase storage cp --experimental --workdir "$PROJ" -r "${d%/}" ss:///animal-photos/ >/dev/null; fi
done
# 2. Datos: vaciar tablas incluidas en el respaldo y cargar sin disparadores
# Omite bloques COPY sin filas (tablas internas de Auth pueden variar entre versiones)
python3 - "$WORK/data.sql" > "$WORK/data.load.sql" <<'PY'
import sys
lines = open(sys.argv[1], encoding='utf-8').read().split('\n')
out, i = [], 0
while i < len(lines):
    if lines[i].startswith('COPY ') and i + 1 < len(lines) and lines[i + 1] == '\\.':
        i += 2
        continue
    out.append(lines[i]); i += 1
print('\n'.join(out))
PY
TABLES=$(sed -nE 's/^COPY ("[^"]+"\."[^"]+").*/\1/p' "$WORK/data.load.sql" | sort -u | paste -sd, -)
{ echo "set session_replication_role = replica;"; [[ -n $TABLES ]] && echo "truncate $TABLES cascade;"; cat "$WORK/data.load.sql"; } | psqlr --single-transaction

# 3. Verificacion
supabase db query --workdir "$PROJ" --read-only -f "$ROOT/scripts/backup-counts.sql" -o json 2>/dev/null \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(json.dumps(d.get("rows",d),indent=1,sort_keys=True))' > "$WORK/counts.restored.json"
CHECK=$(mktemp -d); trap 'cleanup; rm -rf "$CHECK"' EXIT
supabase storage cp --experimental --workdir "$PROJ" -r ss:///animal-photos/ "$CHECK" >/dev/null
SRC=$(cd "$WORK/storage" && find . -type f | LC_ALL=C sort | tr '\n' '\0' | xargs -0 shasum -a 256 2>/dev/null | shasum -a 256 | cut -c1-64)
DST=$(cd "$CHECK" && find . -type f | LC_ALL=C sort | tr '\n' '\0' | xargs -0 shasum -a 256 2>/dev/null | shasum -a 256 | cut -c1-64)
MISSING=$(psqlr -tAc "select count(*) from public.animals a, unnest(a.fotos) p where not exists (select 1 from storage.objects o where o.bucket_id='animal-photos' and o.name=p)")
RLS=$(psqlr -tAc "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind='r' and not c.relrowsecurity")
ANON=$(psqlr -tAc "set role anon; select count(*) from public.animals where estado='oculto'")
COUNTS_OK=$(cmp -s "$WORK/counts.json" "$WORK/counts.restored.json" && echo si || echo NO)
{
  echo "respaldo=$(basename "$ARCHIVE")"; cat "$WORK/meta.txt"
  echo "migraciones=$(ls "$PROJ/supabase/migrations" | paste -sd' ' -)"
  echo "recuentos_iguales=$COUNTS_OK"; echo "hash_objetos_origen=$SRC"; echo "hash_objetos_restaurados=$DST"
  echo "fotos_referenciadas_sin_objeto=$MISSING"; echo "tablas_sin_rls=$RLS"; echo "fichas_ocultas_visibles_anon=$ANON"
  echo "duracion_s=$(( $(date +%s) - START ))"
  echo "recuentos:"; cat "$WORK/counts.restored.json"
} | tee "$REPORT"
[[ $COUNTS_OK == si && $SRC == "$DST" && $MISSING == 0 && $RLS == 0 && $ANON == 0 ]] && echo "RESULTADO=OK" | tee -a "$REPORT" || { echo "RESULTADO=FALLO" | tee -a "$REPORT"; exit 1; }
