# Backend/database.py
import os
import oracledb  # <-- 1. ASEGÚRATE DE TENER ESTA IMPORTACIÓN AQUÍ ARRIBA
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

# 2. Cargar las variables de entorno desde el archivo .env
load_dotenv()

DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT", "2484")
DB_SERVICE = os.getenv("DB_SERVICE")

# 3. Construir el DSN clásico (La dirección de red exacta que Oracle entiende sin intermediarios)
dsn_string = (
    f"(DESCRIPTION="
    f"(ADDRESS=(PROTOCOL=tcps)(HOST={DB_HOST})(PORT={DB_PORT}))"
    f"(CONNECT_DATA=(SERVICE_NAME={DB_SERVICE})))"
)

# Acoplamos el DSN a la URL de SQLAlchemy
DATABASE_URL = f"oracle+oracledb://{DB_USER}:{DB_PASSWORD}@/?dsn={dsn_string}"

# 4. Crear el motor configurando la seguridad para Windows dentro de connect_args
engine = create_engine(
    DATABASE_URL, 
    echo=True,
    connect_args={
        "disable_oob": True,           # Evita el bloqueo de Windows de la red
        "ssl_server_cert_dn": None     # Salta la verificación de certificado local
    }
)

# 5. Configurar la fábrica de sesiones para interactuar con las tablas
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 6. Base de la cual heredarán nuestros modelos (Tablas)
Base = declarative_base()

# 7. Función auxiliar (Dependencia) para abrir y cerrar la conexión automáticamente
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()