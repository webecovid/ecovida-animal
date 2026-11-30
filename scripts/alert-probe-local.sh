#!/usr/bin/env bash
# Ejecuta scripts/financial_alerts.py desde este Mac con la misma ruta que GitHub Actions
# (pooler de Supabase, TLS verify-full, SMTP_SSL 465). Los secretos se leen del llavero.
# Uso: scripts/alert-probe-local.sh REF REGION_POOLER CA.pem [--probe]
# Llavero (crear en Terminal; -w sin valor pide la clave sin mostrarla):
#   security add-generic-password -s ecovida-alert-pg-REF   -a ecovida_alert_login -w
#   security add-generic-password -s ecovida-alert-smtp     -a SMTP_USER -w
#   security add-generic-password -s ecovida-alert-addr     -a to   -w   (destinatario)
#   security add-generic-password -s ecovida-alert-addr     -a from -w   (remitente)
set -euo pipefail
REF=${1:?ref}; POOLER=${2:?host del pooler}; CA=${3:?certificado CA}; shift 3
ROOT=$(cd "$(dirname "$0")/.." && pwd)
kc() { security find-generic-password -s "$1" -a "$2" -w; }
acct() { security find-generic-password -s "$1" | sed -nE 's/.*"acct"<blob>="([^"]*)".*/\1/p'; }
export PATH="$(brew --prefix libpq)/bin:$PATH"
export PGHOST="$POOLER" PGPORT=5432 PGDATABASE=postgres PGUSER="ecovida_alert_login.$REF" PGSSLROOTCERT="$CA"
PGPASSWORD=$(kc "ecovida-alert-pg-$REF" ecovida_alert_login); export PGPASSWORD
export SMTP_HOST=${SMTP_HOST:-smtp.gmail.com}
# El Python de python.org no trae CA propias; se usa el almacén del sistema de macOS.
export SSL_CERT_FILE=${SSL_CERT_FILE:-/etc/ssl/cert.pem}
SMTP_USER=$(acct ecovida-alert-smtp); export SMTP_USER
SMTP_PASSWORD=$(kc ecovida-alert-smtp "$SMTP_USER"); export SMTP_PASSWORD
ALERT_TO=$(kc ecovida-alert-addr to); ALERT_FROM=$(kc ecovida-alert-addr from); export ALERT_TO ALERT_FROM
python3 "$ROOT/scripts/financial_alerts.py" "$@"
