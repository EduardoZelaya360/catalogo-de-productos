const API_PRODUCTOS = '/api/productos';
const API_CATEGORIAS = '/api/categorias';
const API_AUTH = '/api/auth';
const CLAVE_TOKEN = 'tokenAdmin';

let productosCache = [];
let categoriaActiva = '';

function obtenerToken() {
    return localStorage.getItem(CLAVE_TOKEN);
}

function estaLogueado() {
    return !!obtenerToken();
}

document.addEventListener('DOMContentLoaded', () => {
    actualizarUIAdmin(estaLogueado());

    cargarCategorias();
    cargarProductos();

    document.getElementById('formProducto').addEventListener('submit', enviarProducto);
    document.getElementById('inputImagen').addEventListener('change', previsualizarImagen);
    document.getElementById('buscador').addEventListener('input', aplicarFiltros);
    document.getElementById('formLogin').addEventListener('submit', iniciarSesion);
    document.getElementById('formCategoria').addEventListener('submit', crearCategoria);
});

// ---------- SESIÓN (solo vista, por ahora: sin proteger crear/editar/eliminar) ----------

async function iniciarSesion(e) {
    e.preventDefault();
    const form = e.target;
    const datos = new FormData(form);

    try {
        const res = await fetch(`${API_AUTH}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                usuario: datos.get('usuario'),
                clave: datos.get('clave')
            })
        });

        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'Usuario o contraseña incorrectos');
        }

        const { token } = await res.json();
        localStorage.setItem(CLAVE_TOKEN, token);

        form.reset();
        bootstrap.Modal.getInstance(document.getElementById('modalLogin')).hide();
        actualizarUIAdmin(true);
        Swal.fire('Bienvenido', 'Sesión de administrador iniciada', 'success');

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
    }
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_TOKEN);
    actualizarUIAdmin(false);
    Swal.fire('Sesión cerrada', '', 'info');
}

function actualizarUIAdmin(logueado) {
    const controles = document.getElementById('controlesAdmin');
    controles.classList.toggle('d-none', !logueado);
    controles.classList.toggle('d-flex', logueado);
    document.getElementById('btnAdministracion').classList.toggle('d-none', logueado);
}

// ---------- CATEGORÍAS ----------

async function cargarCategorias() {
    try {
        const res = await fetch(`${API_CATEGORIAS}/`);
        if (!res.ok) throw new Error('No se pudieron cargar las categorías');
        const categorias = await res.json();

        // Select del formulario de producto
        const select = document.getElementById('selectCategoria');
        select.innerHTML = '<option value="" disabled selected>Selecciona una categoría</option>' +
            categorias.map(c => `<option value="${c.nombre_categoria}">${c.nombre_categoria}</option>`).join('');

        // Botones de filtro
        const filtros = document.getElementById('filtrosCategoria');
        filtros.innerHTML = `<button class="btn btn-primario btn-sm" data-categoria="">Todas</button>` +
            categorias.map(c => `
                    <button class="btn btn-outline-secondary btn-sm" data-categoria="${c.nombre_categoria}">
                        ${c.nombre_categoria}
                    </button>
                `).join('');

        filtros.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
                categoriaActiva = btn.dataset.categoria;
                filtros.querySelectorAll('button').forEach(b => {
                    b.classList.remove('btn-primario');
                    b.classList.add('btn-outline-secondary');
                });
                btn.classList.remove('btn-outline-secondary');
                btn.classList.add('btn-primario');
                aplicarFiltros();
            });
        });

    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'No se pudieron cargar las categorías', 'error');
    }
}

async function crearCategoria(e) {
    e.preventDefault();
    const form = e.target;
    const nombre = new FormData(form).get('nombre_categoria');

    try {
        const res = await fetch(`${API_CATEGORIAS}/?nombre_categoria=${encodeURIComponent(nombre)}`, {
            method: 'POST'
        });

        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'No se pudo crear la categoría');
        }

        form.reset();
        bootstrap.Modal.getInstance(document.getElementById('modalCategoria')).hide();
        cargarCategorias();
        Swal.fire('Listo', 'Categoría creada', 'success');

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
    }
}

// ---------- PRODUCTOS ----------

async function cargarProductos() {
    try {
        const res = await fetch(`${API_PRODUCTOS}/`);
        if (!res.ok) throw new Error('No se pudieron cargar los productos');
        productosCache = await res.json();
        aplicarFiltros();
    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'No se pudieron cargar los productos', 'error');
    }
}

function aplicarFiltros() {
    const texto = document.getElementById('buscador').value.trim().toLowerCase();

    let filtrados = productosCache;

    if (categoriaActiva) {
        filtrados = filtrados.filter(p => p.categoria === categoriaActiva);
    }

    if (texto) {
        filtrados = filtrados.filter(p => p.nombre_producto.toLowerCase().includes(texto));
    }

    renderizarProductos(filtrados);
}

function renderizarProductos(productos) {
    const contenedor = document.getElementById('contenedorProductos');
    const estadoVacio = document.getElementById('estadoVacio');

    if (productos.length === 0) {
        contenedor.innerHTML = '';
        estadoVacio.classList.remove('d-none');
        return;
    }

    estadoVacio.classList.add('d-none');

    contenedor.innerHTML = productos.map(p => `
            <div class="col-6 col-md-4 col-lg-3">
                <div class="card card-producto">
                    <img src="${p.tiene_imagen ? API_PRODUCTOS + '/' + p.id_producto + '/imagen' : ''}"
                         onerror="this.src='https://via.placeholder.com/300x190?text=Sin+imagen'"
                         alt="${p.nombre_producto}">
                    <div class="card-body">
                        <span class="badge badge-categoria mb-2">${p.categoria ?? 'Sin categoría'}</span>
                        <h6 class="card-title mb-1">${p.nombre_producto}</h6>
                        <p class="precio-producto mb-0">L. ${Number(p.precio).toFixed(2)}</p>
                    </div>
                </div>
            </div>
        `).join('');
}

// ---------- FORMULARIO PRODUCTO ----------

function previsualizarImagen(e) {
    const archivo = e.target.files[0];
    const preview = document.getElementById('previewImagen');

    if (!archivo) {
        preview.style.display = 'none';
        return;
    }

    preview.src = URL.createObjectURL(archivo);
    preview.style.display = 'block';
}

async function enviarProducto(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);
    const botonSubmit = form.querySelector('button[type="submit"]');

    botonSubmit.disabled = true;
    botonSubmit.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Guardando...';

    try {
        const res = await fetch(`${API_PRODUCTOS}/`, {
            method: 'POST',
            body: formData // no se pone Content-Type manual, el navegador arma el boundary
        });

        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'No se pudo guardar el producto');
        }

        await Swal.fire('¡Listo!', 'Producto guardado correctamente', 'success');

        form.reset();
        document.getElementById('previewImagen').style.display = 'none';
        bootstrap.Modal.getInstance(document.getElementById('modalProducto')).hide();

        cargarProductos();

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
    } finally {
        botonSubmit.disabled = false;
        botonSubmit.innerHTML = '<i class="bi bi-check-lg"></i> Guardar producto';
    }
}