/* ==========================================
   MICONTROL 2.0 - ÍNDICE DE SECCIONES
==========================================

   01. ESTADO INICIAL Y ALMACENAMIENTO
   02. VALIDACIONES COMUNES
   03. SALDOS Y RESUMEN FINANCIERO
   04. HISTORIAL DE MOVIMIENTOS
   05. REGISTRO Y EDICIÓN DE MOVIMIENTOS
   06. GRÁFICOS FINANCIEROS
   07. CANCELACIÓN DE EDICIÓN
   08. PRESUPUESTO MENSUAL
   09. EXPORTACIÓN A EXCEL
   10. FILTROS DEL HISTORIAL
   11. MENÚ LATERAL Y APARIENCIA
   12. EVENTOS DE NAVEGACIÓN LATERAL
   13. CONFIGURACIÓN
   14. COPIAS DE SEGURIDAD Y RESTAURACIÓN
   15. GESTIÓN DE CATEGORÍAS
   16. NAVEGACIÓN PRINCIPAL
   17. ACTIVIDAD RECIENTE Y AJUSTES
   18. VENTANAS Y NOTIFICACIONES
   19. SERVICE WORKER Y FECHA AUTOMÁTICA
   20. PRESUPUESTOS POR CATEGORÍA
   21. MOVIMIENTOS RECURRENTES
   22. CENTRO DE ESTADÍSTICAS
   23. CENTRO DE ESTADÍSTICAS - NAVEGACIÓN
   24. COMPARACIÓN MENSUAL DE GASTOS
   25. METAS DE AHORRO
   26. DATOS DE INFORMES FINANCIEROS
   27. GENERACIÓN DE INFORMES PDF
   28. ACCESIBILIDAD Y COMPONENTES AUXILIARES
   29. 69.8 - SISTEMA DE VENTANA UNIVERSAL
   30. 69.9 - SISTEMA DE ESTADOS VACÍOS
   31. SELECTOR DE TIPO Y BUSCADOR DE CATEGORÍAS
   32. MENÚ DEL HISTORIAL

========================================== */

/* ==========================================
   ESTADO INICIAL Y ALMACENAMIENTO
========================================== */
/* COMPROBACIÓN DEL ALMACENAMIENTO LOCAL */

function esFechaHistorialValida(fecha) {
    if (typeof fecha !== "string" || !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(fecha)) return false;
    const [dia, mes, anio] = fecha.split("/");
    return esFechaValida(`${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`);
}

function sonIdentificadoresRecurrentesValidos(datos) {
    const vistos = new Set();
    for (const m of datos) {
        if (!("recurrenteId" in m || "fechaRecurrente" in m)) continue;
        if (typeof m.recurrenteId !== "string" || !m.recurrenteId.trim() || !esFechaValida(m.fechaRecurrente)) return false;
        const clave = JSON.stringify([m.recurrenteId, m.fechaRecurrente]);
        if (vistos.has(clave)) return false;
        vistos.add(clave);
    }
    return true;
}

function comprobarAlmacenamientoLocal(almacen = localStorage) {
    const monedaGuardada = almacen.getItem("moneda");

if (
    monedaGuardada !== null &&
    !["EUR", "USD", "PEN", "GBP"].includes(monedaGuardada)
) {
    throw new Error("Moneda guardada no válida");
}

const temaGuardado = almacen.getItem("tema");

if (
    temaGuardado !== null &&
    !["claro", "oscuro"].includes(temaGuardado)
) {
    throw new Error("Tema guardado no válido");
}
const presupuestoGuardado =
    almacen.getItem("presupuesto");

if (presupuestoGuardado !== null) {
    const limite = Number(presupuestoGuardado);

    if (
        presupuestoGuardado.trim() === "" ||
        !esCantidadMonetariaValida(limite, 0)
    ) {
        throw new Error("Presupuesto mensual no válido");
    }
}
    const claves = [
        "movimientos",
        "presupuestosCategorias",
        "movimientosRecurrentes",
        "metasAhorro",
        "categoriasPersonalizadas"
    ];

    for (const clave of claves) {

        const contenido = almacen.getItem(clave);

        if (contenido !== null) {

            const datos = JSON.parse(contenido);

            if (!Array.isArray(datos)) {
    throw new Error(
        "Datos no válidos: " + clave
    );
}

if (clave === "movimientos") {
    const validos = datos.every(m =>
        m !== null &&
        typeof m === "object" &&
        typeof m.descripcion === "string" &&
        esCantidadMonetariaValida(m.cantidad) &&
        esTipoMovimientoValido(m.tipo) &&
        typeof m.categoria === "string" &&
        m.categoria.trim() !== "" &&
        esFechaHistorialValida(m.fecha) &&
        (
            m.hora === undefined ||
            m.hora === "" ||
            esHoraValida(m.hora)
        )
    );

    if (!validos || !sonIdentificadoresRecurrentesValidos(datos)) {
        throw new Error("Movimientos dañados o incompatibles");
    }
}
if (clave === "presupuestosCategorias") {
    const validos = datos.every(p =>
        p !== null &&
        typeof p === "object" &&
        typeof p.categoria === "string" &&
        p.categoria.trim() !== "" &&
        esCantidadMonetariaValida(p.limite)
    );

    if (!validos || new Set(datos.map(p => p.categoria)).size !== datos.length) {
        throw new Error("Presupuestos por categoría no válidos");
    }
}
if (clave === "movimientosRecurrentes") {
    const validos = datos.every(m =>
        m !== null &&
        typeof m === "object" &&
        esTextoValido(m.id) &&
        esTextoValido(m.descripcion) &&
        esCantidadMonetariaValida(m.cantidad) &&
        esTipoMovimientoValido(m.tipo) &&
        typeof m.categoria === "string" &&
        m.categoria.trim() !== "" &&
        ["diaria", "semanal", "mensual", "anual"]
            .includes(m.frecuencia) &&
        esFechaValida(m.fechaInicio) &&
        esFechaValida(m.proximaFecha) &&
        m.proximaFecha >= m.fechaInicio &&
        typeof m.activo === "boolean"
    );

    const identificadoresUnicos =
        new Set(datos.map(m => m?.id)).size === datos.length;

    if (!validos || !identificadoresUnicos) {
        throw new Error(
            "Movimientos recurrentes dañados o incompatibles"
        );
    }
}
if (clave === "metasAhorro") {
    const validas = datos.every(meta =>
        meta !== null &&
        typeof meta === "object" &&
        esTextoValido(meta.id) &&
        esTextoValido(meta.nombre, 50) &&
        esCantidadMonetariaValida(meta.objetivo) &&
        esCantidadMonetariaValida(meta.ahorrado, 0) &&
        meta.ahorrado <= meta.objetivo &&
        esFechaValida(meta.fechaCreacion) &&
        ["target", "laptop", "plane", "car", "house", "graduation-cap",
            "shield-check", "gift", "shopping-bag"].includes(meta.icono ?? "target") &&
        (
            meta.fechaLimite === "" ||
            esFechaValida(meta.fechaLimite)
        )
    );

    const identificadoresUnicos =
        new Set(datos.map(meta => meta?.id)).size === datos.length;

    if (!validas || !identificadoresUnicos) {
        throw new Error(
            "Metas de ahorro dañadas o incompatibles"
        );
    }
}
if (clave === "categoriasPersonalizadas") {
    const validas = datos.every(c =>
        (
            typeof c === "string" &&
            c.trim() !== ""
        ) ||
        (
            c !== null &&
            typeof c === "object" &&
            typeof c.nombre === "string" &&
            c.nombre.trim() !== "" &&
            esTipoMovimientoValido(c.tipo)
        )
    );

    if (!validas) {
        throw new Error(
            "Categorías personalizadas dañadas o incompatibles"
        );
    }
}
        }
    }
}

const CLAVES_COPIA = ["movimientos", "presupuesto", "presupuestosCategorias",
    "movimientosRecurrentes", "metasAhorro", "categoriasPersonalizadas", "moneda", "tema"];

function activarModoRecuperacion() {
    const panel = document.getElementById("mc-recuperacion");
    const mensaje = document.getElementById("mc-recuperacion-estado");
    const archivo = document.getElementById("mc-recuperacion-archivo");
    const restaurar = document.getElementById("mc-recuperacion-restaurar");
    const descargar = document.getElementById("mc-recuperacion-descargar");
    const reintentar = document.getElementById("mc-recuperacion-reintentar");
    try { panel.classList.toggle("mc-recuperacion-oscuro", localStorage.getItem("tema") === "oscuro"); } catch (_) {}
    for (const elemento of document.body.children) {
        if (elemento !== panel && elemento.tagName !== "SCRIPT") elemento.hidden = true;
    }
    document.body.classList.add("mc-recuperando");
    panel.hidden = false;
    panel.querySelector("h1").focus();
    reintentar.onclick = () => location.reload();
    restaurar.onclick = () => archivo.click();
    descargar.onclick = () => {
        let url;
        try {
            const datos = Object.fromEntries(CLAVES_COPIA.map(clave => [clave, localStorage.getItem(clave)]));
            url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], {type: "application/json"}));
            const enlace = document.createElement("a");
            enlace.href = url;
            enlace.download = "MiControl-datos-recuperacion.json";
            enlace.click();
            mensaje.textContent = "Datos originales descargados. El archivo puede contener datos dañados y no ser restaurable.";
        } catch (_) { mensaje.textContent = "No se pudieron leer o descargar los datos."; }
        finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
    };
    archivo.onchange = async () => {
        const copia = archivo.files[0];
        if (!copia || restaurar.disabled) return;
        restaurar.disabled = descargar.disabled = reintentar.disabled = true;
        try {
            if (copia.size > 20 * 1024 * 1024) throw new Error("Archivo demasiado grande");
            const datos = validarCopiaSeguridad(await copia.text());
            if (!confirm("¿Sustituir los datos actuales por esta copia? Descarga primero los datos originales si deseas conservarlos.")) return;
            restaurarDatosCopia(datos);
            location.reload();
        } catch (error) {
            mensaje.textContent = error.message === "REVERSION_INCOMPLETA"
                ? "No se pudo revertir todo el estado anterior. Conserva tus archivos y vuelve a intentar con una copia válida."
                : "No se pudo restaurar la copia. Comprueba que sea válida y que el almacenamiento esté disponible.";
        } finally {
            archivo.value = "";
            restaurar.disabled = descargar.disabled = reintentar.disabled = false;
        }
    };
}



try {
    comprobarAlmacenamientoLocal();
} catch (error) {

    console.error("Error de almacenamiento:", error);

    activarModoRecuperacion();

    throw error;
}

let monedaActual = localStorage.getItem("moneda") || "EUR";
const formulario = document.getElementById("formulario");

let movimientos = JSON.parse(localStorage.getItem("movimientos")) || [];
let graficoBalance;
let graficoCategorias;
let evolucionPreparada = false;
let indiceEdicion = null;
let presupuesto = Number(localStorage.getItem("presupuesto")) || 0;
let presupuestosCategorias = JSON.parse(
    localStorage.getItem("presupuestosCategorias") || "[]"
);
let indiceEdicionPresupuestoCategoria = null;
let movimientosRecurrentes = JSON.parse(
    localStorage.getItem("movimientosRecurrentes") || "[]"
);

let indiceEdicionRecurrente = null;

/* ALMACENAMIENTO DE METAS DE AHORRO */

let metasAhorro = JSON.parse(
    localStorage.getItem("metasAhorro") || "[]"
);

let indiceEdicionMeta = null;

/* CATEGORÍAS PREDETERMINADAS */

const categoriasIngresos = [
    "Sueldo",
    "Regalos",
    "Ventas",
    "Becas",
    "Otros ingresos"
];

const categoriasGastos = [
    "Alimentación",
    "Transporte",
    "Estudios",
    "Ocio",
    "Compras",
    "Otros gastos"
];


/* ==========================================
   VALIDACIONES COMUNES
========================================== */

/* MICONTROL 2.0 - VALIDACIONES COMUNES */

function esCantidadMonetariaValida(cantidad, minimo = 0.01) {

    if (
        typeof cantidad !== "number" ||
        !Number.isFinite(cantidad) ||
        cantidad < minimo
    ) {
        return false;
    }

    const centimos = Math.round(cantidad * 100);

    return (
        Number.isSafeInteger(centimos) &&
        cantidad === centimos / 100
    );
}
/* LÍMITE MÁXIMO POR OPERACIÓN */

const LIMITE_MAXIMO_MONETARIO = 999999.99;

function esCantidadOperacionValida(cantidad, minimo = 0.01) {
    return (
        esCantidadMonetariaValida(cantidad, minimo) &&
        cantidad <= LIMITE_MAXIMO_MONETARIO
    );
}

/* VALIDACIÓN DE TEXTOS */

function esTextoValido(texto, maximo = 100) {

    return (
        typeof texto === "string" &&
        texto.trim().length > 0 &&
        texto.length <= maximo
    );
}


/* VALIDACIÓN DE FECHAS Y HORAS */

function esFechaValida(fecha) {

    if (
        typeof fecha !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ) {
        return false;
    }

    const fechaConvertida = new Date(fecha);

    return (
        !isNaN(fechaConvertida.getTime()) &&
        fechaConvertida.toISOString().slice(0, 10) === fecha
    );
}

function esHoraValida(hora) {

    return (
        typeof hora === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(hora)
    );
}


/* VALIDACIÓN DE TIPOS Y CATEGORÍAS */

function esTipoMovimientoValido(tipo) {

    return ["ingreso", "gasto"].includes(tipo);
}

function esCategoriaValida(categoria, tipo) {

    if (
        !esTipoMovimientoValido(tipo) ||
        typeof categoria !== "string" ||
        categoria.trim() === ""
    ) {
        return false;
    }

    return obtenerCategorias(tipo).includes(categoria);
}



/* ==========================================
   SALDOS Y RESUMEN FINANCIERO
========================================== */

function calcularSaldos() {
    let ingresos = 0;
    let gastos = 0;

    movimientos.forEach(movimiento => {
        if (movimiento.tipo === "ingreso") {
            ingresos += Math.round(movimiento.cantidad * 100);
        } else {
            gastos += Math.round(movimiento.cantidad * 100);
        }
    });

    const reservado = metasAhorro.reduce(
        (total, meta) => total + Math.round(meta.ahorrado * 100),
        0
    );

    const saldoTotal = ingresos - gastos;
    const saldoDisponible = saldoTotal - reservado;

    return {
        ingresos: ingresos / 100,
        gastos: gastos / 100,
        saldoTotal: saldoTotal / 100,
        reservado: reservado / 100,
        saldoDisponible: saldoDisponible / 100
    };
}

function actualizarTarjetasFinancieras() {

    const datos = calcularSaldos();
    document.getElementById("ingresos-movil").textContent =
        formatearMoneda(datos.ingresos);

    document.getElementById("gastos-movil").textContent =
        formatearMoneda(datos.gastos);

    document.getElementById("ingresos").textContent =
        formatearMoneda(datos.ingresos);

    document.getElementById("gastos").textContent =
        formatearMoneda(datos.gastos);

    document.getElementById("dinero-reservado").textContent =
        formatearMoneda(datos.reservado);

    const elementoSaldoTotal =
        document.getElementById("saldo-total");

    const elementoSaldo =
        document.getElementById("saldo");

    const estadoSaldo =
        document.getElementById("estado-saldo");

    elementoSaldoTotal.textContent =
        formatearMoneda(datos.saldoTotal);

    elementoSaldo.textContent =
        formatearMoneda(datos.saldoDisponible);

    function aplicarEstado(elemento, cantidad) {

        elemento.classList.toggle(
            "saldo-positivo", cantidad > 0
        );

        elemento.classList.toggle(
            "saldo-negativo", cantidad < 0
        );

        elemento.classList.toggle(
            "saldo-neutro", cantidad === 0
        );
    }

    aplicarEstado(elementoSaldoTotal, datos.saldoTotal);
    aplicarEstado(elementoSaldo, datos.saldoDisponible);

    aplicarEstado(
        elementoSaldoTotal.closest(".tarjeta"),
        datos.saldoTotal
    );

    aplicarEstado(
        elementoSaldo.closest(".tarjeta"),
        datos.saldoDisponible
    );

    if (estadoSaldo) {

        aplicarEstado(estadoSaldo, datos.saldoDisponible);

        estadoSaldo.textContent =
            datos.saldoDisponible > 0 ? "Saldo positivo" :
                datos.saldoDisponible < 0 ? "Saldo negativo" :
                    "Saldo neutro";
    }

}

function actualizarResumen() {
    actualizarTarjetasFinancieras();
    actualizarGraficos();
    actualizarPresupuesto();
    mostrarRecientes();
    mostrarPresupuestosCategorias();

    if (document.readyState === "complete") {
        iniciarFiltrosComparacion();
        actualizarComparacionMensual();
    }

    if (evolucionPreparada) {
        actualizarEvolucionFinanciera();
        actualizarGraficoEvolucion();
    }
}


/* ==========================================
   HISTORIAL DE MOVIMIENTOS
========================================== */

function mostrarMovimientos() {
    actualizarAnios();
    const lista = document.getElementById("lista-movimientos");

    lista.innerHTML = "";

    if (movimientos.length === 0) {

        lista.appendChild(crearEstadoVacio({
            icono: "wallet",
            titulo: "Aún no tienes movimientos",
            descripcion: "Registra tu primer ingreso o gasto y empieza a organizar tus finanzas.",
            textoBoton: "Añadir movimiento",
            accion: () => mostrarPantalla("agregar")
        }));

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }

        return;
    }

    const movimientosOrdenados = movimientos
        .map((movimiento, indice) => ({ movimiento, indice }))
        .sort((a, b) => {

            const obtenerFechaHora = (m) => {
                const fecha = (m.fecha || "")
                    .split("/")
                    .reverse()
                    .map(p => p.padStart(2, "0"))
                    .join("-");

                return fecha + "T" + (m.hora || "00:00");
            };

            return obtenerFechaHora(b.movimiento)
                .localeCompare(obtenerFechaHora(a.movimiento))
                || b.indice - a.indice;
        });
    const gruposHistorial = new Map();
    movimientosOrdenados.forEach(({ movimiento, indice }) => {
        const normalizarTexto = texto => String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();

        const busqueda = normalizarTexto(
            document.getElementById("buscar-movimiento").value
        );

        const descripcionBusqueda = normalizarTexto(
            movimiento.descripcion
        );

        const categoriaBusqueda = normalizarTexto(
            movimiento.categoria
        );

        if (
            !descripcionBusqueda.includes(busqueda) &&
            !categoriaBusqueda.includes(busqueda)
        ) {
            return;
        }

        const filtro = document.getElementById("filtro-tipo").value;
        const filtroCategoria = document.getElementById("filtro-categoria").value;

        if (filtro !== "todos" && movimiento.tipo !== filtro) {
            return;
        }

        if (filtroCategoria !== "todas" && movimiento.categoria !== filtroCategoria) {
            return;
        }

        const filtroMes = document.getElementById("filtro-mes").value;
        const filtroAnio = document.getElementById("filtro-anio").value;

        const partesFecha = (movimiento.fecha || "").split("/");
        const mes = Number(partesFecha[1]);
        const anio = partesFecha[2];

        if (filtroMes !== "todos" && mes !== Number(filtroMes)) {
            return;
        }

        if (filtroAnio !== "todos" && anio !== filtroAnio) {
            return;
        }

        const elemento = document.createElement("div");
        elemento.classList.add("movimiento");
        const descripcion = document.createElement("strong");
        const categoria = document.createElement("p");
        const cantidad = document.createElement("span");
        const botonEliminar = document.createElement("button");
        const botonEditar = document.createElement("button");
        botonEditar.classList.add(
            "boton-editar",
            "boton-base",
            "boton-compacto",
            "boton-accion-editar"
        );
        botonEditar.addEventListener("click", function () {

            indiceEdicion = indice;

            document.getElementById("descripcion").value =
                movimiento.descripcion;

            document.getElementById("cantidad").value =
                movimiento.cantidad;

            document.getElementById("tipo").value =
                movimiento.tipo;
            actualizarSelectorCategorias();

            document.getElementById("categoria").value =
                movimiento.categoria;
            sincronizarBuscadorCategorias();
            const partes = movimiento.fecha.split("/");

            document.getElementById("fecha-movimiento").value =
                `${partes[2]}-${partes[1].padStart(2, "0")}-${partes[0].padStart(2, "0")}`;

            document.getElementById("hora-movimiento").value =
                movimiento.hora || "";

            document.getElementById("guardar-movimiento").textContent =
                "Guardar cambios";
            document.getElementById("cancelar-edicion").hidden = false;

            mostrarPantalla("agregar");
        });

        descripcion.textContent = movimiento.descripcion;
        const mismaCategoria =
            movimiento.descripcion.trim().toLowerCase() ===
            movimiento.categoria.trim().toLowerCase();

        categoria.textContent = [
            mismaCategoria ? "" : movimiento.categoria,
            movimiento.hora || ""
        ].filter(Boolean).join(" · ");

        const signo = movimiento.tipo === "ingreso" ? "+" : "-";
        cantidad.textContent = signo + formatearMoneda(movimiento.cantidad);
        cantidad.classList.add(movimiento.tipo);

        botonEliminar.classList.add(
            "boton-base",
            "boton-compacto",
            "boton-accion-eliminar"
        );

        botonEliminar.addEventListener("click", function () {

            if (indiceEdicion !== null) {
                mostrarNotificacion(
                    "Termina de editar el movimiento primero.",
                    "info"
                );
                return;
            }

            abrirModalEliminar(indice);
        });
        const icono = document.createElement("div");
        icono.className = "icono-movimiento";
        icono.dataset.categoria = movimiento.categoria
            .trim()
            .toLowerCase();

        icono.dataset.tipo = movimiento.tipo;

        const iconos = {
            "alimentación": "shopping-cart",
            "transporte": "bus",
            "salud": "heart-pulse",
            "educación": "graduation-cap",
            "estudios": "graduation-cap",
            "ocio": "gamepad-2",
            "compras": "shopping-bag",
            "vivienda": "house",
            "internet": "wifi",
            "otros gastos": "tag"
        };

        const nombreIcono = movimiento.tipo === "ingreso"
            ? "wallet"
            : iconos[movimiento.categoria.toLowerCase()] || "tag";

        const elementoIcono = document.createElement("i");
        elementoIcono.setAttribute("data-lucide", typeof nombreIcono === "string" ? nombreIcono : "tag");
        icono.replaceChildren(elementoIcono);

        const informacion = document.createElement("div");
        informacion.className = "datos-movimiento";

        informacion.appendChild(descripcion);

        if (categoria.textContent) {
            informacion.appendChild(categoria);
        }

        const superior = document.createElement("div");
        superior.className = "movimiento-superior";

        superior.append(icono, informacion, cantidad);

        const acciones = document.createElement("div");
        acciones.className = "acciones";

        botonEditar.setAttribute("aria-label", "Editar");
        botonEditar.title = "Editar";

        botonEliminar.setAttribute("aria-label", "Eliminar");
        botonEliminar.title = "Eliminar";

        const menuMovimiento = document.createElement("details");
        menuMovimiento.className = "menu-movimiento";

        const botonOpciones = document.createElement("summary");
        botonOpciones.className = "boton-opciones-movimiento";
        botonOpciones.setAttribute("aria-label", "Opciones del movimiento");
        botonOpciones.innerHTML = '<i data-lucide="ellipsis-vertical"></i>';

        const opcionesMovimiento = document.createElement("div");
        opcionesMovimiento.className = "opciones-movimiento";

        botonEditar.innerHTML =
            '<i data-lucide="pencil"></i> Editar';

        botonEliminar.innerHTML =
            '<i data-lucide="trash-2"></i> Eliminar';

        opcionesMovimiento.append(botonEditar, botonEliminar);

        menuMovimiento.append(botonOpciones, opcionesMovimiento);

        acciones.appendChild(menuMovimiento);

        botonEditar.addEventListener("click", () => {
            menuMovimiento.open = false;
        });

        botonEliminar.addEventListener("click", () => {
            menuMovimiento.open = false;
        });

        const inferior = document.createElement("div");
        inferior.className = "movimiento-inferior";

        inferior.append(acciones);

        elemento.append(superior, inferior);

        const fechaGrupo = movimiento.fecha || "Sin fecha";

        if (!gruposHistorial.has(fechaGrupo)) {
            gruposHistorial.set(fechaGrupo, {
                total: 0,
                elementos: []
            });
        }

        const grupo = gruposHistorial.get(fechaGrupo);

        grupo.total += movimiento.tipo === "ingreso"
            ? Math.round(movimiento.cantidad * 100)
            : -Math.round(movimiento.cantidad * 100);

        grupo.elementos.push(elemento);

    });
    gruposHistorial.forEach((grupo, fechaGrupo) => {

        const seccion = document.createElement("section");
        seccion.className = "grupo-historial";

        const cabecera = document.createElement("div");
        cabecera.className = "cabecera-grupo-historial";

        const tituloFecha = document.createElement("span");

        const partes = fechaGrupo.split("/");

        if (partes.length === 3) {
            const fecha = new Date(
                Number(partes[2]),
                Number(partes[1]) - 1,
                Number(partes[0])
            );

            tituloFecha.textContent = fecha.toLocaleDateString("es-ES", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
        } else {
            tituloFecha.textContent = fechaGrupo;
        }

        const total = document.createElement("strong");

        total.className = grupo.total > 0
            ? "total-diario-positivo"
            : grupo.total < 0
                ? "total-diario-negativo"
                : "total-diario-neutro";

        total.textContent =
            (grupo.total > 0 ? "+" : "") +
            formatearMoneda(grupo.total / 100);

        cabecera.append(tituloFecha, total);

        const contenido = document.createElement("div");
        contenido.className = "contenido-grupo-historial";

        grupo.elementos.forEach(elemento => {
            contenido.appendChild(elemento);
        });

        seccion.append(cabecera, contenido);
        lista.appendChild(seccion);

    });

    if (lista.children.length === 0) {

        lista.appendChild(crearEstadoVacio({
            icono: "search",
            titulo: "No encontramos movimientos",
            descripcion: "Prueba con otra búsqueda o modifica los filtros seleccionados."
        }));

    }

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

}

/* ==========================================
   REGISTRO Y EDICIÓN DE MOVIMIENTOS
========================================== */

formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const descripcion =
        document.getElementById("descripcion").value.trim() ||
        document.getElementById("categoria").value;
    const cantidad = Number(document.getElementById("cantidad").value);
    const tipo = document.getElementById("tipo").value;
    const categoria = document.getElementById("categoria").value;



    if (!esTextoValido(descripcion, 100)) {

        mostrarNotificacion(
            "Introduce una descripción de entre 1 y 100 caracteres.",
            "error"
        );

        return;
    }


    if (!esCantidadOperacionValida(cantidad)) {

    mostrarNotificacion(
        "Introduce una cantidad entre 0,01 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}


    if (!esTipoMovimientoValido(tipo)) {

        mostrarNotificacion(
            "Selecciona un tipo de movimiento válido.",
            "error"
        );

        return;
    }

    if (!esCategoriaValida(categoria, tipo)) {

        mostrarNotificacion(
            "Selecciona una categoría válida para este tipo de movimiento.",
            "error"
        );

        return;
    }


    const fechaMovimiento =
        document.getElementById("fecha-movimiento").value;

    const horaMovimiento =
        document.getElementById("hora-movimiento").value;

    if (!esFechaValida(fechaMovimiento)) {

        mostrarNotificacion(
            "Introduce una fecha válida.",
            "error"
        );

        return;
    }

    if (horaMovimiento !== "" && !esHoraValida(horaMovimiento)) {

        mostrarNotificacion(
            "Introduce una hora válida.",
            "error"
        );

        return;
    }



    const editando = indiceEdicion !== null;
    const nuevosMovimientos = [...movimientos];

    const nuevoMovimiento = {
        descripcion,
        cantidad,
        tipo,
        categoria,
        fecha: fechaMovimiento.split("-").reverse().join("/"),
        hora: horaMovimiento || undefined
    };

    if (editando) {
        nuevosMovimientos[indiceEdicion] = {
            ...movimientos[indiceEdicion],
            ...nuevoMovimiento
        };
    } else {
        nuevosMovimientos.push(nuevoMovimiento);
    }

    try {
        localStorage.setItem(
            "movimientos",
            JSON.stringify(nuevosMovimientos)
        );
    } catch (error) {
        console.error("Error al guardar movimiento:", error);

        mostrarNotificacion(
            "No se pudo guardar el movimiento. Tus datos anteriores se mantienen.",
            "error"
        );

        return;
    }

    movimientos = nuevosMovimientos;

    if (editando) {
        indiceEdicion = null;

        document.getElementById("guardar-movimiento").textContent =
            "Añadir movimiento";

        document.getElementById("cancelar-edicion").hidden = true;

        mostrarNotificacion(
            "Movimiento actualizado correctamente",
            "info"
        );
    } else {
        mostrarNotificacion(
            "Movimiento añadido correctamente"
        );
    }


    actualizarResumen();
    mostrarMovimientos();

    formulario.reset();
    establecerFechaHoraActual();
    actualizarSelectorCategorias();
});
actualizarResumen();
mostrarMovimientos();

document.getElementById("filtro-tipo").addEventListener(
    "change", mostrarMovimientos
);

document.getElementById("filtro-categoria").addEventListener(
    "change", mostrarMovimientos
);

/* ==========================================
   GRÁFICOS FINANCIEROS
========================================== */

/* MICONTROL 2.0 - ACCESIBILIDAD DE GRÁFICOS */

function obtenerAnimacionGrafico() {

    return window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches
        ? false
        : { duration: 600 };

}

function actualizarGraficos() {

    if (typeof Chart === "undefined") {
        return;
    }

    const modoOscuro = document.body.classList.contains("oscuro");

    Chart.defaults.color = modoOscuro ? "#cbd5e1" : "#475569";

    Chart.defaults.borderColor = modoOscuro ? "#334155" : "#e2e8f0";


    let ingresos = 0;
    let gastos = 0;

    const categorias = Object.create(null);
    const ingresosPorCategoria = Object.create(null);

    movimientos.forEach(movimiento => {

        if (movimiento.tipo === "ingreso") {

            ingresos += movimiento.cantidad;

            ingresosPorCategoria[movimiento.categoria] =
                (ingresosPorCategoria[movimiento.categoria] || 0)
                + movimiento.cantidad;

        } else {

            gastos += movimiento.cantidad;

            categorias[movimiento.categoria] =
                (categorias[movimiento.categoria] || 0)
                + movimiento.cantidad;
        }

    });


    if (graficoBalance) {
        graficoBalance.destroy();
    }

    if (graficoCategorias) {
        graficoCategorias.destroy();
    }
    actualizarEstadoVacioGrafico(
        "grafico-balance",
        ingresos === 0,
        {
            icono: "wallet",
            titulo: "Sin ingresos registrados",
            descripcion: "Añade ingresos para conocer de dónde viene tu dinero."
        }
    );

    actualizarEstadoVacioGrafico(
        "grafico-categorias",
        gastos === 0,
        {
            icono: "chart-pie",
            titulo: "Sin gastos registrados",
            descripcion: "Registra gastos para conocer cómo distribuyes tu dinero."
        }
    );

    graficoBalance = new Chart(
        document.getElementById("grafico-balance"),
        {
            type: "doughnut",

            plugins: [{
                id: "totalIngresosCentro",

                afterDraw(chart) {
                    const { ctx, chartArea } = chart;

                    const x = (chartArea.left + chartArea.right) / 2;
                    const y = (chartArea.top + chartArea.bottom) / 2;

                    const oscuro = document.body.classList.contains("oscuro");

                    ctx.save();
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";

                    ctx.fillStyle = oscuro ? "#cbd5e1" : "#64748b";
                    ctx.font = "12px Arial";
                    ctx.fillText("Total ingresos", x, y - 12);

                    ctx.fillStyle = oscuro ? "#ffffff" : "#1e293b";
                    ctx.font = "bold 20px Arial";
                    ctx.fillText(formatearMoneda(ingresos), x, y + 10);

                    const datos = chart.data.datasets[0].data;
                    const total = datos.reduce((suma, valor) => suma + valor, 0);

                    chart.getDatasetMeta(0).data.forEach((arco, indice) => {

                        const porcentaje = total > 0
                            ? (datos[indice] / total) * 100
                            : 0;

                        if (porcentaje < 5 || arco.hidden ||
                            !chart.getDataVisibility(indice)) return;

                        const posicion = arco.tooltipPosition();

                        ctx.fillStyle = "#ffffff";
                        ctx.font = "bold 13px Arial";

                        ctx.fillText(
                            Math.round(porcentaje) + "%",
                            posicion.x,
                            posicion.y
                        );

                    });


                    ctx.restore();
                }
            }],

            data: {
                labels: Object.keys(ingresosPorCategoria),
                datasets: [{
                    data: Object.values(ingresosPorCategoria),
                    backgroundColor: [
                        "#16a34a",
                        "#2563eb",
                        "#f59e0b",
                        "#8b5cf6",
                        "#14b8a6",
                        "#ec4899"
                    ]
                }]
            },

            options: {
                responsive: true,
                animation: obtenerAnimacionGrafico(),
                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );


    graficoCategorias = new Chart(
        document.getElementById("grafico-categorias"),
        {
            type: "doughnut",
            plugins: [{
                id: "totalCentro",

                afterDraw(chart) {
                    const { ctx, chartArea } = chart;

                    const x = (chartArea.left + chartArea.right) / 2;
                    const y = (chartArea.top + chartArea.bottom) / 2;

                    const oscuro = document.body.classList.contains("oscuro");

                    ctx.save();
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";

                    ctx.fillStyle = oscuro ? "#cbd5e1" : "#64748b";
                    ctx.font = "12px Arial";
                    ctx.fillText("Total gastos", x, y - 12);

                    ctx.fillStyle = oscuro ? "#ffffff" : "#1e293b";
                    ctx.font = "bold 20px Arial";
                    ctx.fillText(formatearMoneda(gastos), x, y + 10);
                    const datos = chart.data.datasets[0].data;
                    const total = datos.reduce((suma, valor) => suma + valor, 0);

                    chart.getDatasetMeta(0).data.forEach((arco, indice) => {

                        const porcentaje = total > 0
                            ? (datos[indice] / total) * 100
                            : 0;

                        if (porcentaje < 5 || arco.hidden ||
                            !chart.getDataVisibility(indice)) return;

                        const posicion = arco.tooltipPosition();

                        ctx.fillStyle = "#ffffff";
                        ctx.font = "bold 13px Arial";

                        ctx.fillText(
                            Math.round(porcentaje) + "%",
                            posicion.x,
                            posicion.y
                        );

                    });
                    ctx.restore();
                }
            }],
            data: {
                labels: Object.keys(categorias),
                datasets: [{
                    data: Object.values(categorias),
                    backgroundColor: [
                        "#2563eb",
                        "#f59e0b",
                        "#8b5cf6",
                        "#16a34a",
                        "#ec4899",
                        "#64748b"
                    ]
                }]
            },
            options: {
                responsive: true,
                animation: obtenerAnimacionGrafico(),
                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );
}
/* ==========================================
   CANCELACIÓN DE EDICIÓN
========================================== */

document.getElementById("cancelar-edicion").addEventListener("click", function () {

    indiceEdicion = null;

    formulario.reset();
    establecerFechaHoraActual();
    actualizarSelectorCategorias();

    document.getElementById("guardar-movimiento").textContent =
        "Añadir movimiento";

    this.hidden = true;

});

/* ==========================================
   PRESUPUESTO MENSUAL
========================================== */

document.getElementById("guardar-presupuesto")
    .addEventListener("click", function () {

        const limite = Number(
            document.getElementById("limite-presupuesto").value
        );


        if (!esCantidadOperacionValida(limite, 1)) {

    mostrarNotificacion(
        "Introduce un presupuesto entre 1 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}

        try {
    localStorage.setItem("presupuesto", String(limite));
} catch (error) {
    console.error("Error al guardar presupuesto:", error);

    mostrarNotificacion(
        "No se pudo guardar el presupuesto. Se mantiene el anterior.",
        "error"
    );

    return;
}

presupuesto = limite;

        actualizarPresupuesto();
        mostrarNotificacion("Presupuesto guardado correctamente");
    });

document.getElementById("limite-presupuesto").value =
    presupuesto > 0 ? presupuesto : "";

actualizarPresupuesto();
function actualizarPresupuesto() {

    let totalGastado = 0;
    const hoy = new Date();

    movimientos.forEach(movimiento => {

        if (!movimiento.fecha) return;

        const partes = movimiento.fecha.split("/");
        const mes = Number(partes[1]);
        const anio = Number(partes[2]);

        if (
            movimiento.tipo === "gasto" &&
            mes === hoy.getMonth() + 1 &&
            anio === hoy.getFullYear()
        ) {
            totalGastado += movimiento.cantidad;
        }

    });

    const disponible = presupuesto - totalGastado;
    document.getElementById("limite-presupuesto-visual").textContent =
        presupuesto > 0
            ? formatearMoneda(presupuesto)
            : "Sin establecer";

    const porcentaje = presupuesto > 0
        ? (totalGastado / presupuesto) * 100
        : 0;

    document.getElementById("presupuesto-gastado").textContent =
        formatearMoneda(totalGastado);

    document.getElementById("presupuesto-disponible").textContent =
        presupuesto > 0 ? formatearMoneda(disponible) : "Sin presupuesto";

    const elementoPorcentaje =
        document.getElementById("porcentaje-presupuesto");

    const temaOscuroPresupuesto =
        document.body.classList.contains("oscuro");

    elementoPorcentaje.textContent = presupuesto > 0
        ? porcentaje.toFixed(1).replace(".", ",") + "% utilizado"
        : "Sin presupuesto";

    elementoPorcentaje.style.color = presupuesto <= 0
        ? "var(--color-texto-secundario)"
        : porcentaje >= 100
            ? (temaOscuroPresupuesto ? "#f87171" : "#dc2626")
            : porcentaje >= 80
                ? (temaOscuroPresupuesto ? "#fbbf24" : "#b45309")
                : (temaOscuroPresupuesto ? "#60a5fa" : "#2563eb");

    const barra = document.getElementById("progreso-presupuesto");

    barra.style.width = Math.min(porcentaje, 100) + "%";

    barra.style.background =
        porcentaje >= 100 ? "#dc2626" :
            porcentaje >= 80 ? "#f59e0b" :
                "#2563eb";

    document.getElementById("presupuesto-disponible").style.color =
        presupuesto <= 0
            ? "var(--color-texto-secundario)"
            : disponible < 0
                ? (temaOscuroPresupuesto ? "#f87171" : "#dc2626")
                : (temaOscuroPresupuesto ? "#4ade80" : "#15803d");
}
/* ==========================================
   EXPORTACIÓN A EXCEL
========================================== */

/* EXPORTAR MOVIMIENTOS A EXCEL */

document.getElementById("exportar-excel")
    .addEventListener("click", function () {

        if (movimientos.length === 0) {
            mostrarNotificacion("No hay movimientos para exportar.", "info");
            return;
        }

        if (typeof XLSX === "undefined") {
            mostrarNotificacion("No se pudo cargar la biblioteca de Excel.", "error");
            return;
        }

        const datos = movimientos.map(movimiento => ({
            Fecha: movimiento.fecha || "Sin fecha",
            Hora: movimiento.hora || "Sin hora",
            Descripción: movimiento.descripcion,
            Categoría: movimiento.categoria,
            Tipo: movimiento.tipo === "ingreso"
                ? "Ingreso" : "Gasto",
            ["Cantidad (" + monedaActual + ")"]: movimiento.cantidad
        }));

        const hoja = XLSX.utils.json_to_sheet(datos);

        hoja["!cols"] = [
            { wch: 15 }, // Fecha
            { wch: 12 }, // Hora
            { wch: 30 }, // Descripción
            { wch: 20 }, // Categoría
            { wch: 15 }, // Tipo
            { wch: 18 }  // Cantidad
        ];

        const libro = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            libro, hoja, "Movimientos"
        );

        XLSX.writeFile(libro, "MiControl.xlsx");

        mostrarNotificacion("Archivo Excel generado correctamente");

    });
/* ==========================================
   FILTROS DEL HISTORIAL
========================================== */

/* FILTROS POR MES Y AÑO */

function actualizarAnios() {

    const selector = document.getElementById("filtro-anio");
    const seleccionado = selector.value;

    const anios = [...new Set(
        movimientos
            .map(m => (m.fecha || "").split("/")[2])
            .filter(Boolean)
    )].sort((a, b) => b - a);

    selector.innerHTML =
        '<option value="todos">Todos los años</option>';

    anios.forEach(anio => {

        const opcion = document.createElement("option");

        opcion.value = anio;
        opcion.textContent = anio;

        selector.appendChild(opcion);

    });

    selector.value = anios.includes(seleccionado)
        ? seleccionado : "todos";
}

document.getElementById("filtro-mes")
    .addEventListener("change", mostrarMovimientos);

document.getElementById("filtro-anio")
    .addEventListener("change", mostrarMovimientos);

actualizarAnios();
document.getElementById("buscar-movimiento")
    .addEventListener("input", mostrarMovimientos);

/* ==========================================
   MENÚ LATERAL Y APARIENCIA
========================================== */

/* FUNCIONAMIENTO DEL MENÚ LATERAL */

const menuLateral = document.getElementById("menu-lateral");
const fondoMenu = document.getElementById("fondo-menu");

function abrirMenu() {
    menuLateral.classList.add("abierto");
    fondoMenu.classList.add("visible");
}

function cerrarMenu() {
    menuLateral.classList.remove("abierto");
    fondoMenu.classList.remove("visible");
}

document.getElementById("abrir-menu")
    .addEventListener("click", abrirMenu);

document.getElementById("cerrar-menu")
    .addEventListener("click", cerrarMenu);

fondoMenu.addEventListener("click", cerrarMenu);

/* MODO OSCURO */

const botonModoOscuro = document.getElementById("modo-oscuro");

function actualizarTema() {

    const oscuro = document.body.classList.contains("oscuro");

    botonModoOscuro.innerHTML = oscuro
        ? '<i data-lucide="sun"></i>'
        : '<i data-lucide="moon"></i>';

    botonModoOscuro.title = oscuro
        ? "Activar modo claro"
        : "Activar modo oscuro";

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    botonModoOscuro.setAttribute(
        "aria-label",
        oscuro ? "Activar modo claro" : "Activar modo oscuro"
    );

    const colorNavegador = document.querySelector(
        'meta[name="theme-color"]'
    );

    if (colorNavegador) {
        colorNavegador.setAttribute(
            "content",
            oscuro ? "#0f172a" : "#f1f5f9"
        );
    }
    actualizarGraficos();
    actualizarPresupuesto();
    if (evolucionPreparada) {
        actualizarGraficoEvolucion();
    }
    if (document.readyState === "complete") {
        actualizarComparacionMensual();
    }

}

/* RECUPERAR TEMA GUARDADO */

if (localStorage.getItem("tema") === "oscuro") {
    document.body.classList.add("oscuro");
}

actualizarTema();

/* GUARDAR Y CAMBIAR TEMA */
function cambiarTema(oscuro) {
    try {
        localStorage.setItem("tema", oscuro ? "oscuro" : "claro");
    } catch (error) {
        console.error("Error al guardar tema:", error);
        sincronizarTema();
        mostrarNotificacion("No se pudo guardar la apariencia.", "error");
        return;
    }
    document.body.classList.toggle("oscuro", oscuro);
    actualizarTema();
    sincronizarTema();
}

/* CAMBIAR TEMA */

botonModoOscuro.addEventListener("click", function () {

    cambiarTema(!document.body.classList.contains("oscuro"));

});

/* ==========================================
   EVENTOS DE NAVEGACIÓN LATERAL
========================================== */

/* NAVEGACIÓN DEL MENÚ LATERAL */

/* RESUMEN */

document.getElementById("nav-resumen")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("inicio");
    });

/* MOVIMIENTOS */

document.getElementById("nav-movimientos")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("movimientos");
    });

/* REGISTRAR MOVIMIENTO */

document.getElementById("nav-registrar")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("agregar");
    });

/* PRESUPUESTOS */

document.getElementById("nav-presupuestos")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("presupuestos");
    });

/* MOVIMIENTOS RECURRENTES */

document.getElementById("nav-recurrentes")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("recurrentes");
    });

/* METAS DE AHORRO */

document.getElementById("nav-metas")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("metas");
    });
/* NAVEGACIÓN DE CATEGORÍAS */

document.getElementById("nav-categorias")
    .addEventListener("click", function () {

        cerrarMenu();
        mostrarPantalla("categorias");

    });

/* ESTADÍSTICAS */

document.getElementById("nav-estadisticas")
    .addEventListener("click", function () {
        cerrarMenu();
        mostrarPantalla("estadisticas");
    });

/* EXPORTAR */

document.getElementById("nav-exportar")
    .addEventListener("click", function () {

        cerrarMenu();

        document.getElementById("exportar-excel").click();

    });

/* INFORMES FINANCIEROS */

document.getElementById("nav-informes")
    .addEventListener("click", function () {

        cerrarMenu();
        mostrarPantalla("informes");

    });

/* ==========================================
   CONFIGURACIÓN
========================================== */

/* PANEL DE CONFIGURACIÓN */

const fondoConfiguracion = document.getElementById("fondo-configuracion");

const botonConfiguracion = document.getElementById("configuracion");

const botonCerrarConfiguracion = document.getElementById("cerrar-configuracion");

/* ABRIR CONFIGURACIÓN */

let animacionConfiguracion = null;

function abrirConfiguracion() {

    if (animacionConfiguracion) {
        animacionConfiguracion.cancel();
        animacionConfiguracion = null;
    }

    fondoConfiguracion.inert = false;
    fondoConfiguracion.classList.add("activo");

}

/* CERRAR CONFIGURACIÓN */

function cerrarConfiguracion() {

    if (!fondoConfiguracion.classList.contains("activo")) return;

    if (animacionConfiguracion) return;

    const panel = fondoConfiguracion.querySelector(
        ".panel-configuracion"
    );

    if (
        window.innerWidth <= 767 ||
        !panel ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        fondoConfiguracion.classList.remove("activo");
        return;
    }

    fondoConfiguracion.inert = true;

    const animacion = panel.animate(
        [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(0.96)" }
        ],
        {
            duration: 200,
            easing: "ease-in",
            fill: "forwards"
        }
    );

    animacionConfiguracion = animacion;

    animacion.finished.then(() => {

        if (animacionConfiguracion !== animacion) return;

        fondoConfiguracion.classList.remove("activo");
        fondoConfiguracion.inert = false;
        animacionConfiguracion = null;

        animacion.cancel();

    }).catch(() => { });

}

/* BOTÓN DEL ENGRANAJE */

botonConfiguracion.addEventListener("click", abrirConfiguracion);

/* BOTÓN DEL MENÚ LATERAL */

document.getElementById("nav-configuracion")
    .addEventListener("click", function () {

        cerrarMenu();
        abrirConfiguracion();

    });

/* BOTÓN DE CERRAR */

botonCerrarConfiguracion.addEventListener("click", cerrarConfiguracion);

/* CERRAR AL PULSAR FUERA DEL PANEL */

fondoConfiguracion.addEventListener("click", function (evento) {

    if (evento.target === fondoConfiguracion) {
        cerrarConfiguracion();
    }

});

/* CERRAR CON LA TECLA ESC */

document.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape") {
        cerrarConfiguracion();
    }

});

/* MODO OSCURO DESDE CONFIGURACIÓN */

const ajusteTema = document.getElementById("ajuste-tema");

function sincronizarTema() {

    ajusteTema.checked =
        document.body.classList.contains("oscuro");

}

/* ESTADO INICIAL */

sincronizarTema();

/* INTERRUPTOR DE CONFIGURACIÓN */

ajusteTema.addEventListener("change", function () {

    cambiarTema(ajusteTema.checked);

});

/* SINCRONIZAR CON EL BOTÓN DE LA LUNA */

botonModoOscuro.addEventListener("click", sincronizarTema);

/* CONFIGURACIÓN DE MONEDA */

const ajusteMoneda = document.getElementById("ajuste-moneda");



/* RECUPERAR MONEDA GUARDADA */

ajusteMoneda.value = monedaActual;

/* GUARDAR NUEVA MONEDA */

ajusteMoneda.addEventListener("change", function () {

    const nuevaMoneda = ajusteMoneda.value;
    if (!["EUR", "USD", "PEN", "GBP"].includes(nuevaMoneda)) {
        ajusteMoneda.value = monedaActual;
        return;
    }
    try {
        localStorage.setItem("moneda", nuevaMoneda);
    } catch (error) {
        console.error("Error al guardar moneda:", error);
        ajusteMoneda.value = monedaActual;
        mostrarNotificacion("No se pudo guardar la moneda.", "error");
        return;
    }
    monedaActual = nuevaMoneda;
    actualizarResumen();
    mostrarMovimientos();
    mostrarMovimientosRecurrentes();
    mostrarMetasAhorro();

});

/* FORMATO DE MONEDA */

function formatearMoneda(cantidad) {

    return new Intl.NumberFormat("es-ES", {
        style: "currency",
        currency: monedaActual,
        useGrouping: "always",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(cantidad).replace(/^-/, "−");

}

/* ETIQUETAS DINÁMICAS DE MONEDA */

function obtenerSimboloMoneda() {

    const simbolos = {
        EUR: "€",
        USD: "US$",
        PEN: "S/",
        GBP: "£"
    };

    return simbolos[monedaActual];

}

function actualizarEtiquetasMoneda() {

    const simbolo = obtenerSimboloMoneda();

    document.getElementById("etiqueta-presupuesto").textContent =
        "Establecer presupuesto (" + simbolo + ")";

    document.getElementById("etiqueta-cantidad").textContent =
        "Cantidad (" + simbolo + ")";

}

actualizarEtiquetasMoneda();

ajusteMoneda.addEventListener(
    "change",
    actualizarEtiquetasMoneda
);

/* ==========================================
   COPIAS DE SEGURIDAD Y RESTAURACIÓN
========================================== */

/* CREAR COPIA DE SEGURIDAD */

document.getElementById("crear-copia")
    .addEventListener("click", function () {

        const datos = {
            movimientos: JSON.stringify(movimientos),
            presupuesto: String(presupuesto),
            presupuestosCategorias: JSON.stringify(presupuestosCategorias),
            movimientosRecurrentes: JSON.stringify(movimientosRecurrentes),

            metasAhorro: JSON.stringify(metasAhorro),

            categoriasPersonalizadas: JSON.stringify(categoriasPersonalizadas),
            moneda: monedaActual,
            tema: document.body.classList.contains("oscuro")
                ? "oscuro"
                : "claro"
        };

        let url;
        try {
            comprobarAlmacenamientoLocal({ getItem: clave => datos[clave] ?? null });
            const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
            url = URL.createObjectURL(archivo);
            const enlace = document.createElement("a");
            enlace.href = url;
            enlace.download = "MiControl-copia-seguridad.json";
            enlace.click();
            mostrarNotificacion("Copia de seguridad generada correctamente");
        } catch (error) {
            mostrarNotificacion("No se pudo generar la copia de seguridad.", "error");
        } finally {
            if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

    });

/* IMPORTAR COPIA DE SEGURIDAD */

const archivoCopia = document.getElementById("archivo-copia");

document.getElementById("importar-copia")
    .addEventListener("click", function () {

        archivoCopia.click();

    });



function validarCopiaSeguridad(contenido) {
    const datos = JSON.parse(contenido);
    if (!datos || typeof datos !== "object" || Array.isArray(datos) ||
        !Object.keys(datos).every(clave => CLAVES_COPIA.includes(clave)) ||
        !Object.values(datos).every(valor => typeof valor === "string")) {
        throw new Error("Copia no válida");
    }
    for (const clave of CLAVES_COPIA) {
        if (!Object.prototype.hasOwnProperty.call(datos, clave)) {
            if (["movimientosRecurrentes", "metasAhorro"].includes(clave)) datos[clave] = "[]";
            else throw new Error("Copia incompleta");
        }
    }
    comprobarAlmacenamientoLocal({ getItem: clave => datos[clave] ?? null });
    return datos;
}

function restaurarDatosCopia(datos, almacen = localStorage) {
    const anteriores = CLAVES_COPIA.map(clave => [clave, almacen.getItem(clave)]);
    const escritos = [];
    try {
        for (const [clave, anterior] of anteriores) {
            almacen.setItem(clave, datos[clave]);
            escritos.push([clave, anterior]);
        }
    } catch (error) {
        let falloReversion = false;
        for (const [clave, anterior] of escritos.reverse()) {
            try {
                if (anterior === null) almacen.removeItem(clave);
                else almacen.setItem(clave, anterior);
            } catch (_) { falloReversion = true; }
        }
        if (falloReversion) throw new Error("REVERSION_INCOMPLETA");
        throw error;
    }
}

let restauracionEnCurso = false;
archivoCopia.addEventListener("change", async function () {
    const archivo = archivoCopia.files[0];
    if (!archivo || restauracionEnCurso) return;
    restauracionEnCurso = true;
    try {
        if (archivo.size > 20 * 1024 * 1024) throw new Error("Archivo demasiado grande");
        const datos = validarCopiaSeguridad(await archivo.text());
        if (!await confirmarRestauracion()) return;
        restaurarDatosCopia(datos);
        try {
            sessionStorage.setItem("notificacionPendiente", "Copia de seguridad restaurada correctamente");
        } catch (_) { /* La restauración ya se guardó. */ }
        location.reload();
    } catch (error) {
        mostrarNotificacion(error.message === "REVERSION_INCOMPLETA"
            ? "No se pudo recuperar todo el estado anterior. Conserva tu copia de seguridad y recarga antes de continuar."
            : "No se pudo restaurar la copia de seguridad. No se aplicaron los cambios.", "error");
    } finally {
        restauracionEnCurso = false;
        archivoCopia.value = "";
    }
});


/* ==========================================
   GESTIÓN DE CATEGORÍAS
========================================== */

/* VENTANA DE NUEVA CATEGORÍA */

const modalNuevaCategoria =
    document.getElementById("modal-nueva-categoria");

const botonAbrirNuevaCategoria =
    document.getElementById("abrir-nueva-categoria");

let categoriaDesdeMovimiento = false;

function abrirNuevaCategoria(desdeMovimiento = false) {

    categoriaDesdeMovimiento = desdeMovimiento === true;

    nombreCategoria.value = "";

    seleccionarTipoCategoria(
        categoriaDesdeMovimiento
            ? document.getElementById("tipo").value
            : "gasto"
    );

    botonCategoriaIngreso.disabled = false;
    botonCategoriaGasto.disabled = false;

    modalNuevaCategoria.hidden = false;

    nombreCategoria.focus();

}

function cerrarNuevaCategoria() {

    modalNuevaCategoria.hidden = true;

    nombreCategoria.value = "";

    botonCategoriaIngreso.disabled = false;
    botonCategoriaGasto.disabled = false;

    if (categoriaDesdeMovimiento) {

        document.getElementById(
            "anadir-categoria-movimiento"
        ).focus();

    } else {

        botonAbrirNuevaCategoria.focus();

    }

    categoriaDesdeMovimiento = false;

}

botonAbrirNuevaCategoria.addEventListener(
    "click", abrirNuevaCategoria
);
document.getElementById(
    "anadir-categoria-movimiento"
).addEventListener("click", function () {

    cerrarBuscadorCategorias();

    abrirNuevaCategoria(true);

});

document.getElementById("cerrar-nueva-categoria")
    .addEventListener("click", cerrarNuevaCategoria);

document.getElementById("cancelar-nueva-categoria")
    .addEventListener("click", cerrarNuevaCategoria);

modalNuevaCategoria.addEventListener("click", function (evento) {

    if (evento.target === modalNuevaCategoria) {
        cerrarNuevaCategoria();
    }

});

document.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape" && !modalNuevaCategoria.hidden) {
        cerrarNuevaCategoria();
    }

});

/* CATEGORÍAS PERSONALIZADAS */


let tipoNuevaCategoria = "gasto";

const botonCategoriaIngreso =
    document.getElementById("categoria-ingreso");

const botonCategoriaGasto =
    document.getElementById("categoria-gasto");

function seleccionarTipoCategoria(tipo) {

    tipoNuevaCategoria = tipo;

    botonCategoriaIngreso.classList.toggle(
        "activo", tipo === "ingreso"
    );

    botonCategoriaGasto.classList.toggle(
        "activo", tipo === "gasto"
    );

    botonCategoriaIngreso.setAttribute(
        "aria-pressed", tipo === "ingreso"
    );

    botonCategoriaGasto.setAttribute(
        "aria-pressed", tipo === "gasto"
    );
}

botonCategoriaIngreso.addEventListener("click", () => {
    seleccionarTipoCategoria("ingreso");
});

botonCategoriaGasto.addEventListener("click", () => {
    seleccionarTipoCategoria("gasto");
});


const nombreCategoria = document.getElementById("nombre-categoria");
const botonAgregarCategoria = document.getElementById("agregar-categoria");
const listaCategorias = document.getElementById("lista-categorias");

let categoriasPersonalizadas = JSON.parse(
    localStorage.getItem("categoriasPersonalizadas") || "[]"
);

/* ADAPTAR CATEGORÍAS ANTIGUAS */

function adaptarCategorias(categorias) {

    return categorias.flatMap(categoria => {

        if (typeof categoria !== "string") {
            return [categoria];
        }

        const tipos = [...new Set(
            movimientos
                .filter(m => m.categoria === categoria)
                .map(m => m.tipo)
        )];

        if (tipos.length === 0) {

            const tipo = categoria.toLowerCase() === "inversion" ||
                categoria.toLowerCase() === "inversión"
                ? "ingreso"
                : "gasto";

            tipos.push(tipo);
        }

        return tipos.map(tipo => ({
            nombre: categoria,
            tipo: tipo
        }));

    });
}



categoriasPersonalizadas = adaptarCategorias(categoriasPersonalizadas);

function guardarCategorias(nuevasCategorias) {
    try {
        localStorage.setItem(
            "categoriasPersonalizadas",
            JSON.stringify(nuevasCategorias)
        );
    } catch (error) {
        console.error("Error al guardar categorías:", error);
        mostrarNotificacion("No se pudieron guardar las categorías.", "error");
        return false;
    }
    categoriasPersonalizadas = nuevasCategorias;
    return true;
}

function obtenerCategorias(tipo) {

    const base = tipo === "ingreso"
        ? categoriasIngresos
        : categoriasGastos;

    return [...new Set([
        ...base,
        ...categoriasPersonalizadas
            .filter(c => c.tipo === tipo)
            .map(c => c.nombre),
        ...movimientos
            .filter(m => m.tipo === tipo)
            .map(m => m.categoria)
    ])];
}

function mostrarCategorias() {

    listaCategorias.innerHTML = "";
    document.getElementById("total-categorias-ingresos")
        .textContent = obtenerCategorias("ingreso").length;

    document.getElementById("total-categorias-gastos")
        .textContent = obtenerCategorias("gasto").length;

    ["ingreso", "gasto"].forEach(tipo => {

        const grupo = document.createElement("section");
        grupo.className = "grupo-categorias " + tipo;

        const titulo = document.createElement("h4");

        titulo.textContent = tipo === "ingreso"
            ? "Categorías de ingresos"
            : "Categorías de gastos";

        grupo.appendChild(titulo);

        const predeterminadas = tipo === "ingreso"
            ? categoriasIngresos
            : categoriasGastos;

        obtenerCategorias(tipo).forEach(nombreCategoriaActual => {

            const indice = categoriasPersonalizadas.findIndex(c =>
                c.nombre === nombreCategoriaActual &&
                c.tipo === tipo
            );

            const esPredeterminada =
                predeterminadas.includes(nombreCategoriaActual);

            const elemento = document.createElement("div");
            elemento.className = "categoria-item";

            const icono = document.createElement("div");
            icono.className = "icono-categoria";
            icono.innerHTML = '<i data-lucide="tag"></i>';

            const informacion = document.createElement("div");
            informacion.className = "informacion-categoria";

            const nombre = document.createElement("strong");
            nombre.textContent = nombreCategoriaActual;

            const etiqueta = document.createElement("small");

            etiqueta.textContent = esPredeterminada
                ? "Predeterminada"
                : indice !== -1
                    ? "Personalizada"
                    : "Categoría del historial";

            informacion.append(nombre, etiqueta);

            const acciones = document.createElement("div");
            acciones.className = "acciones-categoria";

            if (!esPredeterminada && indice !== -1) {

                const editar = document.createElement("button");

                editar.type = "button";
                editar.innerHTML = '<i data-lucide="pencil"></i>';
                editar.className =
                    "editar-categoria boton-base boton-compacto boton-accion-editar";

                editar.setAttribute("aria-label", "Editar " + nombreCategoriaActual);
                editar.title = "Editar categoría";

                editar.onclick = () => editarCategoria(indice);

                const eliminar = document.createElement("button");

                eliminar.type = "button";
                eliminar.innerHTML = '<i data-lucide="trash-2"></i>';
                eliminar.className =
                    "eliminar-categoria boton-base boton-compacto boton-accion-eliminar";

                eliminar.setAttribute("aria-label", "Eliminar " + nombreCategoriaActual);
                eliminar.title = "Eliminar categoría";

                eliminar.onclick = () => eliminarCategoria(indice);

                acciones.append(editar, eliminar);

            } else {

                const bloqueo = document.createElement("span");
                bloqueo.className = "categoria-protegida";
                bloqueo.innerHTML = '<i data-lucide="lock"></i>';
                bloqueo.title = "Categoría protegida";

                acciones.appendChild(bloqueo);

            }

            elemento.append(icono, informacion, acciones);

            grupo.appendChild(elemento);

        });

        listaCategorias.appendChild(grupo);

    });

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

}

function actualizarSelectorCategorias() {

    const selector = document.getElementById("categoria");
    const tipo = document.getElementById("tipo").value;
    const seleccionada = selector.value;
    const categorias = obtenerCategorias(tipo);

    selector.innerHTML = "";

    categorias.forEach(nombre => {

        const opcion = document.createElement("option");

        opcion.value = nombre;
        opcion.textContent = nombre;

        selector.appendChild(opcion);

    });

    if (categorias.includes(seleccionada)) {
        selector.value = seleccionada;
    }

    sincronizarBuscadorCategorias();

    document.querySelectorAll(
        "#formulario .opcion-tipo"
    ).forEach(boton => {

        const activo = boton.dataset.tipo === tipo;

        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));

    });

}

function actualizarFiltroCategorias() {

    const filtro = document.getElementById("filtro-categoria");
    const tipo = document.getElementById("filtro-tipo").value;
    const anterior = filtro.value;

    const ordenarCategorias = (tipoCategoria) => {
        const ultima = tipoCategoria === "ingreso"
            ? "Otros ingresos"
            : "Otros gastos";

        return [...obtenerCategorias(tipoCategoria)]
            .sort((a, b) => {
                return Number(a === ultima) -
                    Number(b === ultima);
            });
    };

    const categorias = tipo === "todos"
        ? [...new Set([
            ...ordenarCategorias("ingreso"),
            ...ordenarCategorias("gasto")
        ])]
        : ordenarCategorias(tipo);

    filtro.innerHTML =
        '<option value="todas">Todas las categorías</option>';

    categorias.forEach(nombre => {
        const opcion = document.createElement("option");
        opcion.value = nombre;
        opcion.textContent = nombre;
        filtro.appendChild(opcion);
    });

    filtro.value = categorias.includes(anterior)
        ? anterior : "todas";
}

botonAgregarCategoria.addEventListener("click", function () {

    const texto = nombreCategoria.value.trim();


    if (!esTextoValido(texto, 30)) {

        mostrarNotificacion(
            "Introduce un nombre de categoría de entre 1 y 30 caracteres.",
            "error"
        );

        return;
    }


    if (!esTipoMovimientoValido(tipoNuevaCategoria)) {

        mostrarNotificacion(
            "Selecciona un tipo de categoría válido.",
            "error"
        );

        return;
    }

    const nombre = texto.charAt(0).toUpperCase()
        + texto.slice(1).toLowerCase();

    const existe = obtenerCategorias(tipoNuevaCategoria)
        .some(c => c.toLowerCase() === nombre.toLowerCase());

    if (existe) {
        mostrarNotificacion("Esta categoría ya existe.", "error");
        return;
    }

    const nuevasCategorias = [...categoriasPersonalizadas, {
        nombre: nombre,
        tipo: tipoNuevaCategoria
    }];

    if (!guardarCategorias(nuevasCategorias)) return;
    mostrarCategorias();

    if (categoriaDesdeMovimiento) {
        document.getElementById("tipo").value = tipoNuevaCategoria;
    }

    actualizarSelectorCategorias();
    actualizarFiltroCategorias();

    if (categoriaDesdeMovimiento) {
        document.getElementById("categoria").value = nombre;
        sincronizarBuscadorCategorias();
    }

    nombreCategoria.value = "";
    cerrarNuevaCategoria();
    mostrarNotificacion("Categoría añadida correctamente");
});

async function editarCategoria(indice) {

    if (
        !Number.isInteger(indice) ||
        indice < 0 ||
        indice >= categoriasPersonalizadas.length
    ) {

        mostrarNotificacion(
            "No se encontró la categoría.",
            "error"
        );

        return;
    }

    if (!formularioRecurrente.hidden) {
        mostrarNotificacion(
            "Termina o cancela el formulario recurrente primero.",
            "error"
        );
        return;
    }

    if (indiceEdicion !== null) {
        mostrarNotificacion("Termina de editar el movimiento.", "error");
        return;
    }

    const categoria = categoriasPersonalizadas[indice];

    const nombreAnterior = categoria.nombre;

    const respuesta = await abrirModalUniversal({
        titulo: "Editar categoría",
        mensaje: "Introduce el nuevo nombre de la categoría.",
        tipo: "editar",
        textoConfirmar: "Guardar cambios",
        valor: categoria.nombre
    });

    if (respuesta === null) return;

    if (
        categoriasPersonalizadas[indice] !== categoria ||
        categoria.nombre !== nombreAnterior ||
        indiceEdicion !== null ||
        !formularioRecurrente.hidden
    ) {
        mostrarNotificacion(
            "No se puede editar la categoría en este momento.",
            "error"
        );
        return;
    }

    const texto = respuesta.trim();


    if (!esTextoValido(texto, 30)) {

        mostrarNotificacion(
            "Introduce un nombre de categoría de entre 1 y 30 caracteres.",
            "error"
        );

        return;
    }


    const nuevoNombre = texto.charAt(0).toUpperCase()
        + texto.slice(1).toLowerCase();

    const existe = obtenerCategorias(categoria.tipo)
        .some(c => c !== categoria.nombre &&
            c.toLowerCase() === nuevoNombre.toLowerCase());

    if (existe) {
        mostrarNotificacion("Esta categoría ya existe.", "error");
        return;
    }
    if (
        categoria.tipo === "gasto" &&
        presupuestosCategorias.some(
            p => p.categoria === categoria.nombre
        ) &&
        presupuestosCategorias.some(
            p => p.categoria !== categoria.nombre &&
                p.categoria.toLowerCase() === nuevoNombre.toLowerCase()
        )
    ) {
        mostrarNotificacion(
            "Ya existe un presupuesto con ese nombre.",
            "error"
        );
        return;
    }
        const nuevosMovimientos = movimientos.map(m =>
        m.categoria === categoria.nombre &&
        m.tipo === categoria.tipo
            ? { ...m, categoria: nuevoNombre }
            : m
    );

    const nuevosPresupuestos = presupuestosCategorias.map(p =>
        categoria.tipo === "gasto" &&
        p.categoria === categoria.nombre
            ? { ...p, categoria: nuevoNombre }
            : p
    );

    const nuevosRecurrentes = movimientosRecurrentes.map(m =>
        m.categoria === categoria.nombre &&
        m.tipo === categoria.tipo
            ? { ...m, categoria: nuevoNombre }
            : m
    );

    const nuevasCategorias = categoriasPersonalizadas.map(c =>
        c === categoria
            ? { ...c, nombre: nuevoNombre }
            : c
    );

    const cambios = {
        movimientos: JSON.stringify(nuevosMovimientos),
        presupuestosCategorias: JSON.stringify(nuevosPresupuestos),
        movimientosRecurrentes: JSON.stringify(nuevosRecurrentes),
        categoriasPersonalizadas: JSON.stringify(nuevasCategorias)
    };

    const respaldo = {};
    const clavesGuardadas = [];
    let recuperacionCorrecta = true;

    try {
        for (const clave of Object.keys(cambios)) {
            respaldo[clave] = localStorage.getItem(clave);
        }

        for (const clave of Object.keys(cambios)) {
            localStorage.setItem(clave, cambios[clave]);
            clavesGuardadas.push(clave);
        }

    } catch (error) {
        console.error("Error al renombrar categoría:", error);

        for (const clave of clavesGuardadas.reverse()) {
            try {
                if (respaldo[clave] === null) {
                    localStorage.removeItem(clave);
                } else {
                    localStorage.setItem(clave, respaldo[clave]);
                }
            } catch (errorRecuperacion) {
                recuperacionCorrecta = false;
                console.error(errorRecuperacion);
            }
        }

        mostrarNotificacion(
            recuperacionCorrecta
                ? "No se pudo actualizar la categoría. Se mantienen los datos anteriores."
                : "Error de almacenamiento. Revisa tu copia de seguridad.",
            "error"
        );

        return;
    }

    movimientos = nuevosMovimientos;
    presupuestosCategorias = nuevosPresupuestos;
    movimientosRecurrentes = nuevosRecurrentes;
    categoriasPersonalizadas = nuevasCategorias;

    mostrarCategorias();
    actualizarSelectorCategorias();
    actualizarFiltroCategorias();
    actualizarResumen();
    mostrarMovimientos();
    mostrarMovimientosRecurrentes();

    mostrarNotificacion("Categoría actualizada correctamente");
}

async function eliminarCategoria(indice) {

    if (
        !Number.isInteger(indice) ||
        indice < 0 ||
        indice >= categoriasPersonalizadas.length
    ) {

        mostrarNotificacion(
            "No se encontró la categoría.",
            "error"
        );

        return;
    }

    if (!formularioRecurrente.hidden) {
        mostrarNotificacion(
            "Termina o cancela el formulario recurrente primero.",
            "error"
        );
        return;
    }

    const categoria = categoriasPersonalizadas[indice];

    /* PROTEGER CATEGORÍAS DE MOVIMIENTOS RECURRENTES */

    const enUsoRecurrente = movimientosRecurrentes.some(m =>
        m.categoria === categoria.nombre &&
        m.tipo === categoria.tipo
    );

    if (enUsoRecurrente) {
        mostrarNotificacion(
            "Esta categoría tiene movimientos recurrentes asociados.",
            "error"
        );
        return;
    }
    if (
        categoria.tipo === "gasto" &&
        presupuestosCategorias.some(
            p => p.categoria === categoria.nombre
        )
    ) {
        mostrarNotificacion(
            "Primero debes eliminar el presupuesto de esta categoría.",
            "error"
        );
        return;
    }

    const enUso = movimientos.some(m =>
        m.categoria === categoria.nombre &&
        m.tipo === categoria.tipo
    );

    if (enUso) {
        mostrarNotificacion(
            "Esta categoría tiene movimientos asociados.",
            "error"
        );
        return;
    }

    const confirmado = await abrirModalUniversal({
        titulo: "Eliminar categoría",
        mensaje: "¿Quieres eliminar la categoría \"" +
            categoria.nombre +
            "\"? Esta acción no se puede deshacer.",
        tipo: "eliminar",
        textoConfirmar: "Eliminar"
    });

    if (confirmado !== true) {
        return;
    }

    if (
        categoriasPersonalizadas[indice] !== categoria ||
        movimientos.some(m =>
            m.categoria === categoria.nombre &&
            m.tipo === categoria.tipo
        ) ||
        movimientosRecurrentes.some(m =>
            m.categoria === categoria.nombre &&
            m.tipo === categoria.tipo
        ) ||
        (
            categoria.tipo === "gasto" &&
            presupuestosCategorias.some(
                p => p.categoria === categoria.nombre
            )
        )
    ) {
        mostrarNotificacion(
            "La categoría ha cambiado o está en uso.",
            "error"
        );
        return;
    }

    const nuevasCategorias = categoriasPersonalizadas.filter((_, i) => i !== indice);

    if (!guardarCategorias(nuevasCategorias)) return;
    mostrarCategorias();
    actualizarSelectorCategorias();
    actualizarFiltroCategorias();
    mostrarMovimientos();

    mostrarNotificacion("Categoría eliminada correctamente");
}

document.getElementById("tipo")
    .addEventListener("change", actualizarSelectorCategorias);

document.getElementById("filtro-tipo")
    .addEventListener("change", function () {
        actualizarFiltroCategorias();
        mostrarMovimientos();
    });

mostrarCategorias();
actualizarSelectorCategorias();
actualizarFiltroCategorias();

/* ==========================================
   NAVEGACIÓN PRINCIPAL
========================================== */

/* MICONTROL 2.0 - NAVEGACIÓN */

function mostrarPantalla(pantalla) {
    document.body.dataset.pantalla = pantalla;

    const navegacion = {
        inicio: "nav-resumen",
        movimientos: "nav-movimientos",
        agregar: "nav-registrar",
        presupuestos: "nav-presupuestos",
        recurrentes: "nav-recurrentes",
        metas: "nav-metas",
        categorias: "nav-categorias",
        estadisticas: "nav-estadisticas",
        informes: "nav-informes",
        configuracion: "nav-configuracion"
    };

    document.querySelectorAll(".navegacion-lateral button")
        .forEach(boton => {
            const activo = boton.id === navegacion[pantalla];

            boton.classList.toggle("activo", activo);

            if (activo) {
                boton.setAttribute("aria-current", "page");
            } else {
                boton.removeAttribute("aria-current");
            }
        });

    const secciones = {
        inicio: [
            ".contenedor > h2",
            ".tarjetas",
            ".actividad-reciente",

            ...(window.innerWidth <= 767 ? [
                ".presupuesto"
            ] : [])
        ],

        movimientos: [".movimientos"],

        agregar: [".formulario"],

        presupuestos: [
            ".presupuesto",
            ".presupuestos-categorias"
        ],

        recurrentes: [".movimientos-recurrentes"],

        estadisticas: [".graficos"],

        metas: [".metas-ahorro"],

        categorias: [".pantalla-categorias"],

        informes: [".informes-financieros"],

        mas: [".menu-mas"]
    };

    cerrarConfiguracion();

    if (pantalla === "configuracion") {

        Object.values(secciones).flat().forEach(selector => {
            const elemento = document.querySelector(selector);

            if (elemento) {
                elemento.style.display = "none";
            }
        });

        abrirConfiguracion();

        document.querySelectorAll(".nav-movil").forEach(boton => {
            boton.classList.toggle(
                "activo",
                boton.dataset.pantalla === "configuracion"
            );
        });

        window.scrollTo(0, 0);

        return;
    }

    Object.values(secciones).flat().forEach(selector => {

        const elemento = document.querySelector(selector);

        if (elemento) {
            elemento.style.display = "none";
        }

    });

    secciones[pantalla].forEach(selector => {

        const elemento = document.querySelector(selector);

        if (elemento) {

            elemento.style.display = "";

            elemento.classList.remove("mc-animar-pantalla");

            void elemento.offsetWidth;

            elemento.classList.add("mc-animar-pantalla");

        }

    });

    if (pantalla === "estadisticas" && window.innerWidth <= 767) {
        volverMenuEstadisticas();
    }
    if (pantalla === "categorias") {
        mostrarCategorias();
    }

    document.querySelectorAll(".nav-movil").forEach(boton => {
        boton.classList.toggle(
            "activo",
            boton.dataset.pantalla === (
                ["metas", "informes", "categorias", "presupuestos", "recurrentes"].includes(pantalla)
                    ? "mas"
                    : pantalla
            )
        );
    });

    window.scrollTo(0, 0);
}

document.querySelectorAll(".nav-movil").forEach(boton => {

    boton.addEventListener("click", () => {
        mostrarPantalla(boton.dataset.pantalla);
    });

});

const vistaMovil = window.matchMedia("(max-width: 767px)");


function adaptarPantalla() {
    cerrarMenu();
    mostrarPantalla("inicio");
}


vistaMovil.addEventListener("change", adaptarPantalla);

adaptarPantalla();

/* ==========================================
   ACTIVIDAD RECIENTE Y AJUSTES
========================================== */

/* MICONTROL 2.0 - MOVIMIENTOS RECIENTES */

function mostrarRecientes() {

    const lista = document.getElementById("lista-recientes");

    lista.innerHTML = "";

    const recientes = movimientos
        .map((movimiento, indice) => ({ movimiento, indice }))
        .sort((a, b) => {

            const obtenerFechaHora = (m) => {
                const fecha = (m.fecha || "")
                    .split("/")
                    .reverse()
                    .map(p => p.padStart(2, "0"))
                    .join("-");

                return fecha + "T" + (m.hora || "00:00");
            };

            return obtenerFechaHora(b.movimiento)
                .localeCompare(obtenerFechaHora(a.movimiento))
                || b.indice - a.indice;
        })
        .slice(0, 5)
        .map(item => item.movimiento);

    if (recientes.length === 0) {

        lista.appendChild(crearEstadoVacio({
            icono: "clock",
            titulo: "Sin actividad reciente",
            descripcion: "Tus últimos ingresos y gastos aparecerán aquí.",
            textoBoton: "Registrar movimiento",
            accion: () => mostrarPantalla("agregar")
        }));

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }

        return;
    }

    recientes.forEach(movimiento => {

        const fila = document.createElement("div");
        fila.className = "movimiento-reciente";

        const icono = document.createElement("span");
        icono.className = "icono-reciente icono-movimiento";

        icono.dataset.categoria = movimiento.categoria
            .trim()
            .toLowerCase();

        icono.dataset.tipo = movimiento.tipo;
        const iconos = {
            "alimentación": "shopping-cart",
            "transporte": "bus",
            "estudios": "graduation-cap",
            "educación": "graduation-cap",
            "ocio": "gamepad-2",
            "compras": "shopping-bag",
            "salud": "heart-pulse",
            "vivienda": "house",
            "internet": "wifi",
            "otros gastos": "tag",
            "otros": "tag"
        };

        const nombreIcono = movimiento.tipo === "ingreso"
            ? "wallet"
            : iconos[movimiento.categoria.toLowerCase()] || "tag";

        const elementoIcono = document.createElement("i");
        elementoIcono.setAttribute("data-lucide", typeof nombreIcono === "string" ? nombreIcono : "tag");
        icono.replaceChildren(elementoIcono);

        const informacion = document.createElement("div");
        informacion.className = "informacion-reciente";

        const nombre = document.createElement("h4");
        nombre.textContent = movimiento.descripcion;

        const categoria = document.createElement("p");
        categoria.textContent = movimiento.categoria;

        const mismaCategoria =
            movimiento.descripcion.trim().toLowerCase() ===
            movimiento.categoria.trim().toLowerCase();

        informacion.appendChild(nombre);

        if (!mismaCategoria) {
            informacion.appendChild(categoria);
        }

        const importe = document.createElement("span");

        importe.className =
            "importe-reciente " + movimiento.tipo;

        const signo =
            movimiento.tipo === "ingreso" ? "+" : "−";

        importe.textContent = signo +
            formatearMoneda(Number(movimiento.cantidad));

        const derecha = document.createElement("div");
        derecha.className = "derecha-reciente";

        const fechaReciente = document.createElement("small");
        fechaReciente.className = "fecha-reciente";

        const partes = (movimiento.fecha || "").split("/");

        if (partes.length === 3) {

            const fecha = new Date(
                Number(partes[2]),
                Number(partes[1]) - 1,
                Number(partes[0])
            );

            const hoy = new Date();

            if (fecha.toDateString() === hoy.toDateString()) {

                fechaReciente.textContent = "Hoy";

            } else {

                fechaReciente.textContent =
                    fecha.toLocaleDateString("es-ES", {
                        day: "numeric",
                        month: "short",
                        ...(fecha.getFullYear() !== hoy.getFullYear()
                            ? { year: "numeric" }
                            : {})
                    });
            }
        }

        derecha.append(importe, fechaReciente);

        fila.append(icono, informacion, derecha);

        lista.appendChild(fila);

    });

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }


}

document.getElementById("ver-historial")
    .addEventListener("click", () => {
        mostrarPantalla("movimientos");
    });

mostrarRecientes();

/* MICONTROL 2.0 - ICONOS */

if (typeof lucide !== "undefined") {
    lucide.createIcons();
}

/* MICONTROL 2.0 - EDITAR PRESUPUESTO */

const ajustePresupuesto =
    document.getElementById("ajuste-presupuesto");

const guardarAjustePresupuesto =
    document.getElementById("guardar-ajuste-presupuesto");

ajustePresupuesto.value = presupuesto || "";

guardarAjustePresupuesto.addEventListener("click", () => {

    const nuevoPresupuesto = Number(ajustePresupuesto.value);


    if (!esCantidadOperacionValida(nuevoPresupuesto, 1)) {

    mostrarNotificacion(
        "Introduce un presupuesto entre 1 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}

    document.getElementById("limite-presupuesto").value =
        nuevoPresupuesto;

    document.getElementById("guardar-presupuesto").click();

    ajustePresupuesto.value = presupuesto || "";

    mostrarApartadoAjustes("principal");

});

document.getElementById("guardar-presupuesto")
    .addEventListener("click", () => {
        ajustePresupuesto.value = presupuesto || "";
    });

/* MICONTROL 2.0 - NAVEGACIÓN DE AJUSTES */

const panelAjustes =
    document.querySelector(".panel-configuracion");

const volverAjustes =
    document.getElementById("volver-ajustes");

const bloquePresupuesto =
    document.querySelector(".ajustes-presupuesto");

function mostrarApartadoAjustes(apartado) {

    const elementos = Array.from(panelAjustes.children);

    elementos.forEach(elemento => {
        elemento.hidden = false;
    });

    volverAjustes.hidden = true;

    if (window.innerWidth > 767) {
        return;
    }

    if (apartado === "principal") {

        bloquePresupuesto.hidden = true;

    } else {

        elementos.forEach(elemento => {
            elemento.hidden = true;
        });

        volverAjustes.hidden = false;

        if (apartado === "presupuesto") {
            bloquePresupuesto.hidden = false;
        }

    }

    window.scrollTo(0, 0);
}

document.getElementById("abrir-ajuste-presupuesto")
    .addEventListener("click", () => {
        mostrarApartadoAjustes("presupuesto");
    });

volverAjustes.addEventListener("click", () => {
    mostrarApartadoAjustes("principal");
});

document.querySelectorAll(".nav-movil").forEach(boton => {
    boton.addEventListener("click", () => {
        mostrarApartadoAjustes("principal");
    });
});

window.addEventListener("resize", () => {
    mostrarApartadoAjustes("principal");
});

mostrarApartadoAjustes("principal");

/* MICONTROL 2.0 - PRESUPUESTO ACTUAL EN AJUSTES */

function actualizarPresupuestoAjustes() {

    document.getElementById(
        "presupuesto-actual-ajustes"
    ).textContent = formatearMoneda(presupuesto);

}

document.getElementById("guardar-presupuesto")
    .addEventListener("click", actualizarPresupuestoAjustes);

document.getElementById("ajuste-moneda")
    .addEventListener("change", actualizarPresupuestoAjustes);

actualizarPresupuestoAjustes();

/* MICONTROL 2.0 - ICONOS DE ALMACENAMIENTO */

document.getElementById("crear-copia").innerHTML = `
    <i data-lucide="download"></i>
    <span>Crear copia de seguridad</span>
    <i data-lucide="chevron-right"></i>
`;

document.getElementById("importar-copia").innerHTML = `
    <i data-lucide="upload"></i>
    <span>Importar copia de seguridad</span>
    <i data-lucide="chevron-right"></i>
`;

if (typeof lucide !== "undefined") {
    lucide.createIcons();
}

/* MICONTROL 2.0 - EXPORTAR DESDE AJUSTES */

document.getElementById("exportar-ajustes")
    .addEventListener("click", () => {
        document.getElementById("exportar-excel").click();
    });

/* MICONTROL 2.0 - CIERRE ANIMADO DE VENTANAS */

function cerrarVentanaAnimada(fondo, selector) {

    if (fondo.hidden || fondo.inert) return;

    const ventana = fondo.querySelector(selector);

    if (
        !ventana ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        fondo.hidden = true;
        return;
    }

    fondo.inert = true;

    const animacion = ventana.animate(
        [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(0.96)" }
        ],
        {
            duration: 200,
            easing: "ease-in",
            fill: "forwards"
        }
    );

    function finalizar() {
        fondo.hidden = true;
        fondo.inert = false;
        animacion.cancel();
    }

    animacion.finished.then(finalizar, finalizar);
}

/* ==========================================
   VENTANAS Y NOTIFICACIONES
========================================== */

/* VENTANA PERSONALIZADA DE ELIMINACIÓN */

const modalEliminar = document.getElementById("modal-eliminar");

let indiceEliminar = null;
let movimientoAEliminar = null;

function abrirModalEliminar(indice) {
    if (!movimientos[indice] || !modalEliminar.hidden) return;
    movimientoAEliminar = movimientos[indice];
    indiceEliminar = indice;
    modalEliminar.hidden = false;

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    document.getElementById("cancelar-eliminar").focus();
}

function cerrarModalEliminar() {

    indiceEliminar = null;
    movimientoAEliminar = null;

    cerrarVentanaAnimada(
        modalEliminar,
        ".modal-eliminar-contenido"
    );

}

document.getElementById("cancelar-eliminar")
    .addEventListener("click", cerrarModalEliminar);

document.getElementById("confirmar-eliminar")
    .addEventListener("click", function () {

        if (indiceEliminar === null || modalEliminar.hidden || modalEliminar.inert) return;
        if (movimientos[indiceEliminar] !== movimientoAEliminar) { cerrarModalEliminar(); return; }

        const nuevosMovimientos = [...movimientos];

nuevosMovimientos.splice(indiceEliminar, 1);

try {
    localStorage.setItem(
        "movimientos",
        JSON.stringify(nuevosMovimientos)
    );
} catch (error) {
    console.error("Error al eliminar movimiento:", error);

    cerrarModalEliminar();

    mostrarNotificacion(
        "No se pudo eliminar el movimiento. Tus datos se mantienen.",
        "error"
    );

    return;
}

movimientos = nuevosMovimientos;

        cerrarModalEliminar();
        actualizarResumen();
        mostrarMovimientos();
        mostrarNotificacion("Movimiento eliminado correctamente");
    });

modalEliminar.addEventListener("click", function (evento) {

    if (evento.target === modalEliminar) {
        cerrarModalEliminar();
    }
});

document.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape" && !modalEliminar.hidden) {
        cerrarModalEliminar();
    }
});

/* SISTEMA DE NOTIFICACIONES */

function mostrarNotificacion(mensaje, tipo = "exito") {

    const contenedor =
        document.getElementById("notificaciones");

    const tipos = {
        exito: {
            titulo: "Operación realizada",
            icono: "check-circle"
        },
        error: {
            titulo: "Error",
            icono: "alert-circle"
        },
        info: {
            titulo: "Información",
            icono: "info"
        },
        advertencia: {
            titulo: "Advertencia",
            icono: "alert-triangle"
        }
    };

    if (!Object.hasOwn(tipos, tipo)) {
        tipo = "info";
    }

    const datos = tipos[tipo];

    const notificacion = document.createElement("div");

    notificacion.className = "notificacion " + tipo;

    notificacion.setAttribute(
        "role",
        tipo === "error" ? "alert" : "status"
    );

    const elementoIcono = document.createElement("i");

    elementoIcono.setAttribute(
        "data-lucide",
        datos.icono
    );

    const contenido = document.createElement("div");

    contenido.className = "contenido-notificacion";

    const titulo = document.createElement("strong");

    titulo.textContent = datos.titulo;

    const texto = document.createElement("span");

    texto.textContent = mensaje;

    contenido.append(titulo, texto);

    const cerrar = document.createElement("button");

    cerrar.type = "button";

    cerrar.className = "cerrar-notificacion";

    cerrar.setAttribute(
        "aria-label",
        "Cerrar notificación"
    );

    cerrar.innerHTML = '<i data-lucide="x"></i>';

    const barra = document.createElement("div");

    barra.className = "progreso-notificacion";

    barra.setAttribute("aria-hidden", "true");

    notificacion.append(
        elementoIcono,
        contenido,
        cerrar,
        barra
    );

    contenedor.appendChild(notificacion);

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    const duracion = tipo === "error" ? 8000 : 5000;

    notificacion.style.setProperty(
        "--duracion-notificacion",
        duracion + "ms"
    );

    const temporizador = setTimeout(
        cerrarNotificacion,
        duracion
    );

    function cerrarNotificacion() {

        clearTimeout(temporizador);

        notificacion.remove();

    }

    cerrar.addEventListener(
        "click",
        cerrarNotificacion
    );

}

/* RECUPERAR NOTIFICACIONES PENDIENTES */

const notificacionPendiente =
    sessionStorage.getItem("notificacionPendiente");

if (notificacionPendiente) {

    sessionStorage.removeItem("notificacionPendiente");

    mostrarNotificacion(notificacionPendiente);
}

/* CONFIRMACIÓN PERSONALIZADA DE RESTAURACIÓN */

function confirmarRestauracion() {

    return new Promise(resolve => {

        const modal = document.getElementById("modal-restaurar");

        modal.hidden = false;

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }

        function cerrar(resultado) {

            if (modal.hidden || modal.inert) return;

            cerrarVentanaAnimada(
                modal,
                ".modal-eliminar-contenido"
            );

            resolve(resultado);
        }

        document.getElementById("cancelar-restaurar")
            .onclick = () => cerrar(false);

        document.getElementById("confirmar-restaurar")
            .onclick = () => cerrar(true);

        document.getElementById("cancelar-restaurar").focus();

    });

}


/* ==========================================
   SERVICE WORKER Y FECHA AUTOMÁTICA
========================================== */

/* ACTIVAR SERVICE WORKER DE MICONTROL */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", function () {

        navigator.serviceWorker.register("./sw.js")
            .then(function (registro) {
                console.log("Service Worker registrado correctamente");
            })
            .catch(function (error) {
                console.error("Error en Service Worker:", error);
            });

    });

}

/* FECHA Y HORA AUTOMÁTICAS */

function establecerFechaHoraActual() {
    const ahora = new Date();

    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");

    const horas = String(ahora.getHours()).padStart(2, "0");
    const minutos = String(ahora.getMinutes()).padStart(2, "0");

    document.getElementById("fecha-movimiento").value =
        `${anio}-${mes}-${dia}`;

    document.getElementById("hora-movimiento").value =
        `${horas}:${minutos}`;
}

establecerFechaHoraActual();

/* ==========================================
   PRESUPUESTOS POR CATEGORÍA
========================================== */

/* PRESUPUESTOS POR CATEGORÍA */

const formularioPresupuestoCategoria =
    document.getElementById("formulario-presupuesto-categoria");

const selectorCategoriaPresupuesto =
    document.getElementById("categoria-presupuesto");

document.getElementById("abrir-presupuesto-categoria")
    .addEventListener("click", function () {

        formularioPresupuestoCategoria.reset();

        selectorCategoriaPresupuesto.innerHTML = "";

        obtenerCategorias("gasto").forEach(categoria => {

            const opcion = document.createElement("option");

            opcion.value = categoria;
            opcion.textContent = categoria;

            selectorCategoriaPresupuesto.appendChild(opcion);
        });

        formularioPresupuestoCategoria.hidden = false;
    });

document.getElementById("cancelar-presupuesto-categoria")
    .addEventListener("click", function () {

        indiceEdicionPresupuestoCategoria = null;

        formularioPresupuestoCategoria.reset();
        formularioPresupuestoCategoria.hidden = true;

        selectorCategoriaPresupuesto.disabled = false;

        document.getElementById("titulo-presupuesto-categoria").textContent =
            "Nuevo presupuesto";

        document.getElementById("guardar-presupuesto-categoria").textContent =
            "Guardar presupuesto";
    });

/* ALMACENAMIENTO DE PRESUPUESTOS POR CATEGORÍA */

function guardarPresupuestosCategorias(
    nuevosPresupuestos = presupuestosCategorias
) {
    try {
        localStorage.setItem(
            "presupuestosCategorias",
            JSON.stringify(nuevosPresupuestos)
        );
    } catch (error) {
        console.error(
            "Error al guardar presupuestos por categoría:",
            error
        );

        mostrarNotificacion(
            "No se pudieron guardar los presupuestos.",
            "error"
        );

        throw error;
    }

    presupuestosCategorias = nuevosPresupuestos;
}

/* REGISTRAR PRESUPUESTO POR CATEGORÍA */

formularioPresupuestoCategoria.addEventListener(
    "submit", function (evento) {

        evento.preventDefault();

        const categoria = selectorCategoriaPresupuesto.value;

        const limite = Number(
            document.getElementById(
                "limite-presupuesto-categoria"
            ).value
        );


        if (!esCategoriaValida(categoria, "gasto")) {

            mostrarNotificacion(
                "Selecciona una categoría de gasto válida.",
                "error"
            );

            return;
        }

        if (!esCantidadOperacionValida(limite)) {

    mostrarNotificacion(
        "Introduce un presupuesto entre 0,01 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}

        if (indiceEdicionPresupuestoCategoria !== null) {

            const nuevosPresupuestos = presupuestosCategorias.map(
    (p, indice) =>
        indice === indiceEdicionPresupuestoCategoria
            ? { ...p, limite }
            : p
);

try {
    guardarPresupuestosCategorias(nuevosPresupuestos);
} catch (error) {
    return;
}

mostrarPresupuestosCategorias();

            indiceEdicionPresupuestoCategoria = null;

            formularioPresupuestoCategoria.reset();
            formularioPresupuestoCategoria.hidden = true;

            selectorCategoriaPresupuesto.disabled = false;

            document.getElementById("titulo-presupuesto-categoria").textContent =
                "Nuevo presupuesto";

            document.getElementById("guardar-presupuesto-categoria").textContent =
                "Guardar presupuesto";

            mostrarNotificacion("Presupuesto actualizado correctamente");

            return;
        }
        const existe = presupuestosCategorias.some(
            p => p.categoria === categoria
        );

        if (existe) {
            mostrarNotificacion(
                "Esta categoría ya tiene un presupuesto.",
                "error"
            );
            return;
        }

        const nuevosPresupuestos = [
    ...presupuestosCategorias,
    {
        categoria,
        limite
    }
];

try {
    guardarPresupuestosCategorias(nuevosPresupuestos);
} catch (error) {
    return;
}

mostrarPresupuestosCategorias();

        formularioPresupuestoCategoria.reset();
        formularioPresupuestoCategoria.hidden = true;

        mostrarNotificacion(
            "Presupuesto añadido correctamente"
        );
    }
);

/* CALCULAR GASTOS MENSUALES POR CATEGORÍA */

function calcularGastoCategoria(categoria) {

    const ahora = new Date();
    const mesActual = ahora.getMonth() + 1;
    const anioActual = ahora.getFullYear();

    return movimientos.filter(movimiento => {

        const partes = (movimiento.fecha || "").split("/");

        return movimiento.tipo === "gasto" &&
            movimiento.categoria === categoria &&
            Number(partes[1]) === mesActual &&
            Number(partes[2]) === anioActual;

    }).reduce((total, movimiento) => {

        return total + Number(movimiento.cantidad);

    }, 0);
}

/* MOSTRAR PRESUPUESTOS POR CATEGORÍA */

function mostrarPresupuestosCategorias() {

    const lista = document.getElementById(
        "lista-presupuestos-categorias"
    );

    lista.innerHTML = "";

    if (presupuestosCategorias.length === 0) {

        lista.appendChild(crearEstadoVacio({
            icono: "wallet",
            titulo: "Organiza tus presupuestos",
            descripcion: "Establece límites de gasto por categoría para controlar mejor tu dinero.",
            textoBoton: "Crear presupuesto",
            accion: () => {
                document.getElementById(
                    "abrir-presupuesto-categoria"
                ).click();
            }
        }));

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }

        return;
    }

    presupuestosCategorias.forEach((presupuesto, indice) => {

        const gastado = calcularGastoCategoria(
            presupuesto.categoria
        );

        const disponible = presupuesto.limite - gastado;

        const porcentaje =
            (gastado / presupuesto.limite) * 100;
        let colorBarra = "#22c55e";

        if (porcentaje >= 100) {
            colorBarra = "#ef4444";
        } else if (porcentaje >= 80) {
            colorBarra = "#f59e0b";
        }

        const tarjeta = document.createElement("div");

        tarjeta.className = "tarjeta-presupuesto-categoria";

        const titulo = document.createElement("h3");
        titulo.textContent = presupuesto.categoria;

        const cabecera = document.createElement("div");
        cabecera.className = "cabecera-tarjeta-presupuesto";

        const acciones = document.createElement("div");
        acciones.className = "acciones-presupuesto-categoria";

        const botonEditar = document.createElement("button");
        botonEditar.type = "button";
        botonEditar.className =
            "editar-presupuesto-categoria boton-base boton-compacto boton-accion-editar";
        botonEditar.innerHTML = '<i data-lucide="pencil"></i>';
        botonEditar.setAttribute("aria-label", "Editar presupuesto");

        const botonEliminar = document.createElement("button");
        botonEliminar.type = "button";
        botonEliminar.className =
            "eliminar-presupuesto-categoria boton-base boton-compacto boton-accion-eliminar";
        botonEliminar.innerHTML = '<i data-lucide="trash-2"></i>';
        botonEliminar.setAttribute("aria-label", "Eliminar presupuesto");

        botonEditar.addEventListener("click", function () {
            editarPresupuestoCategoria(indice);
        });
        botonEliminar.addEventListener("click", function () {
            eliminarPresupuestoCategoria(indice);
        });

        acciones.append(botonEditar, botonEliminar);
        cabecera.append(titulo, acciones);
        tarjeta.appendChild(cabecera);

        const importesCompletos = document.createElement("div");
        importesCompletos.className = "importes-presupuesto-completo";
        const gastadoTexto = document.createElement("p");
        gastadoTexto.textContent = `Gastado: ${formatearMoneda(gastado)}`;
        const limiteTexto = document.createElement("p");
        limiteTexto.textContent = `Límite: ${formatearMoneda(presupuesto.limite)}`;
        importesCompletos.append(gastadoTexto, limiteTexto);
        const importesCompactos = document.createElement("div");
        importesCompactos.className = "importes-presupuesto-compacto";
        const importesTexto = document.createElement("span");
        importesTexto.textContent = `${formatearMoneda(gastado)} / ${formatearMoneda(presupuesto.limite)}`;
        const porcentajeCompacto = document.createElement("span");
        porcentajeCompacto.textContent = `${porcentaje.toFixed(0)}%`;
        importesCompactos.append(importesTexto, porcentajeCompacto);
        const disponibleTexto = document.createElement("p");
        disponibleTexto.textContent = `Disponible: ${formatearMoneda(disponible)}`;
        const barra = document.createElement("div");
        barra.className = "barra-categoria";
        const progreso = document.createElement("div");
        progreso.className = "progreso-categoria";
        progreso.style.width = `${Math.min(porcentaje, 100)}%`;
        progreso.style.background = colorBarra;
        barra.appendChild(progreso);
        const utilizado = document.createElement("p");
        utilizado.textContent = `${porcentaje.toFixed(1)}% utilizado`;
        tarjeta.append(importesCompletos, importesCompactos, disponibleTexto, barra, utilizado);

        lista.appendChild(tarjeta);
    });
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }
}

mostrarPresupuestosCategorias();

function editarPresupuestoCategoria(indice) {

    const presupuesto = presupuestosCategorias[indice];

    indiceEdicionPresupuestoCategoria = indice;

    document.getElementById("abrir-presupuesto-categoria").click();

    selectorCategoriaPresupuesto.value = presupuesto.categoria;
    selectorCategoriaPresupuesto.disabled = true;

    document.getElementById("limite-presupuesto-categoria").value =
        presupuesto.limite;

    document.getElementById("titulo-presupuesto-categoria").textContent =
        "Editar presupuesto";

    document.getElementById("guardar-presupuesto-categoria").textContent =
        "Guardar cambios";

    formularioPresupuestoCategoria.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center"
    });
}

function eliminarPresupuestoCategoria(indice) {

    const presupuesto = presupuestosCategorias[indice];

    const modal = document.getElementById(
        "modal-eliminar-presupuesto"
    );

    document.getElementById(
        "mensaje-eliminar-presupuesto"
    ).textContent =
        "Se eliminará el presupuesto de " +
        presupuesto.categoria +
        ". Tus movimientos registrados no se verán afectados.";

    modal.hidden = false;

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    document.getElementById(
        "cancelar-eliminar-presupuesto"
    ).focus();

    document.getElementById("cancelar-eliminar-presupuesto"
    ).onclick = function () {

        cerrarVentanaAnimada(
            modal,
            ".ventana-eliminar-presupuesto"
        );

    };

    document.getElementById(
        "confirmar-eliminar-presupuesto"
    ).onclick = function () {
        if (modal.hidden || modal.inert) return;
        if (presupuestosCategorias[indice] !== presupuesto) { cerrarVentanaAnimada(modal, ".ventana-eliminar-presupuesto"); return; }

        document.getElementById(
            "cancelar-presupuesto-categoria"
        ).click();

        const nuevosPresupuestos = [...presupuestosCategorias];

nuevosPresupuestos.splice(indice, 1);

try {
    guardarPresupuestosCategorias(nuevosPresupuestos);
} catch (error) {
    return;
}

mostrarPresupuestosCategorias();

        cerrarVentanaAnimada(
            modal,
            ".ventana-eliminar-presupuesto"
        );

        mostrarNotificacion(
            "Presupuesto eliminado correctamente"
        );
    };
}

/* ==========================================
   MOVIMIENTOS RECURRENTES
========================================== */

/* FORMULARIO DE MOVIMIENTOS RECURRENTES */

const formularioRecurrente =
    document.getElementById("formulario-recurrente");

document.getElementById("abrir-recurrente")
    .addEventListener("click", function () {

        indiceEdicionRecurrente = null;

        formularioRecurrente.reset();

        document.getElementById("titulo-recurrente")
            .textContent = "Nuevo movimiento recurrente";

        document.getElementById("guardar-recurrente")
            .textContent = "Guardar movimiento recurrente";
        actualizarCategoriasRecurrentes();
        establecerFechaRecurrente();
        formularioRecurrente.hidden = false;

        formularioRecurrente.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start"
        });
    });

document.getElementById("cancelar-recurrente")
    .addEventListener("click", function () {

        indiceEdicionRecurrente = null;

        formularioRecurrente.reset();

        formularioRecurrente.hidden = true;
    });

/* CATEGORÍAS DE MOVIMIENTOS RECURRENTES */

function actualizarCategoriasRecurrentes() {

    const tipo = document.getElementById(
        "tipo-recurrente"
    ).value;

    const selector = document.getElementById(
        "categoria-recurrente"
    );

    selector.innerHTML = "";

    obtenerCategorias(tipo).forEach(categoria => {

        const opcion = document.createElement("option");

        opcion.value = categoria;
        opcion.textContent = categoria;

        selector.appendChild(opcion);
    });
}

document.getElementById("tipo-recurrente")
    .addEventListener("change", actualizarCategoriasRecurrentes);

/* FECHA AUTOMÁTICA DE MOVIMIENTOS RECURRENTES */

function establecerFechaRecurrente() {

    const ahora = new Date();

    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");

    document.getElementById("fecha-recurrente").value =
        `${anio}-${mes}-${dia}`;
}

/* GUARDAR MOVIMIENTOS RECURRENTES */

function guardarMovimientosRecurrentes(
    nuevosRecurrentes = movimientosRecurrentes
) {
    try {
        localStorage.setItem(
            "movimientosRecurrentes",
            JSON.stringify(nuevosRecurrentes)
        );
    } catch (error) {
        console.error(
            "Error al guardar movimientos recurrentes:",
            error
        );

        mostrarNotificacion(
            "No se pudieron guardar los movimientos recurrentes.",
            "error"
        );

        throw error;
    }

    movimientosRecurrentes = nuevosRecurrentes;
}

formularioRecurrente.addEventListener("submit", function (evento) {

    evento.preventDefault();

    const descripcion = document.getElementById(
        "descripcion-recurrente"
    ).value.trim();

    const cantidad = Number(document.getElementById(
        "cantidad-recurrente"
    ).value);

    const tipo = document.getElementById("tipo-recurrente").value;

    const categoria = document.getElementById("categoria-recurrente").value;

    const frecuencia = document.getElementById("frecuencia-recurrente").value;

    const fechaInicio = document.getElementById("fecha-recurrente").value;

    if (!esTextoValido(descripcion, 100)) {

        mostrarNotificacion(
            "Introduce una descripción de entre 1 y 100 caracteres.",
            "error"
        );

        return;
    }


    if (!esCantidadOperacionValida(cantidad)) {

    mostrarNotificacion(
        "Introduce una cantidad entre 0,01 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}


    if (!esTipoMovimientoValido(tipo)) {

        mostrarNotificacion(
            "Selecciona un tipo de movimiento válido.",
            "error"
        );

        return;
    }

    if (!esCategoriaValida(categoria, tipo)) {

        mostrarNotificacion(
            "Selecciona una categoría válida para este tipo de movimiento.",
            "error"
        );

        return;
    }


    if (!["diaria", "semanal", "mensual", "anual"].includes(frecuencia)) {

        mostrarNotificacion(
            "Selecciona una frecuencia válida.",
            "error"
        );

        return;
    }


    if (!esFechaValida(fechaInicio)) {

        mostrarNotificacion(
            "Introduce una fecha de inicio válida.",
            "error"
        );

        return;
    }




    if (indiceEdicionRecurrente !== null) {

        const anterior =
            movimientosRecurrentes[indiceEdicionRecurrente];
        let nuevaProximaFecha = anterior.proximaFecha;

        if (
            anterior.fechaInicio !== fechaInicio ||
            anterior.frecuencia !== frecuencia
        ) {
            nuevaProximaFecha = fechaInicio;

            const hoy = obtenerFechaActualISO();

            while (nuevaProximaFecha < hoy) {
                nuevaProximaFecha = calcularProximaFecha(
                    nuevaProximaFecha,
                    frecuencia,
                    fechaInicio
                );
            }
        }
        const nuevosRecurrentes = [...movimientosRecurrentes];

nuevosRecurrentes[indiceEdicionRecurrente] = {
    ...anterior,
    descripcion,
    cantidad,
    tipo,
    categoria,
    frecuencia,
    fechaInicio,
    proximaFecha: nuevaProximaFecha
};

try {
    guardarMovimientosRecurrentes(nuevosRecurrentes);
} catch (error) {
    return;
}

mostrarMovimientosRecurrentes();

        indiceEdicionRecurrente = null;

        formularioRecurrente.reset();
        formularioRecurrente.hidden = true;

        mostrarNotificacion(
            "Movimiento recurrente actualizado correctamente"
        );
        procesarMovimientosRecurrentes();
        return;
    }

    const nuevosRecurrentes = [
    ...movimientosRecurrentes,
    {
        id: crypto.randomUUID(),
        descripcion,
        cantidad,
        tipo,
        categoria,
        frecuencia,
        fechaInicio,
        proximaFecha: fechaInicio,
        activo: true
    }
];

try {
    guardarMovimientosRecurrentes(nuevosRecurrentes);
} catch (error) {
    return;
}

mostrarMovimientosRecurrentes();

    formularioRecurrente.reset();

    formularioRecurrente.hidden = true;

    mostrarNotificacion(
        "Movimiento recurrente guardado correctamente"
    );
    procesarMovimientosRecurrentes();
});

/* MOSTRAR MOVIMIENTOS RECURRENTES */

function mostrarMovimientosRecurrentes() {

    const lista = document.getElementById("lista-recurrentes");

    lista.innerHTML = "";

    if (movimientosRecurrentes.length === 0) {

        lista.appendChild(crearEstadoVacio({
            icono: "repeat",
            titulo: "Automatiza tus movimientos",
            descripcion: "Programa tus ingresos y gastos habituales para registrarlos automáticamente.",
            textoBoton: "Crear movimiento recurrente",
            accion: () => {
                document.getElementById(
                    "abrir-recurrente"
                ).click();
            }
        }));

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }

        return;
    }

    movimientosRecurrentes.forEach((movimiento, indice) => {

        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta-recurrente";

        const nombre = document.createElement("h3");
        nombre.textContent = movimiento.descripcion;

        const cantidad = document.createElement("span");
        cantidad.className = movimiento.tipo;

        cantidad.textContent =
            (movimiento.tipo === "ingreso" ? "+" : "−") +
            formatearMoneda(movimiento.cantidad);

        const informacion = document.createElement("p");

        informacion.textContent =
            movimiento.categoria + " · " +
            movimiento.frecuencia;

        const fecha = document.createElement("p");

        fecha.textContent = "Próximo: " +
            movimiento.proximaFecha.split("-").reverse().join("/");

        const estado = document.createElement("span");

        estado.className = movimiento.activo
            ? "recurrente-activo"
            : "recurrente-pausado";

        estado.textContent = movimiento.activo
            ? "Activo"
            : "Pausado";

        const acciones = document.createElement("div");
        acciones.className = "acciones-recurrentes";

        const botonPausar = document.createElement("button");
        botonPausar.type = "button";
        botonPausar.className =
            "pausar-recurrente boton-base boton-compacto " +
            (movimiento.activo
                ? "boton-accion-pausar"
                : "boton-accion-reactivar");
        botonPausar.innerHTML = movimiento.activo
            ? '<i data-lucide="pause"></i>'
            : '<i data-lucide="play"></i>';

        botonPausar.setAttribute(
            "aria-label",
            movimiento.activo ? "Pausar" : "Reactivar"
        );
        botonPausar.addEventListener("click", function () {
            cambiarEstadoRecurrente(indice);
        });

        const botonEditar = document.createElement("button");
        botonEditar.type = "button";
        botonEditar.className =
            "editar-recurrente boton-base boton-compacto boton-accion-editar";
        botonEditar.innerHTML = '<i data-lucide="pencil"></i>';
        botonEditar.setAttribute("aria-label", "Editar");
        botonEditar.addEventListener("click", function () {
            editarMovimientoRecurrente(indice);
        });

        const botonEliminar = document.createElement("button");
        botonEliminar.type = "button";
        botonEliminar.className =
            "eliminar-recurrente boton-base boton-compacto boton-accion-eliminar";
        botonEliminar.innerHTML = '<i data-lucide="trash-2"></i>';
        botonEliminar.setAttribute("aria-label", "Eliminar");
        botonEliminar.addEventListener("click", function () {
            eliminarMovimientoRecurrente(indice);
        });

        acciones.append(
            botonPausar,
            botonEditar,
            botonEliminar
        );
        tarjeta.append(
            nombre,
            cantidad,
            informacion,
            fecha,
            estado,
            acciones
        );

        lista.appendChild(tarjeta);
    });
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }
}

mostrarMovimientosRecurrentes();

function editarMovimientoRecurrente(indice) {

    const movimiento = movimientosRecurrentes[indice];

    document.getElementById("abrir-recurrente").click();

    indiceEdicionRecurrente = indice;

    document.getElementById("descripcion-recurrente").value =
        movimiento.descripcion;

    document.getElementById("cantidad-recurrente").value =
        movimiento.cantidad;

    document.getElementById("tipo-recurrente").value =
        movimiento.tipo;

    actualizarCategoriasRecurrentes();

    document.getElementById("categoria-recurrente").value =
        movimiento.categoria;

    document.getElementById("frecuencia-recurrente").value =
        movimiento.frecuencia;

    document.getElementById("fecha-recurrente").value =
        movimiento.fechaInicio;

    document.getElementById("titulo-recurrente").textContent =
        "Editar movimiento recurrente";

    document.getElementById("guardar-recurrente").textContent =
        "Guardar cambios";

    formularioRecurrente.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
    });
}

function eliminarMovimientoRecurrente(indice) {

    const movimiento = movimientosRecurrentes[indice];

    const modal = document.getElementById(
        "modal-eliminar-recurrente"
    );

    document.getElementById(
        "mensaje-eliminar-recurrente"
    ).textContent =
        "Se eliminará la programación recurrente de " +
        movimiento.descripcion +
        ". Tus movimientos registrados no se verán afectados.";

    modal.hidden = false;

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    document.getElementById(
        "cancelar-eliminar-recurrente"
    ).focus();

    document.getElementById("cancelar-eliminar-recurrente"
    ).onclick = function () {

        cerrarVentanaAnimada(
            modal,
            ".ventana-eliminar-recurrente"
        );

    };

    document.getElementById(
        "confirmar-eliminar-recurrente"
    ).onclick = function () {
        if (modal.hidden || modal.inert) return;
        if (movimientosRecurrentes[indice] !== movimiento) { cerrarVentanaAnimada(modal, ".ventana-eliminar-recurrente"); return; }

        const nuevosRecurrentes = [...movimientosRecurrentes];

nuevosRecurrentes.splice(indice, 1);

try {
    guardarMovimientosRecurrentes(nuevosRecurrentes);
} catch (error) {
    return;
}

document.getElementById("cancelar-recurrente").click();

mostrarMovimientosRecurrentes();

        cerrarVentanaAnimada(
            modal,
            ".ventana-eliminar-recurrente"
        );

        mostrarNotificacion(
            "Movimiento recurrente eliminado correctamente"
        );

    };
}

function cambiarEstadoRecurrente(indice) {

    const movimiento = {
    ...movimientosRecurrentes[indice]
};

    movimiento.activo = !movimiento.activo;

    if (movimiento.activo) {

        const hoy = obtenerFechaActualISO();

        while (movimiento.proximaFecha < hoy) {

            const siguiente = calcularProximaFecha(
                movimiento.proximaFecha,
                movimiento.frecuencia,
                movimiento.fechaInicio
            );

            if (siguiente <= movimiento.proximaFecha) break;

            movimiento.proximaFecha = siguiente;
        }
    }

    const nuevosRecurrentes = [...movimientosRecurrentes];

nuevosRecurrentes[indice] = movimiento;

try {
    guardarMovimientosRecurrentes(nuevosRecurrentes);
} catch (error) {
    return;
}

mostrarMovimientosRecurrentes();

    mostrarNotificacion(
        movimiento.activo
            ? "Movimiento recurrente reactivado"
            : "Movimiento recurrente pausado",
        "info"
    );
}

/* CALCULAR PRÓXIMA FECHA RECURRENTE */

function calcularProximaFecha(fecha, frecuencia, fechaInicio = fecha) {

    const [anio, mes, dia] = fecha.split("-").map(Number);

    const resultado = new Date(anio, mes - 1, dia);

    const diaOriginal = Number(fechaInicio.split("-")[2]);

    if (frecuencia === "diaria") {

        resultado.setDate(resultado.getDate() + 1);

    } else if (frecuencia === "semanal") {

        resultado.setDate(resultado.getDate() + 7);

    } else if (
        frecuencia === "mensual" ||
        frecuencia === "anual"
    ) {

        resultado.setDate(1);

        resultado.setMonth(
            resultado.getMonth() +
            (frecuencia === "mensual" ? 1 : 12)
        );

        const ultimoDia = new Date(
            resultado.getFullYear(),
            resultado.getMonth() + 1,
            0
        ).getDate();

        resultado.setDate(
            Math.min(diaOriginal, ultimoDia)
        );

    }

    return `${resultado.getFullYear()}-${String(
        resultado.getMonth() + 1
    ).padStart(2, "0")}-${String(
        resultado.getDate()
    ).padStart(2, "0")}`;
}

/* OBTENER FECHA ACTUAL */

function obtenerFechaActualISO() {

    const hoy = new Date();

    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

/* DETECTAR MOVIMIENTOS RECURRENTES PENDIENTES */

function obtenerRecurrentesPendientes() {

    const hoy = obtenerFechaActualISO();

    return movimientosRecurrentes.filter(movimiento =>

        movimiento.activo &&
        movimiento.proximaFecha <= hoy

    );
}
/* EVITAR MOVIMIENTOS RECURRENTES DUPLICADOS */

function existeMovimientoRecurrente(id, fecha) {

    return movimientos.some(movimiento =>

        movimiento.recurrenteId === id &&
        movimiento.fechaRecurrente === fecha

    );
}

/* GENERAR MOVIMIENTOS RECURRENTES */

function generarMovimientosRecurrentes() {

    const hoy = obtenerFechaActualISO();

    let generados = 0;

    const nuevosMovimientos = [...movimientos];

    const nuevosRecurrentes = movimientosRecurrentes.map(
        m => ({ ...m })
    );

    const pendientes = nuevosRecurrentes.filter(
        m => m.activo && m.proximaFecha <= hoy
    );

    if (pendientes.length === 0) return 0;

    pendientes.forEach(recurrente => {

        let ciclos = 0;

        while (
            recurrente.proximaFecha <= hoy &&
            ciclos < 365
        ) {

            const fecha = recurrente.proximaFecha;

            const existe = nuevosMovimientos.some(m =>
                m.recurrenteId === recurrente.id &&
                m.fechaRecurrente === fecha
            );

            if (!existe) {

                nuevosMovimientos.push({
    descripcion: recurrente.descripcion,
    cantidad: recurrente.cantidad,
    tipo: recurrente.tipo,
    categoria: recurrente.categoria,
    fecha: fecha.split("-").reverse().join("/"),
    hora: new Date().toTimeString().slice(0, 5),
    recurrenteId: recurrente.id,
    fechaRecurrente: fecha
});

                generados++;
            }

            const siguiente = calcularProximaFecha(
                fecha,
                recurrente.frecuencia,
                recurrente.fechaInicio
            );

            if (siguiente <= fecha) break;

            recurrente.proximaFecha = siguiente;

            ciclos++;
        }
    });

    let respaldoMovimientos;
    let historialGuardado = false;

    try {

        respaldoMovimientos =
            localStorage.getItem("movimientos");

        localStorage.setItem(
            "movimientos",
            JSON.stringify(nuevosMovimientos)
        );

        historialGuardado = true;

        localStorage.setItem(
            "movimientosRecurrentes",
            JSON.stringify(nuevosRecurrentes)
        );

    } catch (error) {

        console.error(
            "Error al generar movimientos recurrentes:",
            error
        );

        let recuperacionCorrecta = true;

        if (historialGuardado) {

            try {

                if (respaldoMovimientos === null) {
                    localStorage.removeItem("movimientos");
                } else {
                    localStorage.setItem(
                        "movimientos",
                        respaldoMovimientos
                    );
                }

            } catch (errorRecuperacion) {

                recuperacionCorrecta = false;
                console.error(errorRecuperacion);
            }
        }

        mostrarNotificacion(
            recuperacionCorrecta
                ? "No se pudieron generar los movimientos recurrentes."
                : "Error de almacenamiento. Revisa tu copia de seguridad.",
            "error"
        );

        return 0;
    }

    movimientos = nuevosMovimientos;
    movimientosRecurrentes = nuevosRecurrentes;

    return generados;
}

/* ACTUALIZAR MOVIMIENTOS RECURRENTES */

function procesarMovimientosRecurrentes() {

    const generados = generarMovimientosRecurrentes();

    if (generados > 0) {

        actualizarResumen();
        mostrarMovimientos();
        actualizarFiltroCategorias();

        mostrarNotificacion(
            generados === 1
                ? "1 movimiento recurrente registrado"
                : generados + " movimientos recurrentes registrados"
        );
    }

    mostrarMovimientosRecurrentes();
}

/* ACTIVAR MOVIMIENTOS RECURRENTES */

procesarMovimientosRecurrentes();

setInterval(function () {

    procesarMovimientosRecurrentes();

}, 60000);

/* ==========================================
   CENTRO DE ESTADÍSTICAS
========================================== */

/* ========================================
   CENTRO DE ESTADÍSTICAS - NAVEGACIÓN
======================================== */

const centroEstadisticas = document.querySelector(".graficos");

const opcionesEstadisticas = document.querySelectorAll(
    ".opcion-estadistica"
);

const panelesEstadisticas = document.querySelectorAll(
    ".panel-estadistica"
);

function mostrarEstadistica(apartado) {

    panelesEstadisticas.forEach(panel => {
        panel.style.display =
            panel.id === "estadistica-" + apartado
                ? "block"
                : "none";
    });

    opcionesEstadisticas.forEach(boton => {
        boton.classList.toggle(
            "activa",
            boton.dataset.estadistica === apartado
        );
    });

    centroEstadisticas.classList.add("detalle-abierto");

    requestAnimationFrame(() => {
        if (graficoBalance) graficoBalance.resize();
        if (graficoCategorias) graficoCategorias.resize();
        if (graficoComparacion) graficoComparacion.resize();
        if (evolucionPreparada && graficoEvolucion) {
            graficoEvolucion.resize();
        }
    });

    if (window.innerWidth <= 767) {
        window.scrollTo(0, 0);
    }
}

opcionesEstadisticas.forEach(boton => {

    boton.addEventListener("click", function () {

        mostrarEstadistica(this.dataset.estadistica);

    });

});

/* VOLVER AL MENÚ DE ESTADÍSTICAS */

function volverMenuEstadisticas() {

    centroEstadisticas.classList.remove("detalle-abierto");

    opcionesEstadisticas.forEach(boton => {
        boton.classList.remove("activa");
    });

    if (window.innerWidth <= 767) {
        window.scrollTo(0, 0);
    }
}

document.getElementById("volver-estadisticas")
    .addEventListener("click", volverMenuEstadisticas);

/* PANTALLA INICIAL DE ESTADÍSTICAS */

function iniciarEstadisticas() {

    mostrarEstadistica("ingresos");

    if (window.innerWidth <= 767) {
        volverMenuEstadisticas();
    }

}

iniciarEstadisticas();

/* ADAPTAR ESTADÍSTICAS AL TAMAÑO DE PANTALLA */

vistaMovil.addEventListener("change", function () {

    if (vistaMovil.matches) {

        volverMenuEstadisticas();

    } else {

        mostrarEstadistica("ingresos");

    }

});

/* ========================================
   COMPARACIÓN MENSUAL DE GASTOS
======================================== */

const comparacionMes = document.getElementById("comparacion-mes");
const comparacionAnio = document.getElementById("comparacion-anio");

function iniciarFiltrosComparacion() {

    const anioSeleccionado = comparacionAnio.value;

    const mesSeleccionado = anioSeleccionado
        ? comparacionMes.value
        : "";
    const hoy = new Date();
    const anioActual = hoy.getFullYear();

    const anios = new Set([anioActual, anioActual - 1]);

    movimientos.forEach(movimiento => {

        if (movimiento.fecha) {

            const partes = movimiento.fecha.split("/");
            const anio = Number(partes[2]);

            if (Number.isInteger(anio) && anio > 0) {
                anios.add(anio);
            }

        }

    });

    comparacionAnio.innerHTML = "";

    [...anios].sort((a, b) => b - a).forEach(anio => {

        const opcion = document.createElement("option");

        opcion.value = anio;
        opcion.textContent = anio;

        comparacionAnio.appendChild(opcion);

    });

    comparacionMes.value =
        mesSeleccionado || String(hoy.getMonth() + 1);

    comparacionAnio.value =
        anios.has(Number(anioSeleccionado))
            ? anioSeleccionado
            : String(anioActual);

}

iniciarFiltrosComparacion();

/* CALCULAR GASTOS DE UN MES */

function obtenerGastosDelMes(mes, anio) {

    return movimientos.reduce((total, movimiento) => {

        if (movimiento.tipo !== "gasto" || !movimiento.fecha) {
            return total;
        }

        const partes = movimiento.fecha.split("/");

        const mesMovimiento = Number(partes[1]);
        const anioMovimiento = Number(partes[2]);

        if (mesMovimiento === mes && anioMovimiento === anio) {
            return total + Number(movimiento.cantidad);
        }

        return total;

    }, 0);

}

/* ACTUALIZAR COMPARACIÓN MENSUAL */

function actualizarComparacionMensual() {

    const mes = Number(comparacionMes.value);
    const anio = Number(comparacionAnio.value);

    const fechaActual = new Date(anio, mes - 1, 1);
    const fechaAnterior = new Date(anio, mes - 2, 1);

    const gastoActual = obtenerGastosDelMes(mes, anio);

    const gastoAnterior = obtenerGastosDelMes(
        fechaAnterior.getMonth() + 1,
        fechaAnterior.getFullYear()
    );

    const formatoMes = {
        month: "long",
        year: "numeric"
    };

    document.getElementById("nombre-mes-actual").textContent =
        fechaActual.toLocaleDateString("es-ES", formatoMes);

    document.getElementById("nombre-mes-anterior").textContent =
        fechaAnterior.toLocaleDateString("es-ES", formatoMes);

    document.getElementById("gasto-mes-actual").textContent =
        formatearMoneda(gastoActual);

    document.getElementById("gasto-mes-anterior").textContent =
        formatearMoneda(gastoAnterior);
    /* CALCULAR DIFERENCIA MENSUAL */

    const diferencia = Math.round(
        (gastoActual - gastoAnterior) * 100
    ) / 100;

    const elementoDiferencia = document.getElementById("diferencia-mensual");
    const elementoPorcentaje = document.getElementById("porcentaje-comparacion");
    const mensaje = document.getElementById("mensaje-comparacion");

    elementoDiferencia.textContent =
        (diferencia > 0 ? "+" : "") + formatearMoneda(diferencia);

    /* CALCULAR PORCENTAJE */

    if (gastoAnterior > 0) {

        const porcentaje = (diferencia / gastoAnterior) * 100;

        elementoPorcentaje.textContent =
            (porcentaje > 0 ? "+" : "") +
            porcentaje.toFixed(1).replace(".", ",") + " %";

    } else {

        elementoPorcentaje.textContent =
            gastoActual === 0 ? "0 %" : "N/D";

    }

    /* COLORES Y MENSAJES */

    let color = "";

    if (diferencia > 0) {

        color = "#ef4444";
        mensaje.textContent = "Has gastado más que el mes anterior.";

    } else if (diferencia < 0) {

        color = "#22c55e";
        mensaje.textContent = "Has gastado menos que el mes anterior.";

    } else {

        color = "#94a3b8";
        mensaje.textContent = "Tus gastos se mantienen iguales.";

    }

    elementoDiferencia.style.color = color;
    elementoPorcentaje.style.color = color;

    if (gastoAnterior === 0 && gastoActual > 0) {

        mensaje.textContent =
            "No hay gastos registrados en el mes anterior.";

    }

    actualizarGraficoComparacion(
        fechaAnterior.toLocaleDateString("es-ES", formatoMes),
        fechaActual.toLocaleDateString("es-ES", formatoMes),
        gastoAnterior,
        gastoActual
    );

}

/* ACTUALIZAR AL CAMBIAR LOS SELECTORES */

comparacionMes.addEventListener("change", actualizarComparacionMensual);

comparacionAnio.addEventListener("change", actualizarComparacionMensual);

/* GRÁFICO DE COMPARACIÓN MENSUAL */

let graficoComparacion = null;

function actualizarGraficoComparacion(
    nombreAnterior,
    nombreActual,
    gastoAnterior,
    gastoActual
) {

    const canvas = document.getElementById("grafico-comparacion");

    const oscuro = document.body.classList.contains("oscuro");

    const colorTexto = oscuro ? "#94a3b8" : "#64748b";
    const colorLineas = oscuro ? "#334155" : "#e2e8f0";

    if (graficoComparacion) {
        graficoComparacion.destroy();
    }

    graficoComparacion = new Chart(canvas, {

        type: "bar",

        data: {
            labels: [nombreAnterior, nombreActual],

            datasets: [{
                label: "Gastos",
                data: [gastoAnterior, gastoActual],
                backgroundColor: ["#64748b", "#3b82f6"],
                borderRadius: 8,
                maxBarThickness: 85
            }]
        },

        options: {

            responsive: true,
            animation: obtenerAnimacionGrafico(),
            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function (contexto) {
                            return formatearMoneda(contexto.parsed.y);
                        }
                    }
                }

            },

            scales: {

                y: {
                    beginAtZero: true,

                    ticks: {
                        color: colorTexto,
                        callback: function (valor) {
                            return formatearMoneda(valor);
                        }
                    },

                    grid: {
                        color: colorLineas
                    }
                },

                x: {
                    ticks: {
                        color: colorTexto,
                        autoSkip: false,
                        maxRotation: 0,
                        minRotation: 0,
                        font: {
                            size: window.innerWidth <= 767 ? 10 : 12
                        },
                        callback: function (valor) {
                            const nombre = this.getLabelForValue(valor);

                            return window.innerWidth <= 767
                                ? nombre.split(" ")[0]
                                : nombre;
                        }
                    },

                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}

actualizarComparacionMensual();

/* EVOLUCIÓN FINANCIERA */

const periodoEvolucion = document.getElementById("periodo-evolucion");

function obtenerPeriodoEvolucion() {

    const hoy = new Date();
    const periodo = periodoEvolucion.value;

    const fechaFin = new Date(
        hoy.getFullYear(),
        hoy.getMonth() + 1,
        1
    );

    let fechaInicio;

    if (periodo === "todos") {

        fechaInicio = null;

    } else {

        fechaInicio = new Date(
            hoy.getFullYear(),
            hoy.getMonth() - Number(periodo) + 1,
            1
        );

    }

    return {
        fechaInicio,
        fechaFin
    };
}

function actualizarEvolucionFinanciera() {

    const { fechaInicio, fechaFin } = obtenerPeriodoEvolucion();

    let ingresosPeriodo = 0;
    let gastosPeriodo = 0;

    movimientos.forEach(movimiento => {

        if (!movimiento.fecha) return;

        const [dia, mes, anio] = movimiento.fecha
            .split("/")
            .map(Number);

        const fecha = new Date(anio, mes - 1, dia);

        if (isNaN(fecha.getTime())) return;

        if (fechaInicio && fecha < fechaInicio) return;

        if (fecha >= fechaFin) return;

        const cantidad = Number(movimiento.cantidad);

        if (!Number.isFinite(cantidad)) return;

        if (movimiento.tipo === "ingreso") {
            ingresosPeriodo += cantidad;
        }

        if (movimiento.tipo === "gasto") {
            gastosPeriodo += cantidad;
        }

    });

    const balancePeriodo = ingresosPeriodo - gastosPeriodo;

    document.getElementById("ingresos-evolucion").textContent =
        formatearMoneda(ingresosPeriodo);

    document.getElementById("gastos-evolucion").textContent =
        formatearMoneda(gastosPeriodo);

    document.getElementById("balance-evolucion").textContent =
        (balancePeriodo > 0 ? "+" : "") +
        formatearMoneda(balancePeriodo);

}

periodoEvolucion.addEventListener("change", function () {

    actualizarEvolucionFinanciera();
    actualizarGraficoEvolucion();

});

actualizarEvolucionFinanciera();

/* DATOS DEL GRÁFICO DE EVOLUCIÓN */

function obtenerDatosEvolucion() {

    const { fechaInicio, fechaFin } = obtenerPeriodoEvolucion();

    const registros = movimientos.map(movimiento => {

        const [dia, mes, anio] = (movimiento.fecha || "")
            .split("/")
            .map(Number);

        return {
            fecha: new Date(anio, mes - 1, dia),
            cantidad: Number(movimiento.cantidad),
            tipo: movimiento.tipo
        };

    }).filter(movimiento =>
        !isNaN(movimiento.fecha.getTime()) &&
        Number.isFinite(movimiento.cantidad) &&
        movimiento.fecha < fechaFin
    );

    registros.sort((a, b) => a.fecha - b.fecha);

    const primeraFecha = registros.length
        ? registros[0].fecha
        : new Date();

    const inicio = fechaInicio || new Date(
        primeraFecha.getFullYear(),
        primeraFecha.getMonth(),
        1
    );

    const etiquetas = [];
    const saldos = [];

    let saldoAcumulado = 0;
    let indice = 0;

    const mesActual = new Date(inicio);

    while (mesActual < fechaFin) {

        const siguienteMes = new Date(
            mesActual.getFullYear(),
            mesActual.getMonth() + 1,
            1
        );

        while (
            indice < registros.length &&
            registros[indice].fecha < siguienteMes
        ) {

            const movimiento = registros[indice];

            if (movimiento.tipo === "ingreso") {
                saldoAcumulado += movimiento.cantidad;
            }

            if (movimiento.tipo === "gasto") {
                saldoAcumulado -= movimiento.cantidad;
            }

            indice++;

        }

        etiquetas.push(
            mesActual.toLocaleDateString("es-ES", {
                month: "short",
                year: "numeric"
            })
        );

        saldos.push(
            Math.round(saldoAcumulado * 100) / 100
        );

        mesActual.setMonth(mesActual.getMonth() + 1);

    }

    return { etiquetas, saldos };

}

/* GRÁFICO DE EVOLUCIÓN FINANCIERA */

let graficoEvolucion = null;

function actualizarGraficoEvolucion() {

    const { etiquetas, saldos } = obtenerDatosEvolucion();

    const canvas = document.getElementById("grafico-evolucion");

    const oscuro = document.body.classList.contains("oscuro");

    const colorTexto = oscuro ? "#94a3b8" : "#64748b";
    const colorLineas = oscuro ? "#334155" : "#e2e8f0";
    const colorGrafico = oscuro ? "#c084fc" : "#9333ea";

    if (graficoEvolucion) {
        graficoEvolucion.destroy();
    }

    graficoEvolucion = new Chart(canvas, {

        type: "line",

        data: {
            labels: etiquetas,

            datasets: [{
                label: "Saldo acumulado",
                data: saldos,
                borderColor: colorGrafico,
                backgroundColor: "rgba(168, 85, 247, 0.12)",
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: colorGrafico,
                tension: 0.3,
                fill: true
            }]
        },

        options: {

            responsive: true,
            animation: obtenerAnimacionGrafico(),
            plugins: {

                legend: {
                    labels: {
                        color: colorTexto,
                        usePointStyle: true
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function (contexto) {
                            return formatearMoneda(contexto.parsed.y);
                        }
                    }
                }

            },

            scales: {

                y: {
                    beginAtZero: true,

                    ticks: {
                        color: colorTexto,
                        callback: function (valor) {
                            return formatearMoneda(valor);
                        }
                    },

                    grid: {
                        color: colorLineas
                    }
                },

                x: {
                    ticks: {
                        color: colorTexto,
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: window.innerWidth <= 767 ? 6 : 12
                    },

                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}

actualizarGraficoEvolucion();

evolucionPreparada = true;

/* ==========================================
   METAS DE AHORRO
========================================== */

/* NAVEGACIÓN DE METAS DE AHORRO */

document.getElementById("mas-presupuestos")
    .addEventListener("click", function () {

        mostrarPantalla("presupuestos");

    });

document.getElementById("mas-recurrentes")
    .addEventListener("click", function () {

        mostrarPantalla("recurrentes");

    });
document.getElementById("mas-metas")
    .addEventListener("click", function () {

        mostrarPantalla("metas");

    });
document.getElementById("mas-categorias")
    .addEventListener("click", function () {

        mostrarPantalla("categorias");

    });
document.getElementById("mas-informes")
    .addEventListener("click", function () {

        mostrarPantalla("informes");

    });
document.getElementById("mas-configuracion")
    .addEventListener("click", function () {

        mostrarPantalla("configuracion");

    });

/* GUARDAR METAS DE AHORRO */

function guardarMetasAhorro(nuevasMetas) {
    try {
        localStorage.setItem(
            "metasAhorro",
            JSON.stringify(nuevasMetas)
        );
    } catch (error) {
        console.error("Error al guardar metas de ahorro:", error);
        mostrarNotificacion(
            "No se pudieron guardar las metas de ahorro. Se mantienen los datos anteriores.",
            "error"
        );
        return false;
    }
    metasAhorro = nuevasMetas;
    return true;
}

/* ABRIR Y CANCELAR FORMULARIO DE METAS */

const formularioMeta = document.getElementById("formulario-meta");

document.getElementById("abrir-meta")
    .addEventListener("click", function () {

        indiceEdicionMeta = null;

        formularioMeta.reset();

        document.getElementById("titulo-formulario-meta")
            .textContent = "Nueva meta de ahorro";

        document.getElementById("guardar-meta")
            .textContent = "Crear meta";

        formularioMeta.hidden = false;

        formularioMeta.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "nearest"
        });

    });

document.getElementById("cancelar-meta")
    .addEventListener("click", function () {

        formularioMeta.reset();

        formularioMeta.hidden = true;

        indiceEdicionMeta = null;

    });

/* CREAR METAS DE AHORRO */

formularioMeta.addEventListener("submit", function (evento) {

    evento.preventDefault();

    const nombre = document.getElementById("nombre-meta").value.trim();

    const objetivo = Number(
        document.getElementById("objetivo-meta").value
    );

    const ahorrado = Number(
        document.getElementById("ahorro-inicial-meta").value
    );

    const fechaLimite = document.getElementById("fecha-meta").value;

    const icono = document.getElementById("icono-meta").value;


    if (!esTextoValido(nombre, 50)) {

        mostrarNotificacion(
            "Introduce un nombre de entre 1 y 50 caracteres.",
            "error"
        );

        return;
    }


    if (!esCantidadOperacionValida(objetivo)) {

    mostrarNotificacion(
        "Introduce un objetivo entre 0,01 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}

    if (!esCantidadOperacionValida(ahorrado, 0)) {

    mostrarNotificacion(
        "Introduce un ahorro inicial entre 0 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}

    if (ahorrado > objetivo) {

        mostrarNotificacion(
            "El ahorro inicial no puede superar la cantidad objetivo.",
            "error"
        );

        return;
    }


    if (fechaLimite !== "" && !esFechaValida(fechaLimite)) {

        mostrarNotificacion(
            "Introduce una fecha límite válida.",
            "error"
        );

        return;
    }


    if (![
        "target",
        "laptop",
        "plane",
        "car",
        "house",
        "graduation-cap",
        "shield-check",
        "gift",
        "shopping-bag"
    ].includes(icono)) {

        mostrarNotificacion(
            "Selecciona un icono válido para la meta.",
            "error"
        );

        return;
    }

    const ahorroAnterior = indiceEdicionMeta !== null
        ? metasAhorro[indiceEdicionMeta].ahorrado
        : 0;

    const ahorroAdicional =
        Math.round(ahorrado * 100) -
        Math.round(ahorroAnterior * 100);

    const saldoDisponible = Math.max(
        0,
        Math.round(calcularSaldos().saldoDisponible * 100)
    );

    if (ahorroAdicional > saldoDisponible) {
        mostrarNotificacion(
            "No tienes suficiente saldo disponible para esta meta.",
            "error"
        );
        return;
    }

    const nuevaMeta = {
        id: crypto.randomUUID(),
        nombre: nombre,
        objetivo: objetivo,
        ahorrado: ahorrado,
        fechaLimite: fechaLimite,
        icono: icono,
        fechaCreacion: obtenerFechaActualISO()
    };

    const nuevasMetas = [...metasAhorro];

    if (indiceEdicionMeta !== null) {

        nuevasMetas[indiceEdicionMeta] = {
            ...metasAhorro[indiceEdicionMeta],
            nombre: nombre,
            objetivo: objetivo,
            ahorrado: ahorrado,
            fechaLimite: fechaLimite,
            icono: icono
        };

    } else {

        nuevasMetas.push(nuevaMeta);

    }

    if (!guardarMetasAhorro(nuevasMetas)) return;

    mostrarMetasAhorro();

    mostrarNotificacion(
        indiceEdicionMeta !== null
            ? "Meta de ahorro actualizada correctamente."
            : "Meta de ahorro creada correctamente."
    );

    formularioMeta.reset();

    formularioMeta.hidden = true;

    indiceEdicionMeta = null;

});

/* ACTUALIZAR RESUMEN DE METAS DE AHORRO */

function actualizarResumenMetas() {
    actualizarTarjetasFinancieras();
    const totalAhorrado = metasAhorro.reduce(
        (total, meta) => total + meta.ahorrado, 0
    );

    const metasActivas = metasAhorro.filter(
        meta => meta.ahorrado < meta.objetivo
    ).length;

    document.getElementById("total-ahorrado")
        .textContent = formatearMoneda(totalAhorrado);

    document.getElementById("total-metas-activas")
        .textContent = metasActivas;

    const metasCompletadas = metasAhorro.filter(meta =>
        Math.round(meta.ahorrado * 100) >=
        Math.round(meta.objetivo * 100)
    ).length;

    document.getElementById("total-metas-completadas")
        .textContent = metasCompletadas;

}

actualizarResumenMetas();

/* MOSTRAR METAS DE AHORRO */

function mostrarMetasAhorro() {

    const lista = document.getElementById("lista-metas");

    lista.innerHTML = "";

    actualizarResumenMetas();

    if (metasAhorro.length === 0) {

        lista.appendChild(crearEstadoVacio({
            icono: "target",
            titulo: "Empieza a ahorrar",
            descripcion: "Crea tu primera meta de ahorro y sigue el progreso de tus objetivos.",
            textoBoton: "Crear meta de ahorro",
            accion: () => {
                document.getElementById(
                    "abrir-meta"
                ).click();
            }
        }));

    } else {

        metasAhorro.forEach((meta, indice) => {

            const tarjeta = document.createElement("div");

            tarjeta.className = "tarjeta-meta";
            const metaCompletada =
                Math.round(meta.ahorrado * 100) >=
                Math.round(meta.objetivo * 100);

            if (metaCompletada) {
                tarjeta.classList.add("meta-completada");
            }

            const porcentaje = Math.min(
                (meta.ahorrado / meta.objetivo) * 100,
                100
            );

            const restante = Math.max(
                meta.objetivo - meta.ahorrado,
                0
            );

            const nombre = document.createElement("h3");

            nombre.textContent = meta.nombre;
            const cabecera = document.createElement("div");
            cabecera.className = "cabecera-tarjeta-meta";

            const icono = document.createElement("div");
            icono.className = "icono-meta";

            const imagenIcono = document.createElement("i");
            imagenIcono.setAttribute(
                "data-lucide",
                metaCompletada ? "trophy" : (meta.icono || "target")
            );

            icono.appendChild(imagenIcono);

            const datos = document.createElement("div");
            datos.className = "datos-meta";

            const fecha = document.createElement("small");

            fecha.textContent = meta.fechaLimite
                ? "Fecha límite: " + meta.fechaLimite.split("-").reverse().join("/")
                : "Sin fecha límite";

            datos.append(nombre, fecha);
            if (metaCompletada) {

                const etiqueta = document.createElement("span");

                etiqueta.className = "etiqueta-meta-completada";

                etiqueta.textContent = "Completada";

                datos.appendChild(etiqueta);

            }

            cabecera.append(icono, datos);

            /* BOTONES DE EDICIÓN Y ELIMINACIÓN */

            const acciones = document.createElement("div");
            acciones.className = "acciones-meta";

            const editar = document.createElement("button");
            editar.type = "button";
            editar.className =
                "editar-meta boton-base boton-compacto boton-accion-editar";
            editar.innerHTML = '<i data-lucide="pencil"></i>';
            editar.title = "Editar meta";
            editar.setAttribute("aria-label", "Editar meta");
            editar.addEventListener("click", function () {
                editarMetaAhorro(indice);
            });

            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.className =
                "eliminar-meta boton-base boton-compacto boton-accion-eliminar";
            eliminar.innerHTML = '<i data-lucide="trash-2"></i>';
            eliminar.title = "Eliminar meta";
            eliminar.setAttribute("aria-label", "Eliminar meta");
            eliminar.addEventListener("click", function () {
                abrirEliminarMeta(indice);
            });

            acciones.append(editar, eliminar);

            cabecera.appendChild(acciones);

            const cantidad = document.createElement("p");

            cantidad.textContent =
                formatearMoneda(meta.ahorrado) +
                " de " +
                formatearMoneda(meta.objetivo);

            const progreso = document.createElement("div");

            progreso.className = "barra-meta";

            const relleno = document.createElement("div");

            relleno.className = "progreso-meta";

            relleno.style.width = porcentaje + "%";

            progreso.appendChild(relleno);

            const informacion = document.createElement("p");

            informacion.textContent =
                porcentaje.toFixed(1) + "% completado";

            const pendiente = document.createElement("p");

            pendiente.textContent = metaCompletada
                ? "¡Objetivo conseguido!"
                : "Faltan " + formatearMoneda(restante);

            if (metaCompletada) {
                pendiente.classList.add("mensaje-meta-completada");
            }

            /* BOTONES DE AHORRO Y RETIRADA */

            const operaciones = document.createElement("div");
            operaciones.className = "operaciones-meta";

            const anadirAhorro = document.createElement("button");
            anadirAhorro.type = "button";
            anadirAhorro.className =
                "anadir-ahorro boton-base boton-accion-ahorrar";
            anadirAhorro.disabled = metaCompletada;
            anadirAhorro.innerHTML =
                '<i data-lucide="plus"></i> Añadir ahorro';

            const retirarAhorro = document.createElement("button");
            retirarAhorro.type = "button";
            retirarAhorro.className =
                "retirar-ahorro boton-base boton-accion-retirar";
            retirarAhorro.innerHTML =
                '<i data-lucide="minus"></i> Retirar';

            anadirAhorro.addEventListener("click", function () {
                abrirOperacionMeta(indice, "anadir");
            });

            retirarAhorro.addEventListener("click", function () {
                abrirOperacionMeta(indice, "retirar");
            });

            operaciones.append(anadirAhorro, retirarAhorro);

            tarjeta.append(
                cabecera,
                cantidad,
                progreso,
                informacion,
                pendiente,
                operaciones
            );

            lista.appendChild(tarjeta);

        });

    }

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

}

mostrarMetasAhorro();

/* EDITAR METAS DE AHORRO */

function editarMetaAhorro(indice) {

    const meta = metasAhorro[indice];

    if (!meta) return;

    indiceEdicionMeta = indice;

    document.getElementById("nombre-meta").value =
        meta.nombre;

    document.getElementById("objetivo-meta").value =
        meta.objetivo;

    document.getElementById("ahorro-inicial-meta").value =
        meta.ahorrado;

    document.getElementById("fecha-meta").value =
        meta.fechaLimite || "";

    document.getElementById("icono-meta").value =
        meta.icono;

    document.getElementById("titulo-formulario-meta")
        .textContent = "Editar meta de ahorro";

    document.getElementById("guardar-meta")
        .textContent = "Guardar cambios";

    formularioMeta.hidden = false;

    formularioMeta.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "nearest"
    });

}

/* ELIMINAR METAS DE AHORRO */

let indiceEliminarMeta = null;
let metaAEliminar = null;

const modalEliminarMeta =
    document.getElementById("modal-eliminar-meta");

function abrirEliminarMeta(indice) {

    const meta = metasAhorro[indice];

    if (!meta) return;

    if (!modalEliminarMeta.hidden) return;
    metaAEliminar = meta;
    indiceEliminarMeta = indice;

    document.getElementById("mensaje-eliminar-meta")
        .textContent =
        `¿Estás seguro de que quieres eliminar la meta "${meta.nombre}"? Esta acción no se puede deshacer.`;

    modalEliminarMeta.hidden = false;

    document.getElementById("cancelar-eliminar-meta").focus();

}

function cerrarEliminarMeta() {

    indiceEliminarMeta = null;
    metaAEliminar = null;

    cerrarVentanaAnimada(
        modalEliminarMeta,
        ".contenido-eliminar-meta"
    );

}

/* CANCELAR ELIMINACIÓN */

document.getElementById("cancelar-eliminar-meta")
    .addEventListener("click", cerrarEliminarMeta);


/* CONFIRMAR ELIMINACIÓN */

document.getElementById("confirmar-eliminar-meta")
    .addEventListener("click", function () {

        if (indiceEliminarMeta === null || modalEliminarMeta.hidden || modalEliminarMeta.inert) return;

        if (metasAhorro[indiceEliminarMeta] !== metaAEliminar) {
            cerrarEliminarMeta();
            return;
        }

        const nuevasMetas = [...metasAhorro];
        nuevasMetas.splice(indiceEliminarMeta, 1);

        if (!guardarMetasAhorro(nuevasMetas)) return;

        formularioMeta.reset();

        formularioMeta.hidden = true;

        indiceEdicionMeta = null;

        cerrarEliminarMeta();

        mostrarMetasAhorro();

        mostrarNotificacion(
            "Meta de ahorro eliminada correctamente."
        );

    });


/* CERRAR AL PULSAR FUERA */

modalEliminarMeta.addEventListener("click", function (evento) {

    if (evento.target === modalEliminarMeta) {
        cerrarEliminarMeta();
    }

});


/* CERRAR CON LA TECLA ESCAPE */

document.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape" && !modalEliminarMeta.hidden) {
        cerrarEliminarMeta();
    }

});

/* OPERACIONES DE METAS DE AHORRO */

let indiceOperacionMeta = null;
let tipoOperacionMeta = null;

const modalOperacionMeta =
    document.getElementById("modal-operacion-meta");

const formularioOperacionMeta =
    document.getElementById("formulario-operacion-meta");

const cantidadOperacionMeta =
    document.getElementById("cantidad-operacion-meta");


function abrirOperacionMeta(indice, tipo) {

    const meta = metasAhorro[indice];

    if (!meta) return;

    indiceOperacionMeta = indice;
    tipoOperacionMeta = tipo;

    formularioOperacionMeta.reset();

    const esRetirada = tipo === "retirar";


    const saldoDisponible = Math.max(
        0, calcularSaldos().saldoDisponible
    );

    const limite = Math.min(
        LIMITE_MAXIMO_MONETARIO,
        esRetirada
            ? meta.ahorrado
            : Math.max(0, Math.min(
                meta.objetivo - meta.ahorrado,
                saldoDisponible
            ))
    );


    modalOperacionMeta.classList.toggle(
        "retirada", esRetirada
    );

    document.getElementById("titulo-operacion-meta")
        .textContent = esRetirada
            ? "Retirar ahorro"
            : "Añadir ahorro";

    document.getElementById("nombre-operacion-meta")
        .textContent = meta.nombre;

    document.getElementById("saldo-operacion-meta")
        .textContent = formatearMoneda(meta.ahorrado);


    const mensajeLimite = document.getElementById(
        "limite-operacion-meta"
    );

    mensajeLimite.textContent = esRetirada
        ? "Puedes retirar hasta " + formatearMoneda(limite)
        : limite < 0.01
            ? "No tienes saldo disponible para añadir ahorros."
            : "Puedes añadir hasta " + formatearMoneda(limite);

    mensajeLimite.classList.toggle(
        "saldo-insuficiente", !esRetirada && limite < 0.01
    );

    cantidadOperacionMeta.disabled = limite < 0.01;

    document.getElementById("confirmar-operacion-meta")
        .textContent = esRetirada ? "Retirar" : "Añadir";

    document.getElementById("icono-operacion-meta")
        .innerHTML = esRetirada
            ? '<i data-lucide="wallet"></i>'
            : '<i data-lucide="piggy-bank"></i>';

    cantidadOperacionMeta.max = limite.toFixed(2);

    document.getElementById("confirmar-operacion-meta")
        .disabled = limite < 0.01;

    modalOperacionMeta.hidden = false;

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    cantidadOperacionMeta.focus();

}

/* CERRAR VENTANA DE OPERACIONES */

function cerrarOperacionMeta() {

    cerrarVentanaAnimada(
        modalOperacionMeta,
        ".contenido-operacion-meta"
    );

    formularioOperacionMeta.reset();

    indiceOperacionMeta = null;

    tipoOperacionMeta = null;

}

document.getElementById("cancelar-operacion-meta")
    .addEventListener("click", cerrarOperacionMeta);


modalOperacionMeta.addEventListener("click", function (evento) {

    if (evento.target === modalOperacionMeta) {
        cerrarOperacionMeta();
    }

});


document.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape" && !modalOperacionMeta.hidden) {
        cerrarOperacionMeta();
    }

});


/* PROCESAR OPERACIONES DE AHORRO */

formularioOperacionMeta.addEventListener("submit", function (evento) {

    evento.preventDefault();

    if (indiceOperacionMeta === null) return;

    const meta = metasAhorro[indiceOperacionMeta];

    if (!meta) return;

    const metaActualizada = { ...meta };
    const cantidad = Number(cantidadOperacionMeta.value);


    if (!esCantidadOperacionValida(cantidad)) {

    mostrarNotificacion(
        "Introduce una cantidad entre 0,01 y 999.999,99 con un máximo de dos decimales.",
        "error"
    );

    return;
}


    const centimos = Math.round(cantidad * 100);
    const ahorrado = Math.round(meta.ahorrado * 100);
    const objetivo = Math.round(meta.objetivo * 100);

    if (centimos < 1 || !Number.isSafeInteger(centimos)) {
        return;
    }

    if (tipoOperacionMeta === "anadir") {

        const disponible = Math.max(
            0,
            Math.round(calcularSaldos().saldoDisponible * 100)
        );

        if (centimos > disponible) {
            mostrarNotificacion(
                "No tienes suficiente saldo disponible.",
                "error"
            );
            return;
        }

        if (centimos > objetivo - ahorrado) {

            mostrarNotificacion(
                "La cantidad supera lo que falta para alcanzar tu meta.",
                "error"
            );

            return;

        }

        metaActualizada.ahorrado = (ahorrado + centimos) / 100;

    } else if (tipoOperacionMeta === "retirar") {

        if (centimos > ahorrado) {

            mostrarNotificacion(
                "No puedes retirar más dinero del que has ahorrado.",
                "error"
            );

            return;

        }

        metaActualizada.ahorrado = (ahorrado - centimos) / 100;

    } else {

        return;

    }

    const acabaDeCompletarse =
        ahorrado < objetivo &&
        Math.round(metaActualizada.ahorrado * 100) >= objetivo;

    const mensaje = acabaDeCompletarse
        ? "¡Felicidades! Has alcanzado tu meta de ahorro."
        : tipoOperacionMeta === "anadir"
            ? "Ahorro añadido correctamente."
            : "Ahorro retirado correctamente.";

    const nuevasMetas = [...metasAhorro];
    nuevasMetas[indiceOperacionMeta] = metaActualizada;

    if (!guardarMetasAhorro(nuevasMetas)) return;

    cerrarOperacionMeta();

    mostrarMetasAhorro();

    mostrarNotificacion(mensaje);
    if (acabaDeCompletarse) {
        celebrarMetaCompletada();
    }

});

/* CELEBRAR META COMPLETADA */

function celebrarMetaCompletada() {

    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) return;

    const colores = [
        "#22c55e",
        "#3b82f6",
        "#facc15",
        "#a855f7",
        "#f97316",
        "#ec4899"
    ];

    for (let i = 0; i < 70; i++) {

        const confeti = document.createElement("div");

        confeti.className = "confeti-meta";

        confeti.setAttribute("aria-hidden", "true");

        confeti.style.left = Math.random() * 100 + "vw";

        confeti.style.backgroundColor =
            colores[Math.floor(Math.random() * colores.length)];

        confeti.style.animationDelay =
            Math.random() * 0.6 + "s";

        confeti.style.animationDuration =
            (1.8 + Math.random() * 1.5) + "s";

        document.body.appendChild(confeti);

        setTimeout(function () {
            confeti.remove();
        }, 4000);

    }

}

/* ==========================================
   DATOS DE INFORMES FINANCIEROS
========================================== */

/* INFORMES FINANCIEROS - SELECCIÓN DE PERIODO */

const selectorPeriodoInforme =
    document.getElementById("periodo-informe");

const fechasInforme =
    document.getElementById("fechas-informe");

function actualizarFechasInforme() {

    const personalizado =
        selectorPeriodoInforme.value === "personalizado";

    fechasInforme.style.display =
        personalizado ? "block" : "none";

    const fechaDesde =
        document.getElementById("informe-desde");

    const fechaHasta =
        document.getElementById("informe-hasta");

    fechaDesde.disabled = !personalizado;
    fechaHasta.disabled = !personalizado;

}

selectorPeriodoInforme.addEventListener(
    "change",
    actualizarFechasInforme
);

actualizarFechasInforme();

/* CALCULAR PERIODO DEL INFORME */

function convertirFechaInformeISO(fecha) {

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;

}

function obtenerPeriodoInforme() {

    const periodo = selectorPeriodoInforme.value;
    const hoy = new Date();

    let desde = null;
    let hasta = null;

    switch (periodo) {

        case "semanal":

            desde = new Date(hoy);

            const diaSemana = (hoy.getDay() + 6) % 7;

            desde.setDate(hoy.getDate() - diaSemana);

            hasta = new Date(desde);
            hasta.setDate(desde.getDate() + 6);

            break;

        case "mensual":

            desde = new Date(
                hoy.getFullYear(), hoy.getMonth(), 1
            );

            hasta = new Date(
                hoy.getFullYear(), hoy.getMonth() + 1, 0
            );

            break;

        case "anual":

            desde = new Date(hoy.getFullYear(), 0, 1);
            hasta = new Date(hoy.getFullYear(), 11, 31);

            break;

        case "personalizado":

            return {
                periodo,
                desde: document.getElementById("informe-desde").value,
                hasta: document.getElementById("informe-hasta").value
            };

        case "todos":

            break;
    }

    return {
        periodo,
        desde: desde ? convertirFechaInformeISO(desde) : null,
        hasta: hasta ? convertirFechaInformeISO(hasta) : null
    };

}

/* VALIDAR FECHAS DEL INFORME */

function validarPeriodoInforme(datos) {

    if (![
        "semanal",
        "mensual",
        "anual",
        "todos",
        "personalizado"
    ].includes(datos.periodo)) {

        mostrarNotificacion(
            "Selecciona un periodo válido para el informe.",
            "error"
        );

        return false;
    }


    if (datos.periodo !== "personalizado") {
        return true;
    }


    if (
        !esFechaValida(datos.desde) ||
        !esFechaValida(datos.hasta)
    ) {

        mostrarNotificacion(
            "Selecciona una fecha de inicio y de fin válidas.",
            "error"
        );

        return false;
    }


    if (datos.desde > datos.hasta) {

        mostrarNotificacion(
            "La fecha de inicio no puede ser posterior a la fecha de fin.",
            "error"
        );

        return false;
    }

    return true;

}

/* FILTRAR MOVIMIENTOS DEL INFORME */

function obtenerMovimientosInforme(datos) {

    if (datos.periodo === "todos") {
        return [...movimientos];
    }

    return movimientos.filter(movimiento => {

        if (!movimiento.fecha) {
            return false;
        }

        const partes = movimiento.fecha.split("/");

        if (partes.length !== 3) {
            return false;
        }

        const fechaISO =
            `${partes[2]}-${partes[1].padStart(2, "0")}-${partes[0].padStart(2, "0")}`;

        return (
            fechaISO >= datos.desde &&
            fechaISO <= datos.hasta
        );

    });

}

/* INFORMES FINANCIEROS - CONTENIDO SELECCIONADO */

function obtenerContenidoInforme() {

    const seleccionados = document.querySelectorAll(
        'input[name="contenido-informe"]:checked'
    );

    return Array.from(
        seleccionados,
        casilla => casilla.value
    );

}

/* VALIDAR CONTENIDO DEL INFORME */

function validarContenidoInforme(contenido) {

    const apartadosPermitidos = [
        "resumen",
        "graficos",
        "presupuesto",
        "categorias",
        "metas",
        "recurrentes",
        "historial"
    ];

    if (
        !Array.isArray(contenido) ||
        !contenido.every(
            apartado => apartadosPermitidos.includes(apartado)
        ) ||
        new Set(contenido).size !== contenido.length
    ) {

        mostrarNotificacion(
            "El contenido seleccionado del informe no es válido.",
            "error"
        );

        return false;
    }

    if (contenido.length === 0) {

        mostrarNotificacion(
            "Selecciona al menos un apartado para generar el informe.",
            "error"
        );

        return false;
    }

    return true;

}

/* SELECCIONAR Y DESMARCAR TODO EL INFORME */

function cambiarSeleccionInforme(estado) {

    document.querySelectorAll(
        'input[name="contenido-informe"]'
    ).forEach(casilla => {

        casilla.checked = estado;

    });

    actualizarContadorInforme();

}

document.getElementById("seleccionar-todo-informe")
    .addEventListener("click", function () {

        cambiarSeleccionInforme(true);

    });

document.getElementById("desmarcar-todo-informe")
    .addEventListener("click", function () {

        cambiarSeleccionInforme(false);

    });

/* ACTUALIZAR CONTADOR DEL INFORME */

function actualizarContadorInforme() {

    const total = document.querySelectorAll(
        'input[name="contenido-informe"]'
    ).length;

    const seleccionados = obtenerContenidoInforme().length;

    document.getElementById(
        "contador-contenido-informe"
    ).textContent =
        `${seleccionados} de ${total} apartados seleccionados`;

    const porcentaje =
        total > 0 ? (seleccionados / total) * 100 : 0;

    document.getElementById(
        "progreso-contenido-informe"
    ).style.width = porcentaje + "%";

}

document.querySelectorAll(
    'input[name="contenido-informe"]'
).forEach(casilla => {

    casilla.addEventListener(
        "change",
        actualizarContadorInforme
    );

});

actualizarContadorInforme();

/* RESUMEN FINANCIERO DEL INFORME */

function calcularResumenInforme(movimientosInforme) {

    let ingresos = 0;
    let gastos = 0;

    movimientosInforme.forEach(movimiento => {

        const cantidad = Math.round(
            Number(movimiento.cantidad) * 100
        );

        if (movimiento.tipo === "ingreso") {

            ingresos += cantidad;

        } else if (movimiento.tipo === "gasto") {

            gastos += cantidad;

        }

    });

    return {
        ingresos: ingresos / 100,
        gastos: gastos / 100,
        balance: (ingresos - gastos) / 100,
        totalMovimientos: movimientosInforme.length
    };

}

/* DATOS POR CATEGORÍA DEL INFORME */

function calcularCategoriasInforme(movimientosInforme, tipo) {

    const categorias = new Map();

    movimientosInforme.forEach(movimiento => {

        if (movimiento.tipo !== tipo) return;

        const categoria =
            movimiento.categoria || "Sin categoría";

        const cantidad = Math.round(
            Number(movimiento.cantidad) * 100
        );

        categorias.set(
            categoria,
            (categorias.get(categoria) || 0) + cantidad
        );

    });

    return Array.from(
        categorias,
        ([categoria, cantidad]) => ({
            categoria: categoria,
            cantidad: cantidad / 100
        })
    ).sort((a, b) => b.cantidad - a.cantidad);

}

/* PORCENTAJES POR CATEGORÍA DEL INFORME */

function calcularPorcentajesInforme(categorias) {

    const total = categorias.reduce(
        (suma, categoria) => suma + categoria.cantidad,
        0
    );

    return categorias.map(categoria => ({

        ...categoria,

        porcentaje: total > 0
            ? Number(
                ((categoria.cantidad / total) * 100).toFixed(2)
            )
            : 0

    }));

}

/* EVOLUCIÓN FINANCIERA DEL INFORME */

function calcularEvolucionInforme(movimientosInforme) {

    const meses = new Map();

    movimientosInforme.forEach(movimiento => {

        if (!movimiento.fecha) return;

        const partes = movimiento.fecha.split("/");

        if (partes.length !== 3) return;

        const mes = partes[1].padStart(2, "0");
        const anio = partes[2];

        const clave = `${anio}-${mes}`;

        if (!meses.has(clave)) {

            meses.set(clave, {
                ingresos: 0,
                gastos: 0
            });

        }

        const datos = meses.get(clave);

        const cantidad = Math.round(
            Number(movimiento.cantidad) * 100
        );

        if (movimiento.tipo === "ingreso") {

            datos.ingresos += cantidad;

        } else if (movimiento.tipo === "gasto") {

            datos.gastos += cantidad;

        }

    });

    return Array.from(meses.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([mes, datos]) => ({

            mes: mes,
            ingresos: datos.ingresos / 100,
            gastos: datos.gastos / 100,
            balance: (datos.ingresos - datos.gastos) / 100

        }));

}

/* DATOS GENERALES DE LOS GRÁFICOS DEL INFORME */

function calcularGraficosInforme(movimientosInforme) {

    const resumen = calcularResumenInforme(
        movimientosInforme
    );

    const ingresosPorCategoria = calcularPorcentajesInforme(
        calcularCategoriasInforme(
            movimientosInforme,
            "ingreso"
        )
    );

    const gastosPorCategoria = calcularPorcentajesInforme(
        calcularCategoriasInforme(
            movimientosInforme,
            "gasto"
        )
    );

    const evolucion = calcularEvolucionInforme(
        movimientosInforme
    );

    return {

        ingresos: resumen.ingresos,

        gastos: resumen.gastos,

        balance: resumen.balance,

        ingresosPorCategoria,

        gastosPorCategoria,

        evolucion

    };

}

/* PRESUPUESTO MENSUAL DEL INFORME */

function calcularPresupuestoInforme() {

    const limite = Number(
        localStorage.getItem("presupuesto") || 0
    );

    const hoy = new Date();

    const desde = convertirFechaInformeISO(
        new Date(hoy.getFullYear(), hoy.getMonth(), 1)
    );

    const hasta = convertirFechaInformeISO(
        new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
    );

    const movimientosMes = obtenerMovimientosInforme({
        periodo: "mensual",
        desde,
        hasta
    });

    const gastado = calcularResumenInforme(
        movimientosMes
    ).gastos;

    const disponible = Math.round(
        (limite - gastado) * 100
    ) / 100;

    const porcentaje = limite > 0
        ? Number(((gastado / limite) * 100).toFixed(2))
        : 0;

    let estado = "Sin presupuesto";

    if (limite > 0) {

        if (gastado > limite) {
            estado = "Superado";
        } else if (gastado === limite) {
            estado = "Agotado";
        } else if (porcentaje >= 80) {
            estado = "Cerca del límite";
        } else {
            estado = "Dentro del presupuesto";
        }

    }

    return {
        limite,
        gastado,
        disponible: limite > 0 ? disponible : null,
        porcentaje,
        estado,
        desde,
        hasta
    };

}

/* PRESUPUESTOS POR CATEGORÍA DEL INFORME */

function calcularPresupuestosCategoriasInforme() {

    const periodo = calcularPresupuestoInforme();

    const movimientosMes = obtenerMovimientosInforme({
        periodo: "mensual",
        desde: periodo.desde,
        hasta: periodo.hasta
    });

    const gastosCategorias = calcularCategoriasInforme(
        movimientosMes,
        "gasto"
    );

    return presupuestosCategorias.map(presupuesto => {

        const limite = Number(presupuesto.limite);

        const categoria = presupuesto.categoria;

        const datos = gastosCategorias.find(
            gasto => gasto.categoria === categoria
        );

        const gastado = datos ? datos.cantidad : 0;

        const disponible = Math.round(
            (limite - gastado) * 100
        ) / 100;

        const porcentaje = limite > 0
            ? Number(((gastado / limite) * 100).toFixed(2))
            : 0;

        let estado = "Dentro del presupuesto";

        if (limite <= 0) {
            estado = "Sin presupuesto";
        } else if (gastado > limite) {
            estado = "Superado";
        } else if (gastado === limite) {
            estado = "Agotado";
        } else if (porcentaje >= 80) {
            estado = "Cerca del límite";
        }

        return {
            categoria,
            limite,
            gastado,
            disponible: limite > 0 ? disponible : null,
            porcentaje,
            estado
        };

    });

}

/* METAS DE AHORRO DEL INFORME */

function calcularMetasInforme() {

    const metas = metasAhorro.map(meta => {

        const objetivo = Number(meta.objetivo);
        const ahorrado = Number(meta.ahorrado);

        const restante = Math.max(
            0,
            Math.round((objetivo - ahorrado) * 100) / 100
        );

        const porcentaje = objetivo > 0
            ? Number(((ahorrado / objetivo) * 100).toFixed(2))
            : 0;

        return {
            nombre: meta.nombre,
            objetivo,
            ahorrado,
            restante,
            porcentaje,
            fechaLimite: meta.fechaLimite || null,
            estado: ahorrado >= objetivo
                ? "Completada"
                : "En progreso"
        };

    });

    const totalObjetivos = metas.reduce(
        (total, meta) =>
            total + Math.round(meta.objetivo * 100),
        0
    ) / 100;

    const totalAhorrado = metas.reduce(
        (total, meta) =>
            total + Math.round(meta.ahorrado * 100),
        0
    ) / 100;

    const completadas = metas.filter(
        meta => meta.estado === "Completada"
    ).length;

    return {
        totalMetas: metas.length,
        totalObjetivos,
        totalAhorrado,
        totalRestante: Math.round(
            (totalObjetivos - totalAhorrado) * 100
        ) / 100,
        completadas,
        activas: metas.length - completadas,
        metas
    };

}

/* MOVIMIENTOS RECURRENTES DEL INFORME */

function calcularRecurrentesInforme() {

    const recurrentes = movimientosRecurrentes.map(movimiento => {

        return {
            descripcion: movimiento.descripcion,
            cantidad: Number(movimiento.cantidad),
            tipo: movimiento.tipo,
            categoria: movimiento.categoria,
            frecuencia: movimiento.frecuencia,
            fechaInicio: movimiento.fechaInicio,
            proximaFecha: movimiento.proximaFecha,
            activo: movimiento.activo,
            estado: movimiento.activo
                ? "Activo"
                : "Pausado"
        };

    });

    const activos = recurrentes.filter(
        movimiento => movimiento.activo
    );

    return {
        totalRecurrentes: recurrentes.length,

        totalActivos: activos.length,

        totalPausados:
            recurrentes.length - activos.length,

        ingresosActivos: activos.filter(
            movimiento => movimiento.tipo === "ingreso"
        ).length,

        gastosActivos: activos.filter(
            movimiento => movimiento.tipo === "gasto"
        ).length,

        recurrentes
    };

}

/* HISTORIAL DE MOVIMIENTOS DEL INFORME */

function calcularHistorialInforme(movimientosInforme) {

    return movimientosInforme.map(movimiento => {

        const partes = (movimiento.fecha || "").split("/");

        const fechaISO = partes.length === 3
            ? `${partes[2]}-${partes[1].padStart(2, "0")}-${partes[0].padStart(2, "0")}`
            : "";

        return {
            descripcion: movimiento.descripcion,
            categoria: movimiento.categoria || "Sin categoría",
            tipo: movimiento.tipo,
            cantidad: Number(movimiento.cantidad),
            fecha: movimiento.fecha || "",
            hora: movimiento.hora || "",
            fechaISO
        };

    }).sort((a, b) => {

        const compararFecha =
            b.fechaISO.localeCompare(a.fechaISO);

        if (compararFecha !== 0) {

            return compararFecha;

        }

        return b.hora.localeCompare(a.hora);

    });

}

/* PREPARAR TODOS LOS DATOS DEL INFORME */

function prepararDatosInforme() {

    const periodo = obtenerPeriodoInforme();

    const contenido = obtenerContenidoInforme();

    if (!validarPeriodoInforme(periodo)) {
        return null;
    }

    if (!validarContenidoInforme(contenido)) {
        return null;
    }

    const movimientosInforme =
        obtenerMovimientosInforme(periodo);

    const datos = {
        aplicacion: "MiControl 2.0",
        fechaGeneracion: new Date().toISOString(),
        moneda: monedaActual,
        periodo,
        contenido
    };

    if (contenido.includes("resumen")) {
        datos.resumen =
            calcularResumenInforme(movimientosInforme);
    }

    if (contenido.includes("graficos")) {
        datos.graficos =
            calcularGraficosInforme(movimientosInforme);
    }

    if (contenido.includes("presupuesto")) {
        datos.presupuesto =
            calcularPresupuestoInforme();
    }

    if (contenido.includes("categorias")) {
        datos.categorias =
            calcularPresupuestosCategoriasInforme();
    }

    if (contenido.includes("metas")) {
        datos.metas =
            calcularMetasInforme();
    }

    if (contenido.includes("recurrentes")) {
        datos.recurrentes =
            calcularRecurrentesInforme();
    }

    if (contenido.includes("historial")) {
        datos.historial =
            calcularHistorialInforme(movimientosInforme);
    }

    return datos;

}

/* ==========================================
   GENERACIÓN DE INFORMES PDF
========================================== */

/* CONFIGURACIÓN DEL INFORME PDF */

const configuracionPDF = {

    formato: "a4",
    orientacion: "portrait",
    unidad: "mm",

    margen: 15,

    colores: {
        principal: [15, 23, 42],
        secundario: [37, 99, 235],
        texto: [30, 41, 59],
        gris: [100, 116, 139],
        fondo: [248, 250, 252],
        borde: [226, 232, 240],
        ingreso: [22, 163, 74],
        gasto: [220, 38, 38],
        advertencia: [245, 158, 11],
        blanco: [255, 255, 255]
    }

};

/* CREAR DOCUMENTO PDF */

function crearDocumentoPDF() {

    if (typeof window.jspdf?.jsPDF !== "function") {

        mostrarNotificacion(
            "No se pudo cargar la biblioteca PDF.",
            "error"
        );

        return null;

    }

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({

        orientation: configuracionPDF.orientacion,
        unit: configuracionPDF.unidad,
        format: configuracionPDF.formato,
        compress: true

    });

    pdf.setProperties({

        title: "Informe financiero - MiControl 2.0",
        subject: "Informe financiero personal",
        author: "MiControl 2.0",
        creator: "MiControl 2.0"

    });

    return pdf;

}

/* ENCABEZADO DEL INFORME PDF */

function dibujarEncabezadoPDF(pdf) {

    const colores = configuracionPDF.colores;

    const ancho = pdf.internal.pageSize.getWidth();

    const margen = configuracionPDF.margen;

    // Fondo del encabezado
    pdf.setFillColor(...colores.principal);
    pdf.rect(0, 0, ancho, 48, "F");

    // Línea azul inferior
    pdf.setFillColor(...colores.secundario);
    pdf.rect(0, 48, ancho, 2, "F");

    // Nombre de la aplicación
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(26);
    pdf.setTextColor(...colores.blanco);
    pdf.text("MiControl", margen, 17);

    // Versión
    pdf.setFontSize(10);
    pdf.setTextColor(147, 197, 253);
    pdf.text("VERSION 2.0", ancho - margen, 15, {
        align: "right"
    });

    // Título del documento
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.setTextColor(...colores.blanco);
    pdf.text("Informe financiero", margen, 30);

    // Subtítulo
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(203, 213, 225);
    pdf.text(
        "Organiza tu dinero de forma sencilla",
        margen,
        39
    );

    return 60;

}

/* INFORMACIÓN DEL PERIODO DEL PDF */

function dibujarPeriodoPDF(pdf, datos, y) {

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();
    const anchoDisponible = ancho - margen * 2;

    const nombresPeriodos = {
        semanal: "Semanal",
        mensual: "Mensual",
        anual: "Anual",
        todos: "Todo el historial",
        personalizado: "Personalizado"
    };

    const nombrePeriodo =
        nombresPeriodos[datos.periodo.periodo];

    const intervalo = datos.periodo.periodo === "todos"
        ? "Todos los movimientos registrados"
        : formatearFechaPDF(datos.periodo.desde) +
        " - " +
        formatearFechaPDF(datos.periodo.hasta);

    const fechaGeneracion =
        formatearFechaHoraPDF(datos.fechaGeneracion);

    // Fondo y borde de la tarjeta
    pdf.setFillColor(...colores.fondo);
    pdf.setDrawColor(...colores.borde);

    pdf.roundedRect(
        margen, y,
        anchoDisponible, 38,
        3, 3, "FD"
    );

    // Título
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...colores.principal);

    pdf.text("Información del informe", margen + 5, y + 8);

    // Información
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.texto);

    pdf.text("Periodo: " + nombrePeriodo, margen + 5, y + 16);

    pdf.text("Fechas: " + intervalo, margen + 5, y + 22);

    pdf.text("Generado: " + fechaGeneracion, margen + 5, y + 28);

    pdf.text("Moneda: " + datos.moneda, margen + 5, y + 34);

    return y + 48;

}

/* PIE DE PÁGINA DEL INFORME PDF */

function dibujarPiePaginaPDF(pdf) {

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();
    const alto = pdf.internal.pageSize.getHeight();

    const totalPaginas = pdf.getNumberOfPages();

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {

        pdf.setPage(pagina);

        // Línea separadora
        pdf.setDrawColor(...colores.borde);
        pdf.setLineWidth(0.3);

        pdf.line(
            margen,
            alto - 17,
            ancho - margen,
            alto - 17
        );

        // Texto inferior
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(...colores.gris);

        pdf.text(
            "MiControl 2.0 | Documento privado",
            margen,
            alto - 10
        );

        // Numeración automática
        pdf.text(
            "Página " + pagina + " de " + totalPaginas,
            ancho - margen,
            alto - 10,
            { align: "right" }
        );

    }

}

/* TARJETAS DEL RESUMEN FINANCIERO PDF */

function dibujarTarjetaResumenPDF(
    pdf, x, y, ancho, titulo, valor, color
) {

    const colores = configuracionPDF.colores;

    // Fondo y borde
    pdf.setFillColor(...colores.fondo);
    pdf.setDrawColor(...colores.borde);

    pdf.roundedRect(
        x, y, ancho, 27,
        3, 3, "FD"
    );

    // Título de la tarjeta
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.gris);

    pdf.text(titulo, x + 5, y + 9);

    // Valor de la tarjeta
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.setTextColor(...color);

    while (
        pdf.getTextWidth(String(valor)) > ancho - 10 &&
        pdf.getFontSize() > 8
    ) {
        pdf.setFontSize(pdf.getFontSize() - 1);
    }

    pdf.text(String(valor), x + 5, y + 20);

}

/* DIBUJAR RESUMEN FINANCIERO PDF */

function dibujarResumenPDF(pdf, datos, y) {

    if (!datos.resumen) return y;

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();
    const separacion = 6;

    const anchoTarjeta =
        (ancho - margen * 2 - separacion) / 2;

    const resumen = datos.resumen;

    // Título del apartado
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.setTextColor(...colores.principal);

    pdf.text("Resumen financiero", margen, y);

    // Línea decorativa
    pdf.setDrawColor(...colores.secundario);
    pdf.setLineWidth(0.8);
    pdf.line(margen, y + 3, margen + 25, y + 3);

    y += 9;

    // Color del balance
    const colorBalance = resumen.balance > 0
        ? colores.ingreso
        : resumen.balance < 0
            ? colores.gasto
            : colores.gris;

    // Tarjeta de ingresos
    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Ingresos totales",
        formatearMonedaPDF(resumen.ingresos, datos.moneda),
        colores.ingreso
    );

    // Tarjeta de gastos
    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Gastos totales",
        formatearMonedaPDF(resumen.gastos, datos.moneda),
        colores.gasto
    );

    // Segunda fila
    y += 33;

    // Tarjeta de balance
    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Balance del periodo",
        formatearMonedaPDF(resumen.balance, datos.moneda),
        colorBalance
    );

    // Tarjeta de movimientos
    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Total de movimientos",
        resumen.totalMovimientos,
        colores.secundario
    );

    return y + 37;

}

/* FORMATO DE MONEDAS Y FECHAS DEL PDF */

function formatearMonedaPDF(cantidad, moneda) {

    return new Intl.NumberFormat("es-ES", {

        style: "currency",
        currency: moneda,
        currencyDisplay: "symbol",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2

    }).format(cantidad).replace(/[\u00A0\u202F]/g, " ");

}


function formatearFechaPDF(fecha) {

    if (!fecha) return "No disponible";

    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {

        return fecha.split("-").reverse().join("/");

    }

    return fecha;

}


function formatearFechaHoraPDF(fecha) {

    if (!fecha) return "No disponible";

    const fechaConvertida = new Date(fecha);

    if (isNaN(fechaConvertida.getTime())) {

        return "Fecha no válida";

    }

    return fechaConvertida.toLocaleString("es-ES", {

        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"

    });

}

/* GENERADOR PRINCIPAL DEL INFORME PDF */

function generarDocumentoInformePDF(datos) {

    if (!datos) return null;

    const pdf = crearDocumentoPDF();

    if (!pdf) return null;

    // Encabezado del documento
    let y = dibujarEncabezadoPDF(pdf);

    // Información del periodo
    y = dibujarPeriodoPDF(pdf, datos, y);

    // Resumen financiero
    if (datos.contenido.includes("resumen")) {

        y = dibujarResumenPDF(pdf, datos, y);

    }

    if (datos.contenido.includes("graficos")) {

        y = dibujarGraficosPDF(pdf, datos, y);

    }

    if (datos.contenido.includes("presupuesto")) {

        y = dibujarPresupuestoPDF(pdf, datos, y);

    }

    if (datos.contenido.includes("categorias")) {

        y = dibujarPresupuestosCategoriasPDF(pdf, datos, y);

    }

    if (datos.contenido.includes("metas")) {

        y = dibujarMetasPDF(pdf, datos, y);

    }

    if (datos.contenido.includes("recurrentes")) {

        y = dibujarRecurrentesPDF(pdf, datos, y);

    }

    if (datos.contenido.includes("historial")) {

        y = dibujarHistorialPDF(pdf, datos, y);

    }

    // Pie de página y numeración
    dibujarPiePaginaPDF(pdf);

    return pdf;

}

/* CONFIGURACIÓN DE GRÁFICOS PARA PDF */

const configuracionGraficosPDF = {

    ancho: 1200,
    alto: 650,

    colores: {

        ingresos: "#16a34a",
        gastos: "#dc2626",
        balance: "#2563eb",

        texto: "#1e293b",
        gris: "#64748b",
        cuadricula: "#e2e8f0",
        fondo: "#ffffff",

        categorias: [
            "#2563eb",
            "#16a34a",
            "#f59e0b",
            "#8b5cf6",
            "#14b8a6",
            "#ec4899",
            "#f97316",
            "#06b6d4",
            "#6366f1",
            "#84cc16",
            "#64748b",
            "#dc2626"
        ]

    },

    fuente: "Arial",

    resolucion: 2

};

/* OPCIONES COMUNES DE LOS GRÁFICOS PDF */

function obtenerOpcionesGraficosPDF() {

    const config = configuracionGraficosPDF;

    return {

        responsive: false,

        maintainAspectRatio: false,

        animation: false,

        devicePixelRatio: config.resolucion,

        events: [],

        color: config.colores.texto,

        font: {

            family: config.fuente,
            size: 18

        },

        layout: {

            padding: 25

        },

        plugins: {

            legend: {

                display: true,
                position: "bottom",

                labels: {

                    color: config.colores.texto,

                    padding: 20,

                    usePointStyle: true,

                    font: {

                        family: config.fuente,
                        size: 18

                    }

                }

            },

            tooltip: {

                enabled: false

            },

            title: {

                display: false

            }

        }

    };

}

/* CONVERTIR GRÁFICOS EN IMÁGENES PARA PDF */

function convertirGraficoImagenPDF(configuracion) {

    const config = configuracionGraficosPDF;

    // Comprobar que Chart.js está disponible
    if (typeof Chart !== "function") {

        throw new Error("No se pudo cargar Chart.js.");

    }

    // Crear un canvas temporal
    const canvas = document.createElement("canvas");

    canvas.width = config.ancho;
    canvas.height = config.alto;

    // Plugin para aplicar un fondo blanco
    const fondoBlanco = {

        id: "fondoBlancoPDF",

        beforeDraw(chart) {

            const { ctx, width, height } = chart;

            ctx.save();

            ctx.globalCompositeOperation = "destination-over";

            ctx.fillStyle = config.colores.fondo;

            ctx.fillRect(0, 0, width, height);

            ctx.restore();

        }

    };

    let grafico = null;

    try {

        // Generar el gráfico temporal
        grafico = new Chart(canvas, {

            ...configuracion,

            plugins: [
                ...(configuracion.plugins || []),
                fondoBlanco
            ]

        });

        // Convertir el gráfico en imagen PNG
        return grafico.toBase64Image("image/png");

    } finally {

        // Liberar los recursos utilizados
        if (grafico) {

            grafico.destroy();

        }

        canvas.remove();

    }

}

/* CONFIGURACIÓN DE EJES PARA GRÁFICOS PDF */

function obtenerEjesGraficosPDF(moneda) {

    const config = configuracionGraficosPDF;

    return {

        x: {

            ticks: {

                color: config.colores.texto,

                font: {
                    family: config.fuente,
                    size: 24
                }

            },

            grid: {
                display: false
            },

            border: {
                color: config.colores.cuadricula
            }

        },

        y: {

            beginAtZero: true,

            ticks: {

                color: config.colores.texto,

                font: {
                    family: config.fuente,
                    size: 22
                },

                callback: function (valor) {

                    return formatearMonedaPDF(valor, moneda);

                }

            },

            grid: {
                color: config.colores.cuadricula
            },

            border: {
                color: config.colores.cuadricula
            }

        }

    };

}

/* GRÁFICO DE INGRESOS Y GASTOS PDF */

function generarGraficoIngresosGastosPDF(datos) {

    const config = configuracionGraficosPDF;

    const opciones = obtenerOpcionesGraficosPDF();

    opciones.scales = obtenerEjesGraficosPDF(datos.moneda);

    opciones.plugins.legend.display = false;

    return convertirGraficoImagenPDF({

        type: "bar",

        data: {

            labels: ["Ingresos", "Gastos"],

            datasets: [{

                label: "Importe",

                data: [
                    datos.graficos.ingresos,
                    datos.graficos.gastos
                ],

                backgroundColor: [
                    config.colores.ingresos,
                    config.colores.gastos
                ],

                borderRadius: 12,

                borderSkipped: false,

                maxBarThickness: 280

            }]

        },

        options: opciones

    });

}

/* GRÁFICO DE GASTOS POR CATEGORÍA PDF */

function generarGraficoGastosCategoriasPDF(datos) {

    const config = configuracionGraficosPDF;

    const categorias = datos.graficos.gastosPorCategoria;

    if (!categorias.length) return null;

    const opciones = obtenerOpcionesGraficosPDF();

    opciones.cutout = "65%";

    opciones.plugins.legend.labels.font.size = 24;

    return convertirGraficoImagenPDF({

        type: "doughnut",

        data: {

            labels: categorias.map(categoria =>

                categoria.categoria + " (" +
                categoria.porcentaje.toLocaleString("es-ES") +
                "%)"

            ),

            datasets: [{

                data: categorias.map(categoria =>
                    categoria.cantidad
                ),

                backgroundColor: categorias.map((categoria, i) =>

                    config.colores.categorias[
                    i % config.colores.categorias.length
                    ]

                ),

                borderColor: config.colores.fondo,

                borderWidth: 4,

                hoverOffset: 0

            }]

        },

        options: opciones

    });

}

/* GRÁFICO DE INGRESOS POR CATEGORÍA PDF */

function generarGraficoIngresosCategoriasPDF(datos) {

    const config = configuracionGraficosPDF;

    const categorias = datos.graficos.ingresosPorCategoria;

    if (!categorias.length) return null;

    const opciones = obtenerOpcionesGraficosPDF();

    opciones.cutout = "65%";

    opciones.plugins.legend.labels.font.size = 24;

    return convertirGraficoImagenPDF({

        type: "doughnut",

        data: {

            labels: categorias.map(categoria =>

                categoria.categoria + " (" +
                categoria.porcentaje.toLocaleString("es-ES") +
                "%)"

            ),

            datasets: [{

                data: categorias.map(categoria =>
                    categoria.cantidad
                ),

                backgroundColor: categorias.map((categoria, i) =>

                    config.colores.categorias[
                    (i + 1) % config.colores.categorias.length
                    ]

                ),

                borderColor: config.colores.fondo,

                borderWidth: 4,

                hoverOffset: 0

            }]

        },

        options: opciones

    });

}

/* GRÁFICO DE EVOLUCIÓN FINANCIERA PDF */

function generarGraficoEvolucionPDF(datos) {

    const config = configuracionGraficosPDF;

    const evolucion = datos.graficos.evolucion;

    if (!evolucion.length) return null;

    const opciones = obtenerOpcionesGraficosPDF();

    opciones.scales = obtenerEjesGraficosPDF(datos.moneda);
    opciones.scales.x.offset = evolucion.length === 1;

    opciones.plugins.legend.labels.font.size = 24;

    return convertirGraficoImagenPDF({

        type: "line",

        data: {

            labels: evolucion.map(item => {

                const [anio, mes] = item.mes.split("-");

                return mes + "/" + anio;

            }),

            datasets: [

                {

                    label: "Ingresos",

                    data: evolucion.map(item => item.ingresos),

                    borderColor: config.colores.ingresos,

                    backgroundColor: config.colores.ingresos,

                    borderWidth: 5,

                    pointRadius: 6,

                    tension: 0.3,

                    fill: false

                },

                {

                    label: "Gastos",

                    data: evolucion.map(item => item.gastos),

                    borderColor: config.colores.gastos,

                    backgroundColor: config.colores.gastos,

                    borderWidth: 5,

                    pointRadius: 6,

                    tension: 0.3,

                    fill: false

                },

                {

                    label: "Balance",

                    data: evolucion.map(item => item.balance),

                    borderColor: config.colores.balance,

                    backgroundColor: config.colores.balance,

                    borderWidth: 5,

                    pointRadius: 6,

                    tension: 0.3,

                    fill: false

                }

            ]

        },

        options: opciones

    });

}

/* ENCABEZADO DE PÁGINAS ADICIONALES PDF */

function dibujarEncabezadoSecundarioPDF(pdf, titulo) {

    const colores = configuracionPDF.colores;

    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();

    pdf.setFillColor(...colores.principal);

    pdf.rect(0, 0, ancho, 24, "F");

    pdf.setFillColor(...colores.secundario);

    pdf.rect(0, 24, ancho, 2, "F");

    pdf.setFont("helvetica", "bold");

    pdf.setFontSize(18);

    pdf.setTextColor(...colores.blanco);

    pdf.text("MiControl", margen, 11);

    pdf.setFont("helvetica", "normal");

    pdf.setFontSize(11);

    pdf.text(titulo, margen, 19);

    pdf.setFontSize(9);

    pdf.setTextColor(147, 197, 253);

    pdf.text("VERSION 2.0", ancho - margen, 11, {
        align: "right"
    });

    return 36;

}

/* INSERTAR GRÁFICOS EN EL DOCUMENTO PDF */

function dibujarGraficoPDF(pdf, titulo, imagen, y) {

    const colores = configuracionPDF.colores;

    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();

    const alto = pdf.internal.pageSize.getHeight();

    const anchoGrafico = ancho - margen * 2;

    const altoGrafico = anchoGrafico *
        configuracionGraficosPDF.alto /
        configuracionGraficosPDF.ancho;

    const espacioNecesario = imagen ? altoGrafico + 16 : 26;

    if (y + espacioNecesario > alto - 22) {

        pdf.addPage();

        y = dibujarEncabezadoSecundarioPDF(
            pdf,
            "Análisis financiero"
        );

    }

    pdf.setFont("helvetica", "bold");

    pdf.setFontSize(13);

    pdf.setTextColor(...colores.principal);

    pdf.text(titulo, margen, y);

    if (imagen) {

        pdf.addImage(
            imagen,
            "PNG",
            margen,
            y + 6,
            anchoGrafico,
            altoGrafico
        );

    } else {

        pdf.setFont("helvetica", "normal");

        pdf.setFontSize(10);

        pdf.setTextColor(...colores.gris);

        pdf.text(
            "No hay datos disponibles para este gráfico.",
            margen,
            y + 12
        );

    }

    y += espacioNecesario;

    pdf.setDrawColor(...colores.borde);

    pdf.setLineWidth(0.3);

    pdf.line(margen, y - 3, ancho - margen, y - 3);

    return y;

}

/* SECCIÓN DE GRÁFICOS FINANCIEROS PDF */

function dibujarGraficosPDF(pdf, datos, y) {

    if (!datos.graficos) return y;

    pdf.addPage();

    y = dibujarEncabezadoSecundarioPDF(
        pdf,
        "Análisis financiero"
    );

    const graficos = [

        {
            titulo: "Ingresos y gastos",
            generar: generarGraficoIngresosGastosPDF
        },

        {
            titulo: "Gastos por categoría",
            generar: generarGraficoGastosCategoriasPDF
        },

        {
            titulo: "Ingresos por categoría",
            generar: generarGraficoIngresosCategoriasPDF
        },

        {
            titulo: "Evolución financiera",
            generar: generarGraficoEvolucionPDF
        }

    ];

    for (const grafico of graficos) {

        const imagen = grafico.generar(datos);

        y = dibujarGraficoPDF(
            pdf,
            grafico.titulo,
            imagen,
            y
        );

    }

    return y;

}

/* CONTROL DE ESPACIO Y PAGINACIÓN PDF */

function asegurarEspacioPDF(pdf, y, espacioNecesario, titulo) {

    const alto = pdf.internal.pageSize.getHeight();

    const margenInferior = 22;

    if (y + espacioNecesario > alto - margenInferior) {

        pdf.addPage();

        y = dibujarEncabezadoSecundarioPDF(
            pdf,
            titulo
        );

    }

    return y;

}

/* TÍTULOS DE APARTADOS PDF */

function dibujarTituloApartadoPDF(pdf, titulo, y) {

    const colores = configuracionPDF.colores;

    const margen = configuracionPDF.margen;

    y = asegurarEspacioPDF(pdf, y, 35, titulo);

    pdf.setFont("helvetica", "bold");

    pdf.setFontSize(15);

    pdf.setTextColor(...colores.principal);

    pdf.text(titulo, margen, y);

    pdf.setDrawColor(...colores.secundario);

    pdf.setLineWidth(0.8);

    pdf.line(
        margen,
        y + 3,
        margen + 25,
        y + 3
    );

    return y + 12;

}

/* ENCABEZADOS DE TABLAS PDF */

function dibujarEncabezadoTablaPDF(pdf, columnas, y) {

    const colores = configuracionPDF.colores;

    const margen = configuracionPDF.margen;

    const altura = 10;

    const anchoTotal = columnas.reduce(
        (total, columna) => total + columna.ancho,
        0
    );

    pdf.setFillColor(...colores.principal);

    pdf.rect(
        margen,
        y,
        anchoTotal,
        altura,
        "F"
    );

    pdf.setFont("helvetica", "bold");

    pdf.setFontSize(9);

    pdf.setTextColor(...colores.blanco);

    let x = margen;

    columnas.forEach(columna => {

        const derecha = columna.alineacion === "right";

        const posicionX = derecha
            ? x + columna.ancho - 3
            : x + 3;

        pdf.text(
            columna.titulo,
            posicionX,
            y + 6.5,
            {
                align: derecha ? "right" : "left"
            }
        );

        x += columna.ancho;

    });

    return y + altura;

}

/* FILAS DE TABLAS PDF */

function dibujarFilaTablaPDF(pdf, columnas, fila, y, indice) {

    const colores = configuracionPDF.colores;

    const margen = configuracionPDF.margen;

    const anchoTotal = columnas.reduce(
        (total, columna) => total + columna.ancho,
        0
    );

    pdf.setFont("helvetica", "normal");

    pdf.setFontSize(9);

    const textos = columnas.map(columna => {

        const valor = fila[columna.clave] ?? "";

        const lineas = pdf.splitTextToSize(
            String(valor),
            columna.ancho - 6
        );

        if (lineas.length > 12) {
            return [...lineas.slice(0, 11), "..."];
        }

        return lineas;

    });

    const maximoLineas = Math.max(
        1,
        ...textos.map(texto => texto.length)
    );

    const altura = Math.max(
        10,
        maximoLineas * 4 + 6
    );

    const fondo = indice % 2 === 0
        ? colores.fondo
        : colores.blanco;

    pdf.setFillColor(...fondo);

    pdf.rect(
        margen,
        y,
        anchoTotal,
        altura,
        "F"
    );

    let x = margen;

    columnas.forEach((columna, i) => {

        const derecha = columna.alineacion === "right";

        const posicionX = derecha
            ? x + columna.ancho - 3
            : x + 3;

        const color = typeof columna.color === "function"
            ? columna.color(fila)
            : colores.texto;

        pdf.setTextColor(...color);

        textos[i].forEach((linea, numeroLinea) => {

            pdf.text(
                linea,
                posicionX,
                y + 6 + numeroLinea * 4,
                {
                    align: derecha ? "right" : "left"
                }
            );

        });

        x += columna.ancho;

    });

    pdf.setDrawColor(...colores.borde);

    pdf.setLineWidth(0.2);

    pdf.line(
        margen,
        y + altura,
        margen + anchoTotal,
        y + altura
    );

    return y + altura;

}

/* CALCULAR ALTURA DE FILAS PDF */

function calcularAlturaFilaTablaPDF(pdf, columnas, fila) {

    pdf.setFont("helvetica", "normal");

    pdf.setFontSize(9);

    const textos = columnas.map(columna => {

        const valor = fila[columna.clave] ?? "";

        const lineas = pdf.splitTextToSize(
            String(valor),
            columna.ancho - 6
        );

        if (lineas.length > 12) {
            return [...lineas.slice(0, 11), "..."];
        }

        return lineas;

    });

    const maximoLineas = Math.max(
        1,
        ...textos.map(texto => texto.length)
    );

    return Math.max(
        10,
        maximoLineas * 4 + 6
    );

}

/* GENERADOR AUTOMÁTICO DE TABLAS PDF */

function dibujarTablaPDF(pdf, titulo, columnas, filas, y) {

    const colores = configuracionPDF.colores;

    const margen = configuracionPDF.margen;

    const alto = pdf.internal.pageSize.getHeight();

    const limiteInferior = alto - 22;

    if (!filas.length) {

        y = dibujarTituloApartadoPDF(pdf, titulo, y);

        pdf.setFont("helvetica", "normal");

        pdf.setFontSize(10);

        pdf.setTextColor(...colores.gris);

        pdf.text(
            "No hay datos disponibles.",
            margen,
            y
        );

        return y + 15;

    }

    // Comprobar que ninguna fila supere una página completa

    const alturas = filas.map(fila =>
        calcularAlturaFilaTablaPDF(pdf, columnas, fila)
    );

    const alturaMaxima = limiteInferior - 58;

    if (alturas.some(altura => altura > alturaMaxima)) {

        throw new Error(
            "Una fila contiene demasiado texto para el PDF."
        );

    }

    // Reservar espacio para el título y la primera fila

    y = asegurarEspacioPDF(
        pdf,
        y,
        Math.max(35, 22 + alturas[0]),
        titulo
    );

    y = dibujarTituloApartadoPDF(pdf, titulo, y);

    y = dibujarEncabezadoTablaPDF(pdf, columnas, y);

    // Dibujar todas las filas

    filas.forEach((fila, indice) => {

        const alturaFila = alturas[indice];

        if (y + alturaFila > limiteInferior) {

            pdf.addPage();

            y = dibujarEncabezadoSecundarioPDF(
                pdf,
                titulo
            );

            y = dibujarTituloApartadoPDF(
                pdf,
                titulo + " (continuación)",
                y
            );

            y = dibujarEncabezadoTablaPDF(
                pdf,
                columnas,
                y
            );

        }

        y = dibujarFilaTablaPDF(
            pdf,
            columnas,
            fila,
            y,
            indice
        );

    });

    return y + 12;

}

/* BARRA DE PROGRESO PDF */

function dibujarBarraProgresoPDF(
    pdf, x, y, ancho, porcentaje, color
) {

    const colores = configuracionPDF.colores;

    const altura = 5;

    const progreso = Math.min(
        100,
        Math.max(0, porcentaje)
    );

    // Fondo de la barra

    pdf.setFillColor(...colores.borde);

    pdf.roundedRect(
        x,
        y,
        ancho,
        altura,
        2.5,
        2.5,
        "F"
    );

    // Progreso completado

    if (progreso > 0) {

        const anchoProgreso = ancho * progreso / 100;

        const radio = Math.min(
            2.5,
            anchoProgreso / 2
        );

        pdf.setFillColor(...color);

        pdf.roundedRect(
            x,
            y,
            anchoProgreso,
            altura,
            radio,
            radio,
            "F"
        );

    }

    return y + altura;

}

/* PRESUPUESTO MENSUAL PDF */

function dibujarPresupuestoPDF(pdf, datos, y) {

    if (!datos.presupuesto) return y;

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();
    const anchoDisponible = ancho - margen * 2;

    const separacion = 6;
    const anchoTarjeta = (anchoDisponible - separacion) / 2;

    const presupuesto = datos.presupuesto;

    const tienePresupuesto = presupuesto.limite > 0;

    // Determinar el color del estado

    let colorEstado = colores.gris;

    if (tienePresupuesto) {

        if (presupuesto.porcentaje >= 100) {
            colorEstado = colores.gasto;
        } else if (presupuesto.porcentaje >= 80) {
            colorEstado = colores.advertencia;
        } else {
            colorEstado = colores.ingreso;
        }

    }

    // Reservar espacio para todo el apartado

    y = asegurarEspacioPDF(
        pdf, y, 125, "Presupuesto mensual"
    );

    y = dibujarTituloApartadoPDF(
        pdf, "Presupuesto mensual", y
    );

    // Mostrar el periodo del presupuesto

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.gris);

    pdf.text(
        "Mes actual: " +
        formatearFechaPDF(presupuesto.desde) +
        " - " +
        formatearFechaPDF(presupuesto.hasta),
        margen,
        y
    );

    y += 7;

    const porcentajeTexto = tienePresupuesto
        ? presupuesto.porcentaje.toLocaleString("es-ES", {
            maximumFractionDigits: 2
        }) + " %"
        : "N/D";

    // Primera fila de tarjetas

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Presupuesto establecido",
        tienePresupuesto
            ? formatearMonedaPDF(presupuesto.limite, datos.moneda)
            : "Sin establecer",
        colores.secundario
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Total gastado",
        formatearMonedaPDF(presupuesto.gastado, datos.moneda),
        colores.gasto
    );

    y += 33;

    // Segunda fila de tarjetas

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Dinero disponible",
        tienePresupuesto
            ? formatearMonedaPDF(presupuesto.disponible, datos.moneda)
            : "N/D",
        !tienePresupuesto
            ? colores.gris
            : presupuesto.disponible < 0
                ? colores.gasto
                : colores.ingreso
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Presupuesto utilizado",
        porcentajeTexto,
        colorEstado
    );

    y += 36;

    // Barra de progreso

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.texto);

    pdf.text("Progreso del presupuesto", margen, y);

    pdf.setTextColor(...colorEstado);

    pdf.text(
        porcentajeTexto,
        ancho - margen,
        y,
        { align: "right" }
    );

    y += 4;

    y = dibujarBarraProgresoPDF(
        pdf,
        margen,
        y,
        anchoDisponible,
        tienePresupuesto ? presupuesto.porcentaje : 0,
        colorEstado
    );

    y += 9;

    // Estado del presupuesto

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...colorEstado);

    pdf.text(
        "Estado: " + presupuesto.estado,
        margen,
        y
    );

    return y + 12;

}

/* COLUMNAS DE PRESUPUESTOS POR CATEGORÍA PDF */

function obtenerColumnasPresupuestosPDF() {

    const colores = configuracionPDF.colores;

    return [

        {
            titulo: "Categoría",
            clave: "categoria",
            ancho: 35
        },

        {
            titulo: "Límite",
            clave: "limite",
            ancho: 28,
            alineacion: "right"
        },

        {
            titulo: "Gastado",
            clave: "gastado",
            ancho: 28,
            alineacion: "right",
            color: () => colores.gasto
        },

        {
            titulo: "Disponible",
            clave: "disponible",
            ancho: 30,
            alineacion: "right",
            color: fila => fila.colorDisponible
        },

        {
            titulo: "Uso",
            clave: "porcentaje",
            ancho: 21,
            alineacion: "right",
            color: fila => fila.colorEstado
        },

        {
            titulo: "Estado",
            clave: "estado",
            ancho: 38,
            color: fila => fila.colorEstado
        }

    ];

}

/* PRESUPUESTOS POR CATEGORÍA PDF */

function dibujarPresupuestosCategoriasPDF(pdf, datos, y) {

    if (!datos.categorias) return y;

    const colores = configuracionPDF.colores;

    const columnas = obtenerColumnasPresupuestosPDF();

    const filas = datos.categorias.map(presupuesto => {

        const tienePresupuesto = presupuesto.limite > 0;

        let colorEstado = colores.gris;

        if (tienePresupuesto) {

            if (presupuesto.porcentaje >= 100) {

                colorEstado = colores.gasto;

            } else if (presupuesto.porcentaje >= 80) {

                colorEstado = colores.advertencia;

            } else {

                colorEstado = colores.ingreso;

            }

        }

        return {

            categoria: presupuesto.categoria,

            limite: tienePresupuesto
                ? formatearMonedaPDF(
                    presupuesto.limite, datos.moneda
                )
                : "N/D",

            gastado: formatearMonedaPDF(
                presupuesto.gastado, datos.moneda
            ),

            disponible: tienePresupuesto
                ? formatearMonedaPDF(
                    presupuesto.disponible, datos.moneda
                )
                : "N/D",

            porcentaje: tienePresupuesto
                ? presupuesto.porcentaje.toLocaleString(
                    "es-ES",
                    { maximumFractionDigits: 2 }
                ) + " %"
                : "N/D",

            estado: presupuesto.estado,

            colorEstado: colorEstado,

            colorDisponible: !tienePresupuesto
                ? colores.gris
                : presupuesto.disponible < 0
                    ? colores.gasto
                    : colores.ingreso

        };

    });

    return dibujarTablaPDF(
        pdf,
        "Presupuestos por categoría - Mes actual",
        columnas,
        filas,
        y
    );

}

/* RESUMEN DE METAS DE AHORRO PDF */

function dibujarResumenMetasPDF(pdf, datos, y) {

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();

    const separacion = 6;

    const anchoTarjeta =
        (ancho - margen * 2 - separacion) / 2;

    const metas = datos.metas;

    // Reservar espacio para el resumen

    y = asegurarEspacioPDF(
        pdf, y, 105, "Metas de ahorro"
    );

    y = dibujarTituloApartadoPDF(
        pdf, "Metas de ahorro", y
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.gris);

    pdf.text(
        "Estado actual de las metas de ahorro",
        margen,
        y
    );

    y += 7;

    // Primera fila de tarjetas

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Total de metas",
        metas.totalMetas,
        colores.secundario
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Objetivo total",
        formatearMonedaPDF(
            metas.totalObjetivos, datos.moneda
        ),
        colores.secundario
    );

    y += 33;

    // Segunda fila de tarjetas

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Total ahorrado",
        formatearMonedaPDF(
            metas.totalAhorrado, datos.moneda
        ),
        colores.ingreso
    );

    const totalPendiente = metas.metas.reduce(
        (total, meta) =>
            total + Math.round(meta.restante * 100),
        0
    ) / 100;

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Pendiente de ahorrar",
        formatearMonedaPDF(
            totalPendiente, datos.moneda
        ),
        colores.advertencia
    );

    y += 36;

    // Cantidad de metas activas y completadas

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.secundario);

    pdf.text(
        "Metas activas: " + metas.activas,
        margen,
        y
    );

    pdf.setTextColor(...colores.ingreso);

    pdf.text(
        "Completadas: " + metas.completadas,
        ancho - margen,
        y,
        { align: "right" }
    );

    return y + 12;

}

/* TARJETAS INDIVIDUALES DE METAS PDF */

function dibujarTarjetaMetaPDF(pdf, meta, moneda, y) {

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();
    const anchoTarjeta = ancho - margen * 2;

    const altura = 58;

    const completada = meta.estado === "Completada";

    const colorEstado = completada
        ? colores.ingreso
        : colores.secundario;

    // Fondo y borde de la tarjeta

    pdf.setFillColor(...colores.fondo);
    pdf.setDrawColor(...colores.borde);
    pdf.setLineWidth(0.3);

    pdf.roundedRect(
        margen, y, anchoTarjeta, altura,
        3, 3, "FD"
    );

    // Nombre de la meta

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...colores.principal);

    let nombre = String(meta.nombre);

    while (
        pdf.getTextWidth(nombre) > anchoTarjeta - 50 &&
        pdf.getFontSize() > 8
    ) {

        pdf.setFontSize(pdf.getFontSize() - 1);

    }

    if (pdf.getTextWidth(nombre) > anchoTarjeta - 50) {

        while (
            nombre.length > 0 &&
            pdf.getTextWidth(nombre + "...") > anchoTarjeta - 50
        ) {

            nombre = nombre.slice(0, -1);

        }

        nombre += "...";

    }

    pdf.text(nombre, margen + 5, y + 9);

    // Estado de la meta

    pdf.setFontSize(9);
    pdf.setTextColor(...colorEstado);

    pdf.text(
        meta.estado,
        ancho - margen - 5,
        y + 9,
        { align: "right" }
    );

    // Datos económicos

    const anchoColumna = (anchoTarjeta - 10) / 3;

    const importes = [

        {
            titulo: "Objetivo",
            valor: meta.objetivo,
            color: colores.texto
        },

        {
            titulo: "Ahorrado",
            valor: meta.ahorrado,
            color: colores.ingreso
        },

        {
            titulo: "Restante",
            valor: meta.restante,
            color: colores.advertencia
        }

    ];

    importes.forEach((importe, indice) => {

        const x = margen + 5 + indice * anchoColumna;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(...colores.gris);

        pdf.text(importe.titulo, x, y + 19);

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);
        pdf.setTextColor(...importe.color);

        const valor = formatearMonedaPDF(
            importe.valor, moneda
        );

        while (
            pdf.getTextWidth(valor) > anchoColumna - 4 &&
            pdf.getFontSize() > 8
        ) {

            pdf.setFontSize(pdf.getFontSize() - 1);

        }

        pdf.text(valor, x, y + 26);

    });

    // Porcentaje de progreso

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...colores.gris);

    pdf.text("Progreso", margen + 5, y + 35);

    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...colorEstado);

    pdf.text(
        meta.porcentaje.toLocaleString("es-ES", {
            maximumFractionDigits: 2
        }) + " %",
        ancho - margen - 5,
        y + 35,
        { align: "right" }
    );

    // Barra de progreso

    dibujarBarraProgresoPDF(
        pdf,
        margen + 5,
        y + 39,
        anchoTarjeta - 10,
        meta.porcentaje,
        colorEstado
    );

    // Fecha límite

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...colores.gris);

    pdf.text(
        "Fecha límite: " +
        (
            meta.fechaLimite
                ? formatearFechaPDF(meta.fechaLimite)
                : "Sin fecha límite"
        ),
        margen + 5,
        y + 52
    );

    return y + altura + 6;

}

/* GENERADOR DE METAS DE AHORRO PDF */

function dibujarMetasPDF(pdf, datos, y) {

    if (!datos.metas) return y;

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const alto = pdf.internal.pageSize.getHeight();

    const limiteInferior = alto - 22;

    // Dibujar el resumen general

    y = dibujarResumenMetasPDF(pdf, datos, y);

    // Comprobar si existen metas

    if (!datos.metas.metas.length) {

        y = asegurarEspacioPDF(
            pdf, y, 20, "Metas de ahorro"
        );

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(...colores.gris);

        pdf.text(
            "No hay metas de ahorro registradas.",
            margen,
            y
        );

        return y + 15;

    }

    // Dibujar las tarjetas individuales

    datos.metas.metas.forEach(meta => {

        if (y + 64 > limiteInferior) {

            pdf.addPage();

            y = dibujarEncabezadoSecundarioPDF(
                pdf,
                "Metas de ahorro"
            );

            y = dibujarTituloApartadoPDF(
                pdf,
                "Metas de ahorro (continuación)",
                y
            );

        }

        y = dibujarTarjetaMetaPDF(
            pdf,
            meta,
            datos.moneda,
            y
        );

    });

    return y + 6;

}

/* RESUMEN DE MOVIMIENTOS RECURRENTES PDF */

function dibujarResumenRecurrentesPDF(pdf, datos, y) {

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();

    const separacion = 6;

    const anchoTarjeta =
        (ancho - margen * 2 - separacion) / 2;

    const recurrentes = datos.recurrentes;

    // Reservar espacio para el resumen

    y = asegurarEspacioPDF(
        pdf, y, 100, "Movimientos recurrentes"
    );

    y = dibujarTituloApartadoPDF(
        pdf, "Movimientos recurrentes", y
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.gris);

    pdf.text(
        "Estado actual de los movimientos programados",
        margen,
        y
    );

    y += 7;

    // Primera fila de tarjetas

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Total de recurrentes",
        recurrentes.totalRecurrentes,
        colores.secundario
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Recurrentes activos",
        recurrentes.totalActivos,
        colores.ingreso
    );

    y += 33;

    // Segunda fila de tarjetas

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Recurrentes pausados",
        recurrentes.totalPausados,
        colores.advertencia
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Ingresos / Gastos activos",
        recurrentes.ingresosActivos + " / " +
        recurrentes.gastosActivos,
        colores.secundario
    );

    return y + 37;

}

/* COLUMNAS DE MOVIMIENTOS RECURRENTES PDF */

function obtenerColumnasRecurrentesPDF() {

    const colores = configuracionPDF.colores;

    return [

        {
            titulo: "Descripción",
            clave: "descripcion",
            ancho: 40
        },

        {
            titulo: "Categoría",
            clave: "categoria",
            ancho: 30
        },

        {
            titulo: "Importe",
            clave: "importe",
            ancho: 30,
            alineacion: "right",
            color: fila => fila.tipo === "ingreso"
                ? colores.ingreso
                : colores.gasto
        },

        {
            titulo: "Frecuencia",
            clave: "frecuencia",
            ancho: 27
        },

        {
            titulo: "Próxima fecha",
            clave: "proximaFecha",
            ancho: 31
        },

        {
            titulo: "Estado",
            clave: "estado",
            ancho: 22,
            color: fila => fila.activo
                ? colores.ingreso
                : colores.advertencia
        }

    ];

}

/* GENERADOR DE MOVIMIENTOS RECURRENTES PDF */

function dibujarRecurrentesPDF(pdf, datos, y) {

    if (!datos.recurrentes) return y;

    const columnas = obtenerColumnasRecurrentesPDF();

    const frecuencias = {
        diaria: "Diaria",
        diario: "Diaria",
        semanal: "Semanal",
        mensual: "Mensual",
        anual: "Anual"
    };

    // Dibujar el resumen general

    y = dibujarResumenRecurrentesPDF(pdf, datos, y);

    // Preparar las filas de la tabla

    const filas = datos.recurrentes.recurrentes.map(movimiento => {

        const signo = movimiento.tipo === "ingreso"
            ? "+"
            : "-";

        return {

            descripcion: movimiento.descripcion,

            categoria: movimiento.categoria || "Sin categoría",

            importe: signo + formatearMonedaPDF(
                Math.abs(movimiento.cantidad),
                datos.moneda
            ),

            tipo: movimiento.tipo,

            frecuencia: frecuencias[movimiento.frecuencia]
                || movimiento.frecuencia
                || "No disponible",

            proximaFecha: movimiento.activo
                ? formatearFechaPDF(movimiento.proximaFecha)
                : "No aplica",

            estado: movimiento.estado,

            activo: movimiento.activo

        };

    });

    // Dibujar la tabla con paginación automática

    y = dibujarTablaPDF(
        pdf,
        "Detalle de movimientos recurrentes",
        columnas,
        filas,
        y
    );

    // Añadir una nota informativa

    y = asegurarEspacioPDF(
        pdf, y, 20, "Movimientos recurrentes"
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...configuracionPDF.colores.gris);

    const nota = pdf.splitTextToSize(
        "Los movimientos programados no representan ingresos o gastos ya realizados.",
        pdf.internal.pageSize.getWidth() -
        configuracionPDF.margen * 2
    );

    pdf.text(
        nota,
        configuracionPDF.margen,
        y
    );

    return y + nota.length * 4 + 8;

}

/* COLUMNAS DEL HISTORIAL DE MOVIMIENTOS PDF */

function obtenerColumnasHistorialPDF() {

    const colores = configuracionPDF.colores;

    return [

        {
            titulo: "Fecha y hora",
            clave: "fechaHora",
            ancho: 35
        },

        {
            titulo: "Descripción",
            clave: "descripcion",
            ancho: 55
        },

        {
            titulo: "Categoría",
            clave: "categoria",
            ancho: 35
        },

        {
            titulo: "Tipo",
            clave: "tipoTexto",
            ancho: 20,
            color: fila => fila.tipo === "ingreso"
                ? colores.ingreso
                : colores.gasto
        },

        {
            titulo: "Importe",
            clave: "importe",
            ancho: 35,
            alineacion: "right",
            color: fila => fila.tipo === "ingreso"
                ? colores.ingreso
                : colores.gasto
        }

    ];

}

/* GENERADOR DEL HISTORIAL DE MOVIMIENTOS PDF */

function dibujarHistorialPDF(pdf, datos, y) {

    if (!datos.historial) return y;

    const colores = configuracionPDF.colores;
    const margen = configuracionPDF.margen;

    const ancho = pdf.internal.pageSize.getWidth();

    const separacion = 5;

    const anchoTarjeta =
        (ancho - margen * 2 - separacion * 2) / 3;

    const historial = datos.historial;

    // Calcular los totales del periodo

    const resumen = calcularResumenInforme(historial);

    // Reservar espacio para el resumen

    y = asegurarEspacioPDF(
        pdf, y, 65, "Historial de movimientos"
    );

    y = dibujarTituloApartadoPDF(
        pdf, "Historial de movimientos", y
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...colores.gris);

    pdf.text(
        "Movimientos registrados durante el periodo seleccionado.",
        margen,
        y
    );

    y += 7;

    // Tarjetas del resumen

    dibujarTarjetaResumenPDF(
        pdf, margen, y, anchoTarjeta,
        "Movimientos",
        resumen.totalMovimientos,
        colores.secundario
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + anchoTarjeta + separacion,
        y, anchoTarjeta,
        "Ingresos",
        formatearMonedaPDF(
            resumen.ingresos, datos.moneda
        ),
        colores.ingreso
    );

    dibujarTarjetaResumenPDF(
        pdf, margen + (anchoTarjeta + separacion) * 2,
        y, anchoTarjeta,
        "Gastos",
        formatearMonedaPDF(
            resumen.gastos, datos.moneda
        ),
        colores.gasto
    );

    y += 37;

    // Preparar las filas del historial

    const filas = historial.map(movimiento => {

        const ingreso = movimiento.tipo === "ingreso";

        const fecha = formatearFechaPDF(movimiento.fecha);

        return {

            fechaHora: movimiento.hora
                ? fecha + "\n" + movimiento.hora
                : fecha,

            descripcion: movimiento.descripcion,

            categoria: movimiento.categoria
                || "Sin categoría",

            tipo: movimiento.tipo,

            tipoTexto: ingreso ? "Ingreso" : "Gasto",

            importe: (ingreso ? "+" : "-") +
                formatearMonedaPDF(
                    Math.abs(movimiento.cantidad),
                    datos.moneda
                )

        };

    });

    // Dibujar la tabla del historial

    return dibujarTablaPDF(
        pdf,
        "Detalle de movimientos",
        obtenerColumnasHistorialPDF(),
        filas,
        y
    );

}

/* NOMBRE AUTOMÁTICO DEL INFORME PDF */

function generarNombreInformePDF(datos) {

    const fecha = new Date(datos.fechaGeneracion);

    const anio = fecha.getFullYear();

    const mes = String(
        fecha.getMonth() + 1
    ).padStart(2, "0");

    const dia = String(
        fecha.getDate()
    ).padStart(2, "0");

    const hora = String(
        fecha.getHours()
    ).padStart(2, "0");

    const minutos = String(
        fecha.getMinutes()
    ).padStart(2, "0");

    const segundos = String(
        fecha.getSeconds()
    ).padStart(2, "0");

    const nombresPeriodos = {

        semanal: "semanal",
        mensual: "mensual",
        anual: "anual",
        todos: "historial-completo",
        personalizado: "personalizado"

    };

    const periodo =
        nombresPeriodos[datos.periodo.periodo]
        || "financiero";

    return "MiControl-informe-" +
        periodo + "-" +
        anio + "-" + mes + "-" + dia + "_" +
        hora + "-" + minutos + "-" + segundos +
        ".pdf";

}

/* DESCARGA DIRECTA DEL INFORME PDF */

function descargarInformePDF(datos) {

    if (!datos) return false;

    // Generar el documento PDF

    const pdf = generarDocumentoInformePDF(datos);

    if (!pdf) return false;

    // Generar el nombre del archivo

    const nombreArchivo = generarNombreInformePDF(datos);

    // Iniciar la descarga del documento

    pdf.save(nombreArchivo);

    return true;

}

/* ESTADO DE CARGA DEL INFORME PDF */

let generandoInformePDF = false;

function actualizarEstadoGeneracionPDF(cargando) {

    const boton = document.getElementById(
        "generar-informe"
    );

    if (!boton) return;

    generandoInformePDF = cargando;

    boton.disabled = cargando;

    boton.classList.toggle(
        "generando-informe",
        cargando
    );

    boton.setAttribute(
        "aria-busy",
        String(cargando)
    );

    if (cargando) {

        boton.innerHTML = `
            <span class="spinner-informe"></span>
            Generando informe...
        `;

    } else {

        boton.innerHTML = `
            <i data-lucide="download"></i>
            Generar informe PDF
        `;

    }

    if (typeof lucide !== "undefined") {

        lucide.createIcons();

    }

}

/* PROCESAMIENTO Y CONTROL DE ERRORES DEL PDF */

async function procesarGeneracionInformePDF() {

    if (generandoInformePDF) return;

    try {

        const datos = prepararDatosInforme();

        if (!datos) return;

        actualizarEstadoGeneracionPDF(true);

        await new Promise(resolve => {
            setTimeout(resolve, 100);
        });

        const resultado = descargarInformePDF(datos);

        if (!resultado) {

            mostrarNotificacion(
                "No se pudo generar el informe PDF.",
                "error"
            );

            return;

        }

        mostrarNotificacion(
            "Informe PDF generado correctamente.",
            "exito"
        );

    } catch (error) {

        console.error(
            "Error al generar el informe PDF:",
            error
        );

        mostrarNotificacion(
            "Ocurrió un error al generar el informe PDF.",
            "error"
        );

    } finally {

        if (generandoInformePDF) {

            actualizarEstadoGeneracionPDF(false);

        }

    }

}

/* EVENTO DEL FORMULARIO DE INFORMES PDF */

const formularioInformePDF = document.getElementById(
    "formulario-informe"
);

if (formularioInformePDF) {

    formularioInformePDF.addEventListener(
        "submit",
        async function (evento) {

            evento.preventDefault();

            if (generandoInformePDF) return;

            await procesarGeneracionInformePDF();

        }
    );

}

/* ==========================================
   ACCESIBILIDAD Y COMPONENTES AUXILIARES
========================================== */

/* MICONTROL 2.0 - DETECCIÓN DE MOVIMIENTO REDUCIDO */

const preferenciaMovimiento = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

preferenciaMovimiento.addEventListener("change", () => {

    if (typeof Chart === "undefined") return;

    Object.values(Chart.instances).forEach(grafico => {

        grafico.stop();

        grafico.options.animation =
            obtenerAnimacionGrafico();

        grafico.update("none");

    });

});

/* =================================
   69.8 - SISTEMA DE VENTANA UNIVERSAL
================================= */

const modalUniversal =
    document.getElementById("modal-universal");

const tituloModalUniversal =
    document.getElementById("titulo-modal-universal");

const mensajeModalUniversal =
    document.getElementById("mensaje-modal-universal");

const iconoModalUniversal =
    document.getElementById("icono-modal-universal");

const campoModalUniversal =
    document.getElementById("campo-modal-universal");

const valorModalUniversal =
    document.getElementById("valor-modal-universal");

const confirmarModalUniversal =
    document.getElementById("confirmar-modal-universal");

const cancelarModalUniversal =
    document.getElementById("cancelar-modal-universal");

let resolverModalUniversal = null;

/* ABRIR VENTANA UNIVERSAL */

function abrirModalUniversal(opciones = {}) {

    if (modalUniversal.open || resolverModalUniversal) {
        return Promise.resolve(null);
    }

    const {
        titulo = "Confirmar acción",
        mensaje = "",
        tipo = "aviso",
        textoConfirmar = "Confirmar",
        valor = ""
    } = opciones;

    modalUniversal.dataset.tipo = tipo;

    tituloModalUniversal.textContent = titulo;
    mensajeModalUniversal.textContent = mensaje;

    confirmarModalUniversal.textContent = textoConfirmar;

    const iconos = {
        eliminar: "trash-2",
        editar: "pencil",
        aviso: "info"
    };

    const icono = iconos[tipo] || "info";

    const elementoIcono = document.createElement("i");
    elementoIcono.setAttribute("data-lucide", typeof icono === "string" ? icono : "info");
    iconoModalUniversal.replaceChildren(elementoIcono);

    campoModalUniversal.hidden = tipo !== "editar";

    valorModalUniversal.value = valor;

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    return new Promise(resolve => {

        resolverModalUniversal = resolve;

        modalUniversal.showModal();

        if (tipo === "editar") {

            valorModalUniversal.focus();
            valorModalUniversal.select();

        } else {

            cancelarModalUniversal.focus();

        }

    });

}

/* CERRAR VENTANA UNIVERSAL */

function cerrarModalUniversal(resultado = null) {

    if (!modalUniversal.open) return;

    const resolver = resolverModalUniversal;

    resolverModalUniversal = null;

    modalUniversal.close();

    valorModalUniversal.value = "";

    if (resolver) {
        resolver(resultado);
    }

}

/* CONFIRMAR ACCIÓN */

confirmarModalUniversal.addEventListener("click", function () {

    const resultado =
        modalUniversal.dataset.tipo === "editar"
            ? valorModalUniversal.value
            : true;

    cerrarModalUniversal(resultado);

});

/* CANCELAR ACCIÓN */

cancelarModalUniversal.addEventListener("click", function () {

    cerrarModalUniversal(null);

});

document.getElementById("cerrar-modal-universal")
    .addEventListener("click", function () {

        cerrarModalUniversal(null);

    });

/* CERRAR CON ESCAPE */

modalUniversal.addEventListener("cancel", function (evento) {

    evento.preventDefault();

    cerrarModalUniversal(null);

});

/* CONFIRMAR EDICIÓN CON ENTER */

valorModalUniversal.addEventListener("keydown", function (evento) {

    if (evento.key === "Enter") {

        evento.preventDefault();

        confirmarModalUniversal.click();

    }

});

/* =================================
   69.9 - SISTEMA DE ESTADOS VACÍOS
================================= */

function crearEstadoVacio({
    icono = "inbox",
    titulo = "No hay datos",
    descripcion = "",
    textoBoton = "",
    accion = null
} = {}) {

    const estado = document.createElement("div");

    estado.className = "estado-vacio";

    const contenedorIcono = document.createElement("div");

    contenedorIcono.className = "estado-vacio-icono";

    const elementoIcono = document.createElement("i");

    elementoIcono.setAttribute("data-lucide", icono);

    elementoIcono.setAttribute("aria-hidden", "true");

    contenedorIcono.appendChild(elementoIcono);

    const encabezado = document.createElement("h3");

    encabezado.textContent = titulo;

    const texto = document.createElement("p");

    texto.textContent = descripcion;

    estado.append(contenedorIcono, encabezado, texto);

    if (textoBoton && typeof accion === "function") {

        const boton = document.createElement("button");

        boton.type = "button";

        boton.className =
            "boton-base boton-primario estado-vacio-boton";

        boton.textContent = textoBoton;

        boton.addEventListener("click", accion);

        estado.appendChild(boton);

    }

    return estado;

}

/* ESTADOS VACÍOS EN ESTADÍSTICAS */

function actualizarEstadoVacioGrafico(id, sinDatos, opciones) {

    const canvas = document.getElementById(id);

    if (!canvas) return;

    const contenedor = canvas.parentElement;

    const anterior = contenedor.querySelector(
        ".estado-vacio"
    );

    if (anterior) {
        anterior.remove();
    }

    canvas.style.display = sinDatos ? "none" : "";

    if (sinDatos) {

        contenedor.appendChild(
            crearEstadoVacio(opciones)
        );

    }

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

}

/* ==========================================
   SELECTOR DE TIPO Y BUSCADOR DE CATEGORÍAS
========================================== */

/* 69.12.5 - SELECTOR DE TIPO DE MOVIMIENTO */

const selectorTipoMovimiento = document.getElementById("tipo");

const botonesTipoMovimiento = document.querySelectorAll(
    "#formulario .opcion-tipo"
);

function sincronizarSelectorTipo() {

    botonesTipoMovimiento.forEach(boton => {

        const activo =
            boton.dataset.tipo === selectorTipoMovimiento.value;

        boton.classList.toggle("activo", activo);

        boton.setAttribute("aria-pressed", String(activo));

    });

}

botonesTipoMovimiento.forEach(boton => {

    boton.addEventListener("click", function () {

        selectorTipoMovimiento.value = boton.dataset.tipo;

        selectorTipoMovimiento.dispatchEvent(
            new Event("change", { bubbles: true })
        );

        sincronizarSelectorTipo();

    });

});

selectorTipoMovimiento.addEventListener(
    "change",
    sincronizarSelectorTipo
);

sincronizarSelectorTipo();

/* 69.12.5 - BUSCADOR DE CATEGORÍAS */

function cerrarBuscadorCategorias() {

    document.getElementById(
        "opciones-categoria-movimiento"
    ).hidden = true;

    document.getElementById(
        "desplegar-categorias-movimiento"
    ).setAttribute("aria-expanded", "false");

}

function sincronizarBuscadorCategorias() {

    const selector = document.getElementById("categoria");

    document.getElementById(
        "buscar-categoria-movimiento"
    ).value = selector.value;

    cerrarBuscadorCategorias();

}

function normalizarBusquedaCategoria(texto) {

    return texto.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

}

function mostrarOpcionesCategoria(busqueda = "") {

    const selector = document.getElementById("categoria");

    const contenedor = document.getElementById(
        "opciones-categoria-movimiento"
    );

    contenedor.replaceChildren();

    const categorias = Array.from(selector.options)
        .map(opcion => opcion.value)
        .filter(nombre =>
            normalizarBusquedaCategoria(nombre).includes(
                normalizarBusquedaCategoria(busqueda)
            )
        );

    categorias.forEach(nombre => {

        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "opcion-categoria-movimiento";
        boton.textContent = nombre;

        boton.addEventListener("click", function () {

            selector.value = nombre;

            sincronizarBuscadorCategorias();

            document.getElementById(
                "buscar-categoria-movimiento"
            ).focus();

        });

        contenedor.appendChild(boton);

    });

    if (categorias.length === 0) {

        const mensaje = document.createElement("p");

        mensaje.className = "sin-coincidencias-categoria";
        mensaje.textContent = "No se encontraron categorías.";

        contenedor.appendChild(mensaje);

    }

    contenedor.hidden = false;

    document.getElementById(
        "desplegar-categorias-movimiento"
    ).setAttribute("aria-expanded", "true");

}

const campoBusquedaCategoria = document.getElementById(
    "buscar-categoria-movimiento"
);

campoBusquedaCategoria.addEventListener("click", function () {

    mostrarOpcionesCategoria();

});

campoBusquedaCategoria.addEventListener("input", function () {

    const selector = document.getElementById("categoria");

    const coincidencia = Array.from(selector.options)
        .find(opcion =>
            normalizarBusquedaCategoria(opcion.value) ===
            normalizarBusquedaCategoria(this.value)
        );

    selector.value = coincidencia ? coincidencia.value : "";

    mostrarOpcionesCategoria(this.value);

});

document.getElementById(
    "desplegar-categorias-movimiento"
).addEventListener("click", function () {

    const opciones = document.getElementById(
        "opciones-categoria-movimiento"
    );

    if (opciones.hidden) {
        mostrarOpcionesCategoria();
    } else {
        cerrarBuscadorCategorias();
    }

});

campoBusquedaCategoria.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape") {

        cerrarBuscadorCategorias();

    }

    if (evento.key === "ArrowDown") {

        evento.preventDefault();

        mostrarOpcionesCategoria(this.value);

        document.querySelector(
            ".opcion-categoria-movimiento"
        )?.focus();

    }

    if (evento.key === "Enter") {

        evento.preventDefault();

        const selector = document.getElementById("categoria");

        if (selector.value) {
            sincronizarBuscadorCategorias();
        } else {
            mostrarOpcionesCategoria(this.value);
        }

    }

});

document.addEventListener("click", function (evento) {

    if (!evento.target.closest(".buscador-categoria-movimiento")) {
        cerrarBuscadorCategorias();
    }

});

sincronizarBuscadorCategorias();

/* ==========================================
   MENÚ DEL HISTORIAL
========================================== */

/* MICONTROL 2.0 - CIERRE AUTOMÁTICO DEL MENÚ DEL HISTORIAL */

document.addEventListener("click", function (evento) {

    document.querySelectorAll(
        "#lista-movimientos .menu-movimiento[open]"
    ).forEach(menu => {

        if (!menu.contains(evento.target)) {
            menu.open = false;
        }

    });

});

document.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape") {

        document.querySelectorAll(
            "#lista-movimientos .menu-movimiento[open]"
        ).forEach(menu => {

            menu.open = false;

        });

    }

});


// Cancelación segura de confirmaciones pendientes.
document.addEventListener("keydown", function (evento) {
    if (evento.key !== "Escape") return;
    for (const [id, cancelar] of [["modal-restaurar", "cancelar-restaurar"], ["modal-eliminar-presupuesto", "cancelar-eliminar-presupuesto"], ["modal-eliminar-recurrente", "cancelar-eliminar-recurrente"]]) {
        const modal = document.getElementById(id);
        if (!modal.hidden && !modal.inert) document.getElementById(cancelar).click();
    }
});


/* ============================================
   CONSENTIMIENTO DE ESTADÍSTICAS
============================================ */

const CLAVE_CONSENTIMIENTO_ESTADISTICAS =
    "consentimientoEstadisticas";

function obtenerConsentimientoEstadisticas() {
    try {
        return localStorage.getItem(
            CLAVE_CONSENTIMIENTO_ESTADISTICAS
        );
    } catch (error) {
        return null;
    }
}

function guardarConsentimientoEstadisticas(decision) {
    try {
        localStorage.setItem(
    CLAVE_CONSENTIMIENTO_ESTADISTICAS,
    decision
);

document.dispatchEvent(
    new Event("consentimiento-estadisticas-actualizado")
);

return true;
    } catch (error) {
        console.warn(
            "No se pudo guardar la preferencia de privacidad."
        );

        return false;
    }
}

function iniciarConsentimientoEstadisticas() {

    const aviso = document.getElementById(
        "aviso-estadisticas"
    );

    const aceptar = document.getElementById(
        "aceptar-estadisticas"
    );

    const rechazar = document.getElementById(
        "rechazar-estadisticas"
    );

    if (!aviso || !aceptar || !rechazar) return;

    const consentimiento =
        obtenerConsentimientoEstadisticas();

    aviso.hidden =
        consentimiento === "aceptado" ||
        consentimiento === "rechazado";

    aceptar.addEventListener("click", () => {

        if (guardarConsentimientoEstadisticas("aceptado")) {
            aviso.hidden = true;
        }

    });

    rechazar.addEventListener("click", () => {

        guardarConsentimientoEstadisticas("rechazado");

        aviso.hidden = true;

    });

}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        iniciarConsentimientoEstadisticas
    );
} else {
    iniciarConsentimientoEstadisticas();
}


/* ============================================
   AJUSTES DE CONSENTIMIENTO DE ESTADÍSTICAS
============================================ */

function actualizarAjusteEstadisticas() {

    const interruptor = document.getElementById(
        "permitir-estadisticas"
    );

    const estado = document.getElementById(
        "estado-consentimiento-estadisticas"
    );

    if (!interruptor || !estado) return;

    const decision =
        obtenerConsentimientoEstadisticas();

    interruptor.checked = decision === "aceptado";

    if (decision === "aceptado") {

        estado.textContent = "Estado: aceptado";

    } else if (decision === "rechazado") {

        estado.textContent = "Estado: rechazado";

    } else {

        estado.textContent = "Estado: sin decidir";

    }

}

function iniciarAjusteEstadisticas() {

    const interruptor = document.getElementById(
        "permitir-estadisticas"
    );

    const aviso = document.getElementById(
        "aviso-estadisticas"
    );

    const aceptar = document.getElementById(
        "aceptar-estadisticas"
    );

    const rechazar = document.getElementById(
        "rechazar-estadisticas"
    );

    if (!interruptor) return;

    actualizarAjusteEstadisticas();

    interruptor.addEventListener("change", () => {

        const decision = interruptor.checked
            ? "aceptado"
            : "rechazado";

        const guardado =
            guardarConsentimientoEstadisticas(decision);

        if (guardado && aviso) {
    aviso.hidden = true;
}

actualizarAjusteEstadisticas();

if (!guardado) {
    alert("No se pudo guardar la preferencia.");
    return;
}

if (decision === "rechazado" &&
    document.getElementById("cloudflare-analytics")) {
    location.reload();
}

    });

    if (aceptar) {
        aceptar.addEventListener(
            "click",
            actualizarAjusteEstadisticas
        );
    }

    if (rechazar) {
        rechazar.addEventListener(
            "click",
            actualizarAjusteEstadisticas
        );
    }

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        iniciarAjusteEstadisticas
    );

} else {

    iniciarAjusteEstadisticas();

}
