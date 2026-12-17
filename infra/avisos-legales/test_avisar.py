import io
import smtplib
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest.mock import patch

import avisar


ARGS = ["--version", "2", "--vigencia", "2027-01-15", "--resumen", "Cambios en fotos."]
ENVIO = ARGS + ["--enviar", "2"]
RESERVA = {"estado": "reservado", "email": "a@example.org", "id": "abc"}


class Avisos(unittest.TestCase):
    def setUp(self):
        self.rpc = self.enterContext(patch("avisar.rpc"))
        self.conexion = self.enterContext(patch("avisar.smtplib.SMTP_SSL"))
        self.smtp = self.conexion.return_value
        self.enterContext(patch.dict("os.environ", {"SMTP_CONTRASENA": "prueba"}))
        self.salida = self.enterContext(redirect_stdout(io.StringIO()))
        self.enterContext(redirect_stderr(io.StringIO()))

    def test_simulacion_sin_red_y_conteo_sin_reservar(self):
        avisar.ejecutar(ARGS)
        self.rpc.assert_not_called()
        for campo in ("versión 2", "15/01/2027", "Cambios en fotos.", "/privacidad/",
                      "/terminos/", avisar.CONTACTO, "no implica aceptar"):
            self.assertIn(campo, self.salida.getvalue())
        avisar.ejecutar(ARGS + ["--contar"])
        self.assertNotIn("p_reservar", self.rpc.call_args.args[1])
        self.conexion.assert_not_called()

    def test_parametros_invalidos(self):
        for args in (ARGS + ["--enviar", "3"], ARGS + ["--e", "2"], ENVIO + ["--limite", "21"],
                     ENVIO + ["--limite", "0"], ARGS[:-1] + [" "]):
            with self.assertRaises(SystemExit):
                avisar.ejecutar(args)
        self.conexion.assert_not_called()
        self.rpc.assert_not_called()

    def test_lote_y_reanudacion(self):
        self.rpc.side_effect = [RESERVA, True, {"estado": "sin_disponibles"}]
        avisar.ejecutar(ENVIO + ["--limite", "1"])
        avisar.ejecutar(ENVIO)
        self.smtp.send_message.assert_called_once()
        self.assertEqual(self.smtp.send_message.call_args.args[2], ["a@example.org"])
        self.assertEqual(self.rpc.call_args_list[1].args[1]["p_estado"], "aceptado")
        self.assertNotIn("a@example.org", self.salida.getvalue())

    def test_falla_de_registro_no_reenvia(self):
        self.rpc.side_effect = [RESERVA, TimeoutError()]
        with self.assertRaises(TimeoutError):
            avisar.ejecutar(ENVIO)
        self.smtp.send_message.assert_called_once()

    def test_clasificacion_y_corte(self):
        for error, estado in [(smtplib.SMTPDataError(451, b""), "temporal"),
                              (smtplib.SMTPRecipientsRefused({"a@example.org": (550, b"")}),
                               "rechazado"), (TimeoutError(), "incierto")]:
            self.rpc.side_effect = [RESERVA, True]
            self.smtp.send_message.side_effect = error
            self.assertEqual(avisar.ejecutar(ENVIO), 1)
            self.assertEqual(self.rpc.call_args.args[1]["p_estado"], estado)
