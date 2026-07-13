from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from fastapi.responses import Response
from Backend.database import get_db
from Backend.models import ProductoModel

router = APIRouter(prefix="/api/productos", tags=["productos"])

@router.post("/", status_code=201)
async def crear_producto(
    nombre_producto: str = Form(...),
    precio: float = Form(...),
    categoria: str = Form(...),
    imagen: UploadFile = File(None),
    db: Session = Depends(get_db)
):
    contenido_imagen = await imagen.read() if imagen else None

    nuevo = ProductoModel(
        nombre_producto=nombre_producto,
        precio=precio,
        categoria=categoria,
        imagen=contenido_imagen
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return {"id_producto": nuevo.id_producto, "mensaje": "Producto creado"}


@router.get("/")
def listar_productos(db: Session = Depends(get_db)):
    productos = db.query(ProductoModel).all()
    return [
        {
            "id_producto": p.id_producto,
            "nombre_producto": p.nombre_producto,
            "precio": p.precio,
            "categoria": p.categoria,
            "tiene_imagen": p.imagen is not None
        }
        for p in productos
    ]


@router.get("/{id_producto}/imagen")
def obtener_imagen(id_producto: int, db: Session = Depends(get_db)):
    producto = db.query(ProductoModel).filter(ProductoModel.id_producto == id_producto).first()
    if not producto or not producto.imagen:  # type: ignore
        raise HTTPException(status_code=404, detail="Imagen no encontrada")
    return Response(content=producto.imagen, media_type="image/jpeg")