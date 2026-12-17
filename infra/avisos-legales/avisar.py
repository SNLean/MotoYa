"""Operación manual desde un equipo de confianza. Python 3.11+, sin paquetes."""

import argparse
from datetime import date
from email.message import EmailMessage
from email.utils import formatdate
import hashlib
import http.client
import json
import os
import re
import smtplib
import ssl
import sys
import time

REMITENTE = "no-reply@motosargentina.com"
CONTACTO = "privacidad@motosargentina.com"


def parametros(args):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--version", type=int, required=True)
    parser.add_argument("--vigencia", type=date.fromisoformat, required=True)
    parser.add_argument("--resumen", required=True)
    modo = parser.add_mutually_exclusive_group()
    modo.add_argument("--contar", action="store_true")
    modo.add_argument("--enviar", type=int, metavar="VERSION")
    parser.add_argument("--limite", type=int, default=10)
    op = parser.parse_args(args)
    op.resumen = op.resumen.strip()
    if not 1 <= op.version <= 2147483647 or op.enviar not in (None, op.version):
        parser.error("La versión debe ser positiva y coincidir con --enviar.")
    if not 1 <= op.limite <= 20:
        parser.error("Límite permitido: 1 a 20.")
    if not op.resumen.isprintable() or not 1 <= len(op.resumen) <= 800:
        parser.error("Usá un resumen de una línea de hasta 800 caracteres.")
    return op


def contenido(op):
    asunto = f"MotoYa: cambios en privacidad y términos (versión {op.version})"
    texto = f"""Actualizamos la política de privacidad y los términos de MotoYa.
Versión {op.version} · Vigencia desde el {op.vigencia:%d/%m/%Y}

Qué cambia:
{op.resumen}

Política de privacidad: https://motosargentina.com/privacidad/
Términos y condiciones: https://motosargentina.com/terminos/

Recibís este aviso porque tenés una cuenta en MotoYa. Recibirlo o abrirlo
no implica aceptar los cambios. La aceptación se solicita en la app.

Consultas: {CONTACTO}
"""
    return asunto, texto


def rpc(nombre, datos):
    destino = os.environ["SUPABASE_URL"].rstrip("/")
    if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", destino):
        raise ValueError("SUPABASE_URL")
    clave = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    headers = {"apikey": clave, "Content-Type": "application/json"}
    if not clave.startswith("sb_secret_"):
        headers["Authorization"] = f"Bearer {clave}"
    conexion = http.client.HTTPSConnection(destino[8:], timeout=20)
    try:
        conexion.request("POST", "/rest/v1/rpc/" + nombre, json.dumps(datos), headers)
        respuesta = conexion.getresponse()
        if respuesta.status != 200:
            raise RuntimeError(f"Supabase: {nombre} HTTP {respuesta.status}")
        return json.load(respuesta)
    finally:
        conexion.close()


def entregar(smtp, reserva, asunto, texto):
    correo = reserva["email"]
    # Una sola dirección de sobre, sin listas ni nombres para interpretar.
    if not re.fullmatch(r"[a-zA-Z0-9._%+~-]+@[a-zA-Z0-9.-]+", correo):
        return "rechazado"
    mensaje = EmailMessage()
    mensaje["Subject"] = asunto
    mensaje["From"] = f"MotoYa <{REMITENTE}>"
    mensaje["Reply-To"] = CONTACTO
    mensaje["To"] = correo
    mensaje["Date"] = formatdate()
    mensaje["Message-ID"] = f'<{reserva["id"]}@motosargentina.com>'
    mensaje.set_content(texto, cte="quoted-printable")
    try:
        smtp.send_message(mensaje, REMITENTE, [correo])
        return "aceptado"
    except smtplib.SMTPRecipientsRefused as error:
        codigo = error.recipients[correo][0]
    except smtplib.SMTPResponseException as error:
        codigo = error.smtp_code
    except OSError:
        # Una desconexión después de DATA puede ocultar un 250.
        return "incierto"
    if 400 <= codigo < 500:
        return "temporal"
    return "rechazado" if 500 <= codigo < 600 else "incierto"


def ejecutar(args):
    op = parametros(args)
    asunto, texto = contenido(op)
    huella = hashlib.sha256(f"{asunto}\n{texto}".encode()).hexdigest()
    datos = {"p_version": op.version, "p_huella": huella}
    if not op.enviar:
        print("SIMULACIÓN", huella, asunto, texto, sep="\n")
        if op.contar:
            print(rpc("proximo_aviso_legal", datos))
        return 0

    smtp = smtplib.SMTP_SSL("smtp.hostinger.com", 465, timeout=30,
                            context=ssl.create_default_context())
    try:
        smtp.login(REMITENTE, os.environ["SMTP_CONTRASENA"])
        for i in range(op.limite):
            if i:
                time.sleep(3)
            reserva = rpc("proximo_aviso_legal", {**datos, "p_reservar": True})
            if reserva["estado"] in ("sin_disponibles", "limite"):
                print(reserva["estado"])
                break
            if reserva["estado"] != "reservado":
                raise RuntimeError("Reserva inválida")
            identificador = reserva["id"]
            print(op.version, identificador, "reservado", flush=True)
            estado = entregar(smtp, reserva, asunto, texto)
            print(op.version, identificador, estado, flush=True)
            if rpc("finalizar_aviso_legal", {"p_id": identificador, "p_estado": estado}) is not True:
                raise RuntimeError("No se confirmó el registro")
            if estado != "aceptado":
                return 1
        return 0
    finally:
        smtp.close()


if __name__ == "__main__":
    try:
        sys.exit(ejecutar(sys.argv[1:]))
    except Exception as error:
        # No volcar respuestas SMTP, destinatarios ni credenciales.
        print("Operación interrumpida:", str(error) if type(error) is RuntimeError
              else type(error).__name__, file=sys.stderr)
        sys.exit(1)
