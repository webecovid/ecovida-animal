"""Entrega avisos de confianza con acuse posterior a la aceptación del relay."""
import os
import smtplib
import ssl
import subprocess
import sys
from email.message import EmailMessage
from email.headerregistry import Address
from uuid import UUID


def query(statement):
    env = {key: os.environ[key] for key in
           ('PATH', 'PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'PGSSLROOTCERT')}
    env.update(PGPORT=os.environ.get('PGPORT', '5432'), PGSSLMODE='verify-full',
               PGCONNECT_TIMEOUT='10', PGOPTIONS='-c statement_timeout=10000')
    result = subprocess.run(['psql', '-XAtw', '-F', '\t', '-v', 'ON_ERROR_STOP=1', '-c', statement],
                            env=env, capture_output=True, text=True, timeout=20, check=True)
    return result.stdout.splitlines()


def send(body):
    message = EmailMessage()
    message['From'] = Address(addr_spec=os.environ['ALERT_FROM'])
    message['To'] = Address(addr_spec=os.environ['ALERT_TO'])
    message['Subject'] = 'Ecovida Animal · Aviso de seguridad'
    message.set_content(body)
    with smtplib.SMTP_SSL(os.environ['SMTP_HOST'], 465, timeout=15,
                          context=ssl.create_default_context()) as relay:
        relay.login(os.environ['SMTP_USER'], os.environ['SMTP_PASSWORD'])
        if relay.send_message(message):
            raise RuntimeError('Entrega rechazada')


def dispatch():
    for row in query('select event_id, created_at from private.pending_financial_alerts()'):
        raw_id, date = row.split('\t')
        event = UUID(raw_id)
        send(f'Se modificaron los medios de donación. Fecha: {date}. Registro: {event}. '
             'Comprueba el historial y avisa al operador si desconoces el cambio.')
        query(f"select private.ack_financial_alert('{event}'::uuid)")


if __name__ == '__main__':
    try:
        if sys.argv[1:] == ['--probe']:
            send('Prueba del canal independiente. Confirma la recepción al operador.')
        elif len(sys.argv) == 1:
            dispatch()
        else:
            sys.exit(2)
    except Exception:
        sys.exit('El canal de alertas requiere revisión. Comprueba la cola y la configuración.')
