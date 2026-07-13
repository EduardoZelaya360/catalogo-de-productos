from sqlalchemy import Column, Integer, String, Numeric, LargeBinary
from Backend.database import Base

class CategoriaModel(Base):
    __tablename__ = "CATEGORIA"

    id_categoria = Column(Integer, primary_key=True)
    nombre_categoria = Column(String(300), nullable=False)


class ProductoModel(Base):
    __tablename__ = "PRODUCTO"

    id_producto = Column(Integer, primary_key=True)
    nombre_producto = Column(String(500), nullable=False)
    precio = Column(Numeric(10, 2), nullable=False)
    categoria = Column(String(300), nullable=True)   # guarda el nombre directo
    imagen = Column(LargeBinary, nullable=True)