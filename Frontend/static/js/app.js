const API_PRODUCTOS = '/api/productos';
const API_CATEGORIAS = '/api/categorias';
const API_AUTH = '/api/auth';
const CLAVE_TOKEN = 'tokenAdmin';

let productosCache = [];
let categoriaActiva = '';
let idProductoEditando = null;
let categoriasCache = [];
let idCategoriaEditando = null;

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
    
    document.getElementById('modalProducto').addEventListener('hidden.bs.modal', () => {
        idProductoEditando = null;
        document.getElementById('formProducto').reset();
        document.querySelector('#modalProducto .modal-title').innerHTML =
            '<i class="bi bi-box-seam"></i> Nuevo producto';
        document.querySelector('#modalProducto button[type="submit"]').innerHTML =
            '<i class="bi bi-check-lg"></i> Guardar producto';
    });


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
        categoriasCache = await res.json();

        // Select del formulario de producto
        const select = document.getElementById('selectCategoria');
        select.innerHTML = '<option value="" disabled selected>Selecciona una categoría</option>' +
            categoriasCache.map(c => `<option value="${c.nombre_categoria}">${c.nombre_categoria}</option>`).join('');

        // Botones de filtro
        const filtros = document.getElementById('filtrosCategoria');
        filtros.innerHTML = `<button class="btn btn-primario btn-sm" data-categoria="">Todas</button>` +
            categoriasCache.map(c => `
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

        renderizarListaCategorias();

    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'No se pudieron cargar las categorías', 'error');
    }
}

function renderizarListaCategorias() {
    const lista = document.getElementById('listaCategorias');
    if (!lista) return;

    if (categoriasCache.length === 0) {
        lista.innerHTML = '<li class="list-group-item text-muted">Aún no hay categorías</li>';
        return;
    }

    lista.innerHTML = categoriasCache.map(c => {
        if (c.id_categoria === idCategoriaEditando) {
            return `
                <li class="list-group-item d-flex align-items-center gap-2">
                    <input type="text" class="form-control form-control-sm" id="inputEdicion${c.id_categoria}" value="${c.nombre_categoria}" maxlength="80">
                    <button class="btn btn-sm btn-primario" onclick="guardarEdicionCategoria(${c.id_categoria})" title="Guardar">
                        <i class="bi bi-check-lg"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-secondary" onclick="cancelarEdicionCategoria()" title="Cancelar">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </li>`;
        }
        return `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <span>${c.nombre_categoria}</span>
                <span>
                    <button class="btn btn-sm btn-outline-secondary me-1" onclick="iniciarEdicionCategoria(${c.id_categoria})" title="Editar">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarCategoria(${c.id_categoria})" title="Eliminar">
                        <i class="bi bi-trash"></i>
                    </button>
                </span>
            </li>`;
    }).join('');
}

function iniciarEdicionCategoria(id) {
    idCategoriaEditando = id;
    renderizarListaCategorias();
    const input = document.getElementById(`inputEdicion${id}`);
    if (input) { input.focus(); input.select(); }
}

function cancelarEdicionCategoria() {
    idCategoriaEditando = null;
    renderizarListaCategorias();
}

async function guardarEdicionCategoria(id) {
    const input = document.getElementById(`inputEdicion${id}`);
    const nuevoNombre = input.value.trim();

    if (!nuevoNombre) {
        Swal.fire('Campo incompleto', 'El nombre de la categoría es obligatorio.', 'warning');
        return;
    }

    try {
        const res = await fetch(`${API_CATEGORIAS}/${id}?nombre_categoria=${encodeURIComponent(nuevoNombre)}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${obtenerToken()}` }
        });

        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'No se pudo editar la categoría');
        }

        idCategoriaEditando = null;
        await cargarCategorias();
        cargarProductos(); // por si algún producto tenía el nombre anterior
        Swal.fire('Listo', 'Categoría actualizada', 'success');

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
    }
}

async function eliminarCategoria(id) {
    const confirmacion = await Swal.fire({
        title: '¿Eliminar categoría?',
        text: 'Los productos que la tenían asignada conservarán el nombre como texto.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });
    if (!confirmacion.isConfirmed) return;

    try {
        const res = await fetch(`${API_CATEGORIAS}/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${obtenerToken()}` }
        });
        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'No se pudo eliminar la categoría');
        }

        await cargarCategorias();
        Swal.fire('Listo', 'Categoría eliminada', 'success');

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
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
    const logueado = estaLogueado();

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
                    ${logueado ? `
                        <div class="d-flex gap-2 mt-2">
                            <button class="btn btn-outline-secondary btn-sm flex-fill" onclick="abrirModalEdicion(${p.id_producto})">
                                <i class="bi bi-pencil"></i> Editar
                            </button>
                            <button class="btn btn-outline-danger btn-sm flex-fill" onclick="confirmarEliminacion(${p.id_producto})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    ` : ''}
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

    const editando = idProductoEditando !== null;
    const url = editando ? `${API_PRODUCTOS}/${idProductoEditando}` : `${API_PRODUCTOS}/`;
    const metodo = editando ? 'PUT' : 'POST';

    botonSubmit.disabled = true;
    botonSubmit.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Guardando...';

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: { 'Authorization': `Bearer ${obtenerToken()}` },
            body: formData
        });

        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'No se pudo guardar el producto');
        }

        await Swal.fire('¡Listo!', editando ? 'Producto actualizado' : 'Producto guardado correctamente', 'success');

        form.reset();
        idProductoEditando = null;
        document.querySelector('#modalProducto .modal-title').innerHTML =
            '<i class="bi bi-box-seam"></i> Nuevo producto';
        document.querySelector('#modalProducto button[type="submit"]').innerHTML =
            '<i class="bi bi-check-lg"></i> Guardar producto';

        document.getElementById('previewImagen').style.display = 'none';
        bootstrap.Modal.getInstance(document.getElementById('modalProducto')).hide();

        cargarProductos();

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
    } finally {
        botonSubmit.disabled = false;
        botonSubmit.innerHTML = editando ? '<i class="bi bi-check-lg"></i> Actualizar producto' : '<i class="bi bi-check-lg"></i> Guardar producto';
    }
}

function abrirModalEdicion(idProducto) {
    const producto = productosCache.find(p => p.id_producto === idProducto);
    if (!producto) return;

    idProductoEditando = idProducto;

    const form = document.getElementById('formProducto');
    form.nombre_producto.value = producto.nombre_producto;
    form.precio.value = producto.precio;
    form.categoria.value = producto.categoria;

    document.querySelector('#modalProducto .modal-title').innerHTML =
        '<i class="bi bi-pencil"></i> Editar producto';
    document.querySelector('#modalProducto button[type="submit"]').innerHTML =
        '<i class="bi bi-check-lg"></i> Actualizar producto';

    new bootstrap.Modal(document.getElementById('modalProducto')).show();
}

function confirmarEliminacion(idProducto) {
    Swal.fire({
        title: '¿Eliminar producto?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc3545'
    }).then(resultado => {
        if (resultado.isConfirmed) eliminarProducto(idProducto);
    });
}

async function eliminarProducto(idProducto) {
    try {
        const res = await fetch(`${API_PRODUCTOS}/${idProducto}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${obtenerToken()}` }
        });

        if (!res.ok) {
            const detalle = await res.json().catch(() => null);
            throw new Error(detalle?.detail || 'No se pudo eliminar el producto');
        }

        Swal.fire('Eliminado', 'Producto eliminado correctamente', 'success');
        cargarProductos();

    } catch (error) {
        console.error(error);
        Swal.fire('Error', error.message, 'error');
    }
}