# Backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Importaciones con la B mayúscula de tu carpeta Backend
from Backend.database import engine, Base
from Backend.models import CategoriaModel, ProductoModel 

# 1. ORDENAR A ORACLE QUE CREE LAS TABLAS SI NO EXISTEN
# Esto mapeará 'categoria' y 'productos' con tus columnas en FreeSQL
Base.metadata.create_all(bind=engine)

# 2. INICIALIZAR LA API
app = FastAPI(
    title="Catálogo de Productos API",
    description="Backend conectado a Oracle FreeSQL con almacenamiento BLOB para imágenes.",
    version="1.0.0"
)

# 3. CONFIGURAR CORS (Para que tu HTML/JS pueda comunicarse con Python)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Permite conexiones de desarrollo
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. RUTA DE PRUEBA INICIAL
@app.get("/")
def inicio():
    return JSONResponse(
        content={"mensaje": "¡Backend en marcha y conectado con éxito a Oracle!"},
        status_code=200
    )