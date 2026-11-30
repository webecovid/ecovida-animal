import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("alerts", Path(__file__).resolve().parents[1] / "scripts/financial_alerts.py")
alerts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(alerts)
EVENT = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
ROW = EVENT + "\t2026-11-29 10:00:00+00"


class Delivery(unittest.TestCase):
    def test_failure_preserves_event(self):
        with patch.object(alerts, "query", return_value=[ROW]) as query, patch.object(alerts, "send", side_effect=OSError):
            with self.assertRaises(OSError):
                alerts.dispatch()
            self.assertEqual(query.call_count, 1)

    def test_ack_after_send(self):
        order = []
        def query(sql):
            order.append("ack" if "ack_financial_alert" in sql else "read")
            return [ROW]
        with patch.object(alerts, "query", side_effect=query), patch.object(alerts, "send", side_effect=lambda _: order.append("send")):
            alerts.dispatch()
        self.assertEqual(order, ["read", "send", "ack"])

    def test_rejected_recipient(self):
        env = dict(ALERT_FROM="prueba@example.test", ALERT_TO="aviso@example.test",
                   SMTP_HOST="localhost", SMTP_USER="prueba", SMTP_PASSWORD="ficticio")
        with patch.dict(alerts.os.environ, env), patch.object(alerts.smtplib, "SMTP_SSL") as smtp:
            relay = smtp.return_value.__enter__.return_value
            relay.send_message.return_value = {"aviso@example.test": (550, b"denied")}
            with self.assertRaises(RuntimeError):
                alerts.send("mensaje de ensayo")
