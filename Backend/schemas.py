from pydantic import BaseModel
from typing import Optional

# ==========================================
# 🏷️ ESQUEMAS PARA CATEGORÍAS
# ==========================================

# Lo que enviará JavaScript para crear una categoría
class CategoriaCreate(BaseModel):
    nombre_categoria: str

# Lo que la API responderá (ya incluye el ID de Oracle)
class CategoriaResponse(BaseModel):
    id_categoria: int
    nombre_categoria: Optional[str] = None

    class Config:
        from_attributes = True


# ==========================================
# 📦 ESQUEMAS PARA PRODUCTOS
# ==========================================

# Lo que enviará JavaScript al crear o editar un producto
# Nota: No incluimos 'imagen' aquí porque se subirá como archivo binario directo en la ruta
class ProductoCreate(BaseModel):
    nombre_producto: str
    precio: float
    categoria: str # Texto de la categoría, tal cual está en tu tabla productos

# Lo que la API responderá cuando consultemos productos
class ProductoResponse(BaseModel):
    id_producto: int
    nombre_producto: Optional[str] = None
    precio: Optional[float] = None
    categoria: Optional[str] = None
    # No devolvemos el BLOB completo en el JSON para no poner lenta la API;
    # en su lugar, crearemos una ruta especial para ver la imagen.

    class Config:
        from_attributes = True

# ==========================================
# 🔐 ESQUEMAS PARA EL LOGIN (ADMIN)
# ==========================================
class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str