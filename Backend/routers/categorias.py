from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from Backend.database import get_db
from Backend.models import CategoriaModel

router = APIRouter(prefix="/api/categorias", tags=["categorias"])

@router.get("/")
def listar_categorias(db: Session = Depends(get_db)):
    categorias = db.query(CategoriaModel).all()
    return [{"id_categoria": c.id_categoria, "nombre_categoria": c.nombre_categoria} for c in categorias]


@router.post("/", status_code=201)
def crear_categoria(nombre_categoria: str, db: Session = Depends(get_db)):
    existente = db.query(CategoriaModel).filter(
        CategoriaModel.nombre_categoria == nombre_categoria
    ).first()
    if existente:
        raise HTTPException(status_code=400, detail="Esa categoría ya existe")

    nueva = CategoriaModel(nombre_categoria=nombre_categoria)
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return {"id_categoria": nueva.id_categoria, "nombre_categoria": nueva.nombre_categoria}