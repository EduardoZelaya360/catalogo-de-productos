from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from Backend.database import get_db
from Backend.models import CategoriaModel, ProductoModel
from Backend.routers.auth import verificar_admin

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


@router.put("/{id_categoria}")
def actualizar_categoria(
    id_categoria: int,
    nombre_categoria: str,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin)
):
    categoria = db.query(CategoriaModel).filter(
        CategoriaModel.id_categoria == id_categoria
    ).first()
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    duplicada = db.query(CategoriaModel).filter(
        CategoriaModel.nombre_categoria == nombre_categoria,
        CategoriaModel.id_categoria != id_categoria
    ).first()
    if duplicada:
        raise HTTPException(status_code=400, detail="Ya existe otra categoría con ese nombre")

    nombre_anterior = categoria.nombre_categoria
    categoria.nombre_categoria = nombre_categoria

    # Sincronizar el nombre en todos los productos que usaban el nombre anterior
    db.query(ProductoModel).filter(
        ProductoModel.categoria == nombre_anterior
    ).update({"categoria": nombre_categoria})

    db.commit()
    db.refresh(categoria)
    return {"id_categoria": categoria.id_categoria, "nombre_categoria": categoria.nombre_categoria}


@router.delete("/{id_categoria}")
def eliminar_categoria(
    id_categoria: int,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin)
):
    categoria = db.query(CategoriaModel).filter(
        CategoriaModel.id_categoria == id_categoria
    ).first()
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    db.delete(categoria)
    db.commit()
    return {"mensaje": "Categoría eliminada"}