# Backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles # <-- Importante para el JS y CSS estático

# Importaciones de base de datos
from Backend.database import engine, Base
from Backend.models import CategoriaModel, ProductoModel 

# Importar los routers (Ajusta la ruta si 'routers' está dentro de 'Backend')
from Backend.routers import categorias, productos,auth



# NOTA: Como pediste estrictamente NO hacer cambios en la estructura de la BD, 
# es una buena práctica comentar la siguiente línea si las tablas ya existen en Oracle. 
# Base.metadata.create_all(bind=engine)

# INICIALIZAR LA API
app = FastAPI(
    title="Catálogo de Productos API",
    description="Backend conectado a Oracle FreeSQL con almacenamiento BLOB para imágenes.",
    version="1.0.0"
)

# CONFIGURAR CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# CONECTAR LOS ROUTERS A LA APP (Esto expone /api/categorias y /api/productos)
app.include_router(categorias.router)
app.include_router(productos.router)
app.include_router(auth.router)
# MONTAR ARCHIVOS ESTÁTICOS (Permite que el navegador descargue catalogo.js)
# Asegúrate de que la ruta del directorio coincida con la ubicación real de tu carpeta static
app.mount("/static", StaticFiles(directory="Frontend/static"), name="static")

# RUTA DE PRUEBA INICIAL
@app.get("/")
def inicio():
    return FileResponse("Frontend/index.html")