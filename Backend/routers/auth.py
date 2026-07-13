
import os
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from pydantic import BaseModel

router = APIRouter(prefix="/api/auth", tags=["autenticacion"])

# --- Configuración ---
SECRET_KEY = os.getenv("SECRET_KEY", "cambia-esta-clave-en-produccion")
ALGORITMO = "HS256"
EXPIRA_MINUTOS = 120

ADMIN_USER = os.getenv("ADMIN_USER", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")

seguridad = HTTPBearer()


class Credenciales(BaseModel):
    usuario: str
    clave: str


def crear_token(usuario: str) -> str:
    expira = datetime.utcnow() + timedelta(minutes=EXPIRA_MINUTOS)
    payload = {"sub": usuario, "exp": expira, "rol": "admin"}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITMO)


@router.post("/login")
def login(datos: Credenciales):
    """Valida usuario/contraseña y devuelve un token si son correctos."""
    if datos.usuario != ADMIN_USER or datos.clave != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    token = crear_token(datos.usuario)
    return {"token": token}


def verificar_admin(credenciales: HTTPAuthorizationCredentials = Depends(seguridad)):
   
    try:
        payload = jwt.decode(credenciales.credentials, SECRET_KEY, algorithms=[ALGORITMO])
    except JWTError:
        raise HTTPException(status_code=401, detail="Sesión inválida o expirada")

    if payload.get("rol") != "admin":
        raise HTTPException(status_code=403, detail="No autorizado")

    return payload.get("sub")