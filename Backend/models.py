from sqlalchemy import Column, Integer, String, Float, LargeBinary
from Backend.database import Base

class CategoriaModel(Base):
    # Nombre exacto de  tabla en Oracle
    __tablename__ = "CATEGORIA" 

    id_categoria = Column(Integer, primary_key=True)
    nombre_categoria = Column(String(300), nullable=True)


class ProductoModel(Base):
    # Nombre exacto de tabla en Oracle
    __tablename__ = "PRODUCTOS" 

    id_producto = Column(Integer, primary_key=True)
    nombre_producto = Column(String(500), nullable=True)
    precio = Column(Float, nullable=True)
    categoria = Column(String(300), nullable=True) 
    imagen = Column(LargeBinary, nullable=True)