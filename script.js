/* =====================================================
   BellaSoft - Lógica de la interfaz (JavaScript + DOM)
   Se carga en todas las páginas; cada módulo comprueba que
   existan sus elementos antes de ejecutarse.
   Temas vistos: querySelector / querySelectorAll, eventos
   (click, submit, input, change) y validaciones.
   ===================================================== */

/* ---------- Utilidades ---------- */
const $ = (selector, ambito = document) => ambito.querySelector(selector);
const $$ = (selector, ambito = document) => [...ambito.querySelectorAll(selector)];

/* Muestra un aviso (error o éxito) al inicio de un formulario.
   Se crea con createElement y se reemplaza el anterior si ya existía. */
function mostrarAviso(formulario, texto, tipo = "error") {
    let aviso = $(".aviso", formulario);
    if (!aviso) {
        aviso = document.createElement("div");
        aviso.className = "aviso";
        aviso.setAttribute("role", "alert");
        formulario.prepend(aviso);
    }
    aviso.className = "aviso aviso-" + tipo;
    aviso.textContent = texto;
}

function quitarAviso(formulario) {
    const aviso = $(".aviso", formulario);
    if (aviso) aviso.remove();
}

/* Marca un campo como inválido, lo enfoca y devuelve false (para usar con return) */
function marcarInvalido(formulario, campo, texto) {
    $$(".invalido", formulario).forEach((c) => c.classList.remove("invalido"));
    campo.classList.add("invalido");
    mostrarAviso(formulario, texto, "error");
    campo.focus();
    return false;
}

/* Al escribir o cambiar un campo se limpia su marca de error */
function limpiarInvalidoAlEscribir(formulario) {
    ["input", "change"].forEach((tipo) =>
        formulario.addEventListener(tipo, (evento) => evento.target.classList.remove("invalido"))
    );
}

/* ===================================================== 
   1. INICIO DE SESIÓN (inicio-sesion.html)
   Valida: correo no vacío y con formato válido, contraseña de mínimo 6 caracteres.
   BD: la comparación real con usuarios.password_hash se hará en el servidor.
   ===================================================== */
function iniciarLogin() {
    const formulario = $("#form-login");
    if (!formulario) return;

    const campoEmail = $("#login-email");
    const campoPassword = $("#login-password");
    const cajaError = $("#login-error");
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function mostrarError(texto, campo) {
        cajaError.textContent = texto;
        cajaError.hidden = false;
        campo.classList.add("invalido");
        campo.focus();
    }

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        cajaError.hidden = true;
        campoEmail.classList.remove("invalido");
        campoPassword.classList.remove("invalido");

        const email = campoEmail.value.trim();
        const password = campoPassword.value;

        if (email === "") return mostrarError("Escribe tu correo electrónico.", campoEmail);
        if (!regexEmail.test(email)) return mostrarError("El correo no tiene un formato válido.", campoEmail);
        if (password === "") return mostrarError("Escribe tu contraseña.", campoPassword);
        if (password.length < 6) return mostrarError("La contraseña debe tener al menos 6 caracteres.", campoPassword);

        // Validaciones superadas: se continúa al panel principal
        sessionStorage.setItem("usuario", email);
        window.location.href = "index.html";
    });

    // Al escribir se quita el aviso de error
    [campoEmail, campoPassword].forEach((campo) =>
        campo.addEventListener("input", () => {
            campo.classList.remove("invalido");
            cajaError.hidden = true;
        })
    );
}

/* =====================================================
   2. FACTURACIÓN (facturacion.html)
   Cada línea: cantidad x precio unitario (data-precio del tratamiento).
   Se recalculan subtotales, subtotal general y total.
   BD: el servidor debe recalcular todo antes de guardar en facturas / factura_detalle.
   ===================================================== */
function formatoPesos(valor) {
    return "$" + Math.round(valor).toLocaleString("es-CO");
}

function iniciarFacturacion() {
    const formulario = $("#form-factura");
    if (!formulario) return;

    const cuerpo = $("#detalle-factura tbody");
    const campoDescuento = $("#descuento");
    const textoSubtotal = $("#resumen-subtotal");
    const textoTotal = $("#resumen-total");

    function recalcular() {
        let subtotal = 0;

        $$(".linea", cuerpo).forEach((linea) => {
            const cantidad = Number($("[name='cantidad[]']", linea).value) || 0;
            const precio = Number($("[name='precio_unitario[]']", linea).value) || 0;
            const subtotalLinea = cantidad * precio;
            $(".subtotal-linea", linea).textContent = formatoPesos(subtotalLinea);
            subtotal += subtotalLinea;
        });

        // El descuento no puede ser negativo ni mayor al subtotal (el total nunca baja de 0)
        let descuento = Math.max(Number(campoDescuento.value) || 0, 0);
        if (descuento > subtotal) {
            descuento = subtotal;
            campoDescuento.value = subtotal;
        }
        textoSubtotal.textContent = formatoPesos(subtotal);
        textoTotal.textContent = formatoPesos(subtotal - descuento);
    }

    // Al elegir un tratamiento se carga su precio; al cambiar la cantidad se recalcula
    cuerpo.addEventListener("change", (evento) => {
        if (evento.target.matches("select")) {
            const linea = evento.target.closest(".linea");
            const opcion = evento.target.selectedOptions[0];
            $("[name='precio_unitario[]']", linea).value = opcion.dataset.precio || 0;
        }
        recalcular();
    });
    cuerpo.addEventListener("input", recalcular);
    campoDescuento.addEventListener("input", recalcular);

    // Agregar línea: se clona la primera y se deja en blanco
    $("#btn-agregar-linea").addEventListener("click", () => {
        const nueva = $(".linea", cuerpo).cloneNode(true);
        $("select", nueva).selectedIndex = 0;
        $("[name='cantidad[]']", nueva).value = 1;
        $("[name='precio_unitario[]']", nueva).value = 0;
        cuerpo.appendChild(nueva);
        recalcular();
    });

    // Quitar línea (siempre debe quedar al menos una)
    cuerpo.addEventListener("click", (evento) => {
        if (!evento.target.matches(".quitar-linea")) return;
        if ($$(".linea", cuerpo).length > 1) {
            evento.target.closest(".linea").remove();
            recalcular();
        }
    });

    // Validaciones al guardar la factura
    limpiarInvalidoAlEscribir(formulario);
    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const paciente = $("#f-paciente");
        const fecha = $("#f-fecha");
        const lineas = $$(".linea", cuerpo);
        const sinTratamiento = lineas.find((l) => $("select", l).value === "");

        if (paciente.value.trim() === "") return marcarInvalido(formulario, paciente, "Indica el paciente de la factura.");
        if (fecha.value === "") return marcarInvalido(formulario, fecha, "Selecciona la fecha de emisión.");
        if (sinTratamiento) return marcarInvalido(formulario, $("select", sinTratamiento), "Selecciona un tratamiento en cada línea o quita la línea vacía.");
        if (lineas.some((l) => Number($("[name='cantidad[]']", l).value) < 1)) {
            return marcarInvalido(formulario, $("[name='cantidad[]']", lineas.find((l) => Number($("[name='cantidad[]']", l).value) < 1)), "La cantidad mínima es 1.");
        }

        $$(".invalido", formulario).forEach((c) => c.classList.remove("invalido"));
        mostrarAviso(formulario, "Factura válida. Total a cobrar: " + textoTotal.textContent + ".", "exito");
    });

    // Al limpiar el formulario (botón "Nueva") se deja una sola línea y se recalcula
    formulario.addEventListener("reset", () => {
        $$(".linea", cuerpo).slice(1).forEach((l) => l.remove());
        quitarAviso(formulario);
        setTimeout(recalcular, 0);
    });

    recalcular();
}

/* =====================================================
   3. CITAS (citas.html)
   - Valida el formulario (campos, horas, fecha no pasada)
   - Agrega la cita a la tabla, permite editar y cancelar
   - Filtra la tabla por estado y selecciona días del calendario
   BD: citas (INSERT / UPDATE estado = 'Cancelada')
   ===================================================== */
function claseEstado(estado) {
    // "No asistió" -> estado-noasistio (coincide con estilos.css)
    return "estado-" + estado.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "");
}

function iniciarCitas() {
    const formulario = $("#form-cita");
    if (!formulario) return;

    const cuerpo = $("table.citas tbody");
    const filtro = $("#filtro-estado");
    const botonEnviar = $("button[type='submit']", formulario);
    let filaEnEdicion = null;

    // No se permiten citas en fechas pasadas
    const hoy = new Date();
    const hoyTexto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
    $("#fecha").min = hoyTexto;

    const textoSeleccionado = (select) => select.selectedOptions[0].textContent;

    function crearCelda(texto, clase) {
        const td = document.createElement("td");
        td.textContent = texto;
        if (clase) td.className = clase;
        return td;
    }

    function crearFila(datos) {
        const tr = document.createElement("tr");
        tr.dataset.fecha = datos.fecha || "";
        tr.dataset.profesional = datos.profesional || "";
        tr.append(
            crearCelda(`${datos.inicio} – ${datos.fin}`),
            crearCelda(datos.paciente),
            crearCelda(datos.tratamiento),
            crearCelda(datos.estado, claseEstado(datos.estado))
        );
        const acciones = document.createElement("td");
        acciones.innerHTML = `<div class="acciones">
            <button class="btn-editar" type="button">Editar</button>
            <button class="btn-cancelar" type="button">Cancelar</button></div>`;
        tr.appendChild(acciones);
        return tr;
    }

    function limpiarFormulario() {
        filaEnEdicion = null;
        botonEnviar.textContent = "Agendar cita";
        formulario.reset();
    }

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const paciente = $("#paciente");
        const tratamiento = $("#tratamiento");
        const profesional = $("#profesional");
        const fecha = $("#fecha");
        const inicio = $("#hora-inicio");
        const fin = $("#hora-fin");
        const estado = $("#estado");

        if (paciente.value.trim().length < 3) return marcarInvalido(formulario, paciente, "Escribe el nombre o documento del paciente (mínimo 3 caracteres).");
        if (tratamiento.value === "") return marcarInvalido(formulario, tratamiento, "Selecciona un tratamiento.");
        if (profesional.value === "") return marcarInvalido(formulario, profesional, "Selecciona un profesional.");
        if (fecha.value === "") return marcarInvalido(formulario, fecha, "Selecciona la fecha de la cita.");
        if (fecha.value < hoyTexto && !filaEnEdicion) return marcarInvalido(formulario, fecha, "La fecha no puede estar en el pasado.");
        if (inicio.value === "") return marcarInvalido(formulario, inicio, "Indica la hora de inicio.");
        if (fin.value === "") return marcarInvalido(formulario, fin, "Indica la hora de fin.");
        if (fin.value <= inicio.value) return marcarInvalido(formulario, fin, "La hora de fin debe ser posterior a la de inicio.");

        const nueva = crearFila({
            inicio: inicio.value,
            fin: fin.value,
            paciente: paciente.value.trim(),
            tratamiento: textoSeleccionado(tratamiento),
            estado: estado.value,
            fecha: fecha.value,
            profesional: profesional.value,
        });

        // Mantener sincronizados el formulario y el día activo del calendario.
        const [anioCita, mesCita, diaCita] = fecha.value.split("-").map(Number);
        fechaSeleccionada = new Date(anioCita, mesCita - 1, diaCita);
        mesMostrado = new Date(anioCita, mesCita - 1, 1);

        if (filaEnEdicion) {
            filaEnEdicion.replaceWith(nueva);
            mostrarAviso(formulario, "Cita actualizada correctamente.", "exito");
        } else {
            cuerpo.appendChild(nueva);
            mostrarAviso(formulario, "Cita agendada correctamente.", "exito");
        }
        limpiarFormulario();
        $$(".invalido", formulario).forEach((c) => c.classList.remove("invalido"));
        actualizarCalendario();
        aplicarFiltro();
    });

    limpiarInvalidoAlEscribir(formulario);

    // Editar y cancelar (delegación de eventos sobre el tbody)
    cuerpo.addEventListener("click", (evento) => {
        const fila = evento.target.closest("tr");
        if (!fila) return;

        if (evento.target.matches(".btn-cancelar")) {
            if (!confirm("¿Cancelar esta cita?")) return;
            const celdaEstado = fila.children[3];
            celdaEstado.textContent = "Cancelada";
            celdaEstado.className = claseEstado("Cancelada");
            $$("button", fila).forEach((b) => (b.disabled = true));
            aplicarFiltro();
        }

        if (evento.target.matches(".btn-editar")) {
            const [horas, pacienteTxt, tratamientoTxt, estadoTxt] = [...fila.children].map((td) => td.textContent.trim());
            const [inicio, fin] = horas.split("–").map((h) => h.trim());
            $("#paciente").value = pacienteTxt;
            const opcion = [...$("#tratamiento").options].find((o) => o.textContent === tratamientoTxt);
            $("#tratamiento").value = opcion ? opcion.value : "";
            $("#hora-inicio").value = inicio;
            $("#hora-fin").value = fin;
            $("#estado").value = estadoTxt;
            $("#fecha").value = fila.dataset.fecha || "";
            $("#profesional").value = fila.dataset.profesional || "";
            if (fila.dataset.fecha) {
                const [anio, mes, dia] = fila.dataset.fecha.split("-").map(Number);
                fechaSeleccionada = new Date(anio, mes - 1, dia);
                mesMostrado = new Date(anio, mes - 1, 1);
                actualizarCalendario();
                aplicarFiltro();
            }
            filaEnEdicion = fila;
            botonEnviar.textContent = "Guardar cambios";
            mostrarAviso(formulario, "Editando cita de " + pacienteTxt + ". Completa fecha y profesional y guarda.", "exito");
            formulario.scrollIntoView({ behavior: "smooth" });
        }
    });

    // CALENDARIO FUNCIONAL: genera el mes real, permite navegar y filtra por fecha.
    const calendario = $("#calendario-citas");
    const cuerpoCalendario = $("#dias-calendario");
    const tituloMes = $("#mes-calendario");
    const tituloCitas = $(".section-title", $(".lower").lastElementChild);
    let fechaSeleccionada = new Date();
    fechaSeleccionada.setHours(0, 0, 0, 0);
    let mesMostrado = new Date(fechaSeleccionada.getFullYear(), fechaSeleccionada.getMonth(), 1);

    // Las citas de ejemplo se muestran inicialmente en el día actual.
    // Las citas nuevas guardan su fecha real en data-fecha.
    $$("tr", cuerpo).forEach((fila) => {
        if (!fila.dataset.fecha) fila.dataset.fecha = hoyTexto;
    });

    const fechaISO = (anio, mes, dia) =>
        `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

    function actualizarCalendario() {
        const anio = mesMostrado.getFullYear();
        const mes = mesMostrado.getMonth();
        tituloMes.textContent = new Intl.DateTimeFormat("es-CO", {
            month: "long", year: "numeric"
        }).format(mesMostrado).toUpperCase();

        const primerDia = new Date(anio, mes, 1);
        const desplazamiento = (primerDia.getDay() + 6) % 7; // lunes = primera columna
        const diasMes = new Date(anio, mes + 1, 0).getDate();
        const citasConFecha = new Set(
            $$("tr", cuerpo).map((fila) => fila.dataset.fecha).filter(Boolean)
        );

        cuerpoCalendario.innerHTML = "";
        let semana = document.createElement("tr");

        for (let i = 0; i < desplazamiento; i++) semana.appendChild(document.createElement("td"));

        for (let dia = 1; dia <= diasMes; dia++) {
            if (semana.children.length === 7) {
                cuerpoCalendario.appendChild(semana);
                semana = document.createElement("tr");
            }

            const td = document.createElement("td");
            const boton = document.createElement("button");
            const fechaDia = fechaISO(anio, mes, dia);
            boton.type = "button";
            boton.className = "day";
            boton.textContent = dia;
            boton.dataset.fecha = fechaDia;
            boton.setAttribute("aria-label", `Seleccionar ${dia} de ${tituloMes.textContent}`);
            if (citasConFecha.has(fechaDia)) boton.classList.add("highlight");
            if (fechaDia === fechaISO(fechaSeleccionada.getFullYear(), fechaSeleccionada.getMonth(), fechaSeleccionada.getDate())) {
                boton.classList.add("selected");
                boton.setAttribute("aria-pressed", "true");
            } else {
                boton.setAttribute("aria-pressed", "false");
            }
            td.appendChild(boton);
            semana.appendChild(td);
        }

        while (semana.children.length < 7) semana.appendChild(document.createElement("td"));
        cuerpoCalendario.appendChild(semana);
    }

    function aplicarFiltro() {
        const estadoElegido = filtro ? filtro.value : "";
        const fechaElegida = fechaISO(fechaSeleccionada.getFullYear(), fechaSeleccionada.getMonth(), fechaSeleccionada.getDate());
        $$("tr", cuerpo).forEach((fila) => {
            const estado = fila.children[3].textContent.trim();
            const coincideFecha = fila.dataset.fecha === fechaElegida;
            const coincideEstado = estadoElegido === "" || estado === estadoElegido;
            fila.hidden = !(coincideFecha && coincideEstado);
        });
        if (tituloCitas) {
            const fechaBonita = new Intl.DateTimeFormat("es-CO", {
                day: "2-digit", month: "long", year: "numeric"
            }).format(fechaSeleccionada);
            tituloCitas.textContent = "Citas programadas · " + fechaBonita;
        }
    }

    $("#mes-anterior").addEventListener("click", () => {
        mesMostrado.setMonth(mesMostrado.getMonth() - 1);
        actualizarCalendario();
    });
    $("#mes-siguiente").addEventListener("click", () => {
        mesMostrado.setMonth(mesMostrado.getMonth() + 1);
        actualizarCalendario();
    });

    calendario.addEventListener("click", (evento) => {
        const dia = evento.target.closest("button.day");
        if (!dia) return;
        const [anio, mes, diaMes] = dia.dataset.fecha.split("-").map(Number);
        fechaSeleccionada = new Date(anio, mes - 1, diaMes);
        fechaSeleccionada.setHours(0, 0, 0, 0);
        $("#fecha").value = dia.dataset.fecha;
        actualizarCalendario();
        aplicarFiltro();
    });

    // Al agendar o editar, la cita queda asociada al día seleccionado.
    // El filtro por estado y el filtro por fecha se aplican juntos.
    actualizarCalendario();
    aplicarFiltro();
    if (filtro) filtro.addEventListener("change", aplicarFiltro);
}

/* =====================================================
   4. TRATAMIENTOS (tratamientos.html)
   - Filtra la tabla por texto y por categoría
   - Activa / desactiva un tratamiento con el botón de la fila
   - Valida el formulario y agrega el tratamiento a la tabla
   BD: tratamientos (INSERT / UPDATE activo)
   ===================================================== */
function iniciarTratamientos() {
    const formulario = $("#form-tratamiento");
    if (!formulario) return;

    const cuerpo = $(".tabla-datos tbody");
    const buscador = $("#buscar-tratamiento");
    const filtroCategoria = $("#filtro-categoria");

    function filtrar() {
        const texto = buscador.value.trim().toLowerCase();
        const categoria = filtroCategoria.value;
        let visibles = 0;
        $$("tr", cuerpo).forEach((fila) => {
            const nombre = fila.children[0].textContent.toLowerCase();
            const cat = fila.children[1].textContent;
            const coincide = nombre.includes(texto) && (categoria === "" || cat === categoria);
            fila.hidden = !coincide;
            if (coincide) visibles++;
        });
        $("#conteo-tratamientos").textContent = visibles + (visibles === 1 ? " tratamiento" : " tratamientos");
    }
    buscador.addEventListener("input", filtrar);
    filtroCategoria.addEventListener("change", filtrar);

    // Desactivar: PATCH /api/tratamientos/{id}/desactivar
    cuerpo.addEventListener("click", (evento) => {
        if (!evento.target.matches(".eliminar")) return;
        const fila = evento.target.closest("tr");
        api("/tratamientos/" + fila.dataset.id + "/desactivar", { method: "PATCH" })
            .then(() => {
                const insignia = $(".badge", fila);
                insignia.textContent = "Inactivo";
                insignia.classList.remove("badge-activo");
                insignia.classList.add("badge-inactivo");
                evento.target.disabled = true;
                evento.target.textContent = "Desactivado";
            })
            .catch((error) => mostrarAviso(formulario, error.message));
    });

    // Fila de la tabla a partir de lo que devuelve la API
    function filaTratamiento(t) {
        const fila = document.createElement("tr");
        fila.dataset.id = t.idTratamiento;
        [t.nombre, t.categoria ? t.categoria.nombre : "—", t.descripcion || "—", t.duracionMinutos + " min", pesosApi(t.precioBase)].forEach((texto, i) => {
            const td = document.createElement("td");
            td.textContent = texto;
            if (i === 4) td.className = "num";
            fila.appendChild(td);
        });
        fila.insertAdjacentHTML("beforeend", `
            <td><span class="badge ${t.activo ? "badge-activo" : "badge-inactivo"}">${t.activo ? "Activo" : "Inactivo"}</span></td>
            <td class="acciones-tabla"><button class="editar" type="button">Editar</button><button class="eliminar" type="button" ${t.activo ? "" : "disabled"}>${t.activo ? "Desactivar" : "Desactivado"}</button></td>`);
        return fila;
    }

    // Al abrir la página: GET /api/tratamientos
    api("/tratamientos")
        .then((lista) => {
            cuerpo.innerHTML = "";
            lista.forEach((t) => cuerpo.appendChild(filaTratamiento(t)));
            filtrar();
        })
        .catch(() => mostrarAviso(formulario, "No se pudo conectar con la API (¿está encendida en el puerto 8081?). Se muestran datos de ejemplo."));

    // Validar y agregar
    limpiarInvalidoAlEscribir(formulario);
    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const nombre = $("#t-nombre");
        const categoria = $("#t-categoria");
        const duracion = $("#t-duracion");
        const precio = $("#t-precio");
        const sesiones = $("#t-sesiones");

        if (nombre.value.trim().length < 3) return marcarInvalido(formulario, nombre, "El nombre debe tener al menos 3 caracteres.");
        if (categoria.value === "") return marcarInvalido(formulario, categoria, "Selecciona una categoría.");
        if (!(Number(duracion.value) >= 5)) return marcarInvalido(formulario, duracion, "La duración mínima es de 5 minutos.");
        if (precio.value === "" || Number(precio.value) < 0) return marcarInvalido(formulario, precio, "Escribe un precio base válido (no negativo).");
        if (!(Number(sesiones.value) >= 1)) return marcarInvalido(formulario, sesiones, "Las sesiones recomendadas son mínimo 1.");

        // POST /api/tratamientos
        const datos = {
            categoria: { idCategoria: Number(categoria.value) },
            nombre: nombre.value.trim(),
            descripcion: $("#t-descripcion").value.trim() || null,
            duracionMinutos: Number(duracion.value),
            precioBase: Number(precio.value),
            numeroSesionesRecomendadas: Number(sesiones.value),
            activo: $("#t-activo").value === "1",
        };
        api("/tratamientos", { method: "POST", body: datos })
            .then((creado) => {
                cuerpo.appendChild(filaTratamiento(creado));
                formulario.reset();
                mostrarAviso(formulario, "Tratamiento guardado en la base de datos.", "exito");
                filtrar();
            })
            .catch((error) => mostrarAviso(formulario, error.message));
    });

    // El botón "Nuevo" limpia avisos
    formulario.addEventListener("reset", () => quitarAviso(formulario));

    filtrar();
}

/* =====================================================
   5. PACIENTES (pacientes.html)
   - Busca en la tabla por nombre o documento (al escribir y con el botón)
   - Calcula la edad a partir de la fecha de nacimiento
   - Valida el formulario y agrega el paciente a la tabla
   BD: pacientes (INSERT); la edad NO se guarda, se calcula
   ===================================================== */
function iniciarPacientes() {
    const formulario = $("#form-paciente");
    if (!formulario) return;

    const cuerpo = $(".tabla-pacientes tbody");
    const buscador = $("#buscar-paciente");
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Búsqueda
    function buscar() {
        const texto = buscador.value.trim().toLowerCase();
        $$("tr", cuerpo).forEach((fila) => {
            const nombre = fila.children[0].textContent.toLowerCase();
            const documento = fila.children[1].textContent.toLowerCase();
            fila.hidden = !(nombre.includes(texto) || documento.includes(texto));
        });
    }
    buscador.addEventListener("input", buscar);
    $(".busqueda button").addEventListener("click", buscar);

    // Edad
    const nacimiento = $("#p-nacimiento");
    const edad = $("#p-edad");
    nacimiento.addEventListener("change", () => {
        if (!nacimiento.value) { edad.value = ""; return; }
        const hoy = new Date();
        const nac = new Date(nacimiento.value);
        let anios = hoy.getFullYear() - nac.getFullYear();
        const faltaCumple = hoy.getMonth() < nac.getMonth() || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate());
        if (faltaCumple) anios--;
        edad.value = anios >= 0 ? anios : "";
    });

    // Validar y agregar
    limpiarInvalidoAlEscribir(formulario);
    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const nombres = $("#p-nombres");
        const apellidos = $("#p-apellidos");
        const tipoDoc = $("#p-tipo-doc");
        const documento = $("#p-documento");
        const email = $("#p-email");
        const telefono = $("#p-telefono");
        const acepta = $("#p-acepta");

        if (nombres.value.trim() === "") return marcarInvalido(formulario, nombres, "Escribe los nombres del paciente.");
        if (apellidos.value.trim() === "") return marcarInvalido(formulario, apellidos, "Escribe los apellidos del paciente.");
        if (tipoDoc.value === "") return marcarInvalido(formulario, tipoDoc, "Selecciona el tipo de documento.");
        if (!/^\d{5,20}$/.test(documento.value.trim())) return marcarInvalido(formulario, documento, "El documento debe tener solo números (mínimo 5).");
        if (nacimiento.value === "") return marcarInvalido(formulario, nacimiento, "Indica la fecha de nacimiento.");
        if (edad.value === "") return marcarInvalido(formulario, nacimiento, "La fecha de nacimiento no puede ser futura.");
        if (email.value.trim() !== "" && !regexEmail.test(email.value.trim())) return marcarInvalido(formulario, email, "El correo no tiene un formato válido.");
        if (telefono.value.trim() !== "" && !/^\d{7,15}$/.test(telefono.value.trim())) return marcarInvalido(formulario, telefono, "El teléfono debe tener entre 7 y 15 números.");
        if (!acepta.checked) return marcarInvalido(formulario, acepta, "Debe aceptarse el tratamiento de datos personales.");

        // POST /api/pacientes (la API valida documento repetido → 409)
        const datos = {
            tipoDocumento: tipoDoc.value,
            numeroDocumento: documento.value.trim(),
            nombres: nombres.value.trim(),
            apellidos: apellidos.value.trim(),
            fechaNacimiento: nacimiento.value,
            sexo: $("#p-sexo").value || null,
            telefono: telefono.value.trim() || null,
            email: email.value.trim() || null,
            direccion: $("#p-direccion").value.trim() || null,
            ciudad: $("#p-ciudad").value.trim() || null,
            contactoEmergenciaNombre: $("#p-emerg-nombre").value.trim() || null,
            contactoEmergenciaTelefono: $("#p-emerg-telefono").value.trim() || null,
            observaciones: $("#p-observaciones").value.trim() || null,
            estado: $("#p-estado").value || "Activo",
            aceptaTratamientoDatos: true,
        };
        api("/pacientes", { method: "POST", body: datos })
            .then((creado) => {
                cuerpo.prepend(filaPaciente(creado));
                formulario.reset();
                mostrarAviso(formulario, "Paciente guardado en la base de datos.", "exito");
            })
            .catch((error) => mostrarAviso(formulario, error.message));
    });

    // Eliminar: DELETE /api/pacientes/{id}
    cuerpo.addEventListener("click", (evento) => {
        if (!evento.target.matches(".eliminar") || !confirm("¿Eliminar este paciente?")) return;
        const fila = evento.target.closest("tr");
        api("/pacientes/" + fila.dataset.id, { method: "DELETE" })
            .then(() => fila.remove())
            .catch((error) => mostrarAviso(formulario, error.message));
    });

    // Construye una fila de la tabla con los datos que devuelve la API
    function filaPaciente(p) {
        const fila = document.createElement("tr");
        fila.dataset.id = p.idPaciente;
        const fecha = p.fechaRegistro ? new Date(p.fechaRegistro).toLocaleDateString("es-CO") : "—";
        [`${p.nombres} ${p.apellidos}`, p.numeroDocumento, p.telefono || "—", p.email || "—", fecha].forEach((texto) => {
            const td = document.createElement("td");
            td.textContent = texto;
            fila.appendChild(td);
        });
        const activo = p.estado === "Activo";
        fila.insertAdjacentHTML("beforeend", `
            <td><span class="badge ${activo ? "badge-activo" : "badge-inactivo"}">${p.estado}</span></td>
            <td class="acciones-tabla"><button class="editar" type="button">Editar</button><button class="eliminar" type="button">Eliminar</button></td>`);
        return fila;
    }

    // Al abrir la página: GET /api/pacientes
    api("/pacientes")
        .then((lista) => {
            cuerpo.innerHTML = "";
            lista.forEach((p) => cuerpo.appendChild(filaPaciente(p)));
        })
        .catch(() => mostrarAviso(formulario, "No se pudo conectar con la API (¿está encendida en el puerto 8081?). Se muestran datos de ejemplo."));

    formulario.addEventListener("reset", () => { quitarAviso(formulario); edad.value = ""; });
}

/* El arranque único de todos los módulos está al final del archivo. */


/* =====================================================
   EXTRAS DE LA ENTREGA (se agregan sin tocar los módulos anteriores)
   6. Sesión y redirecciones   7. Modo sin API (arreglos)
   8. Resumen de citas (arreglo)   9. Facturas emitidas (arreglo)
   10. Reportes   11. Configuración
   ===================================================== */

/* ---------- 6. SESIÓN Y REDIRECCIONES ----------
   Si no hay sesión se vuelve al inicio de sesión; "Cerrar sesión" borra la sesión y redirige. */
function iniciarSesion() {
    if (!$("#form-login") && !sessionStorage.getItem("usuario")) {
        window.location.href = "inicio-sesion.html";
        return;
    }
    $$(".cerrar-sesion").forEach((enlace) =>
        enlace.addEventListener("click", (evento) => {
            evento.preventDefault();
            sessionStorage.removeItem("usuario");
            window.location.href = "inicio-sesion.html";
        })
    );
}

/* ---------- 7. MODO SIN API ----------
   Si la API (puerto 8081) está apagada, crear pacientes/tratamientos sigue funcionando
   guardándolos en arreglos en memoria. Con la API encendida todo funciona como antes. */
const pacientesLocal = [];
const tratamientosLocal = [];

function apiLocal(ruta, opciones, errorOriginal) {
    const datos = opciones.body;
    if (opciones.method === "POST" && ruta === "/pacientes") {
        if (pacientesLocal.some((p) => p.numeroDocumento === datos.numeroDocumento)) {
            throw new Error("Ya existe un paciente con ese documento.");
        }
        const nuevo = { idPaciente: "L" + Date.now(), ...datos, fechaRegistro: new Date().toISOString() };
        pacientesLocal.push(nuevo);
        return nuevo;
    }
    if (opciones.method === "POST" && ruta === "/tratamientos") {
        if (tratamientosLocal.some((t) => t.nombre.toLowerCase() === datos.nombre.toLowerCase())) {
            throw new Error("Ese tratamiento ya existe.");
        }
        const opcion = [...$("#t-categoria").options].find((o) => o.value === String(datos.categoria.idCategoria));
        const nuevo = { idTratamiento: "L" + Date.now(), ...datos, categoria: { nombre: opcion ? opcion.textContent : "—" } };
        tratamientosLocal.push(nuevo);
        return nuevo;
    }
    if (opciones.method === "DELETE" || opciones.method === "PATCH") return null;
    throw errorOriginal; // GET: se mantienen los datos de ejemplo de la página
}

if (typeof api === "function") {
    const apiReal = api;
    window.api = async function (ruta, opciones = {}) {
        try {
            return await apiReal(ruta, opciones);
        } catch (error) {
            if (error.name !== "TypeError") throw error; // error devuelto por la API: se muestra igual
            return apiLocal(ruta, opciones, error);
        }
    };
}

/* ---------- 8. RESUMEN DE CITAS (arreglo + reduce) ---------- */
function iniciarResumenCitas() {
    const cuerpo = $("table.citas tbody");
    if (!cuerpo || !$("#form-cita")) return;

    const resumen = document.createElement("p");
    resumen.className = "resumen-citas";
    cuerpo.closest("table").before(resumen);

    function actualizar() {
        // Arreglo de objetos construido recorriendo la tabla
        const citas = $$("tr", cuerpo).map((fila) => ({
            paciente: fila.children[1].textContent.trim(),
            tratamiento: fila.children[2].textContent.trim(),
            estado: fila.children[3].textContent.trim(),
        }));
        // Conteo por estado con reduce
        const porEstado = citas.reduce((acc, c) => {
            acc[c.estado] = (acc[c.estado] || 0) + 1;
            return acc;
        }, {});
        const detalle = Object.entries(porEstado).map(([estado, n]) => estado + ": " + n).join(" · ");
        resumen.textContent = "Total de citas: " + citas.length + (detalle ? " · " + detalle : "");
    }

    cuerpo.addEventListener("click", () => setTimeout(actualizar, 0));
    $("#form-cita").addEventListener("submit", () => setTimeout(actualizar, 0));
    actualizar();
}

/* ---------- 9. FACTURAS EMITIDAS (arreglo + cálculo del total facturado) ---------- */
function iniciarListaFacturas() {
    const formulario = $("#form-factura");
    if (!formulario) return;
    const cuerpo = $(".table-card tbody");
    const titulo = $(".table-card h3");
    const aEntero = (texto) => Number(texto.replace(/\D/g, "")) || 0;

    // Arreglo con las facturas que ya muestra la tabla
    const facturas = $$("tr", cuerpo).map((fila) => ({
        numero: fila.children[0].textContent.trim(),
        estado: fila.children[5].textContent.trim(),
        total: aEntero(fila.children[4].textContent),
    }));

    function mostrarTotal() {
        const facturado = facturas.filter((f) => f.estado !== "Anulada").reduce((suma, f) => suma + f.total, 0);
        titulo.textContent = `Facturas emitidas (${facturas.length}) · Total facturado: ${formatoPesos(facturado)}`;
    }

    // Se ejecuta después de la validación existente: solo actúa si la factura fue válida
    formulario.addEventListener("submit", () => {
        const aviso = $(".aviso", formulario);
        if (!aviso || !aviso.classList.contains("aviso-exito")) return;

        const numero = "F-" + String(facturas.length + 1).padStart(4, "0");
        const [anio, mes, dia] = $("#f-fecha").value.split("-");
        const estado = $("#f-estado").value;
        const total = aEntero($("#resumen-total").textContent);
        facturas.push({ numero, estado, total });

        const fila = document.createElement("tr");
        [numero, `${dia}/${mes}/${anio}`, $("#f-paciente").value.trim(), $("#f-metodo").value, formatoPesos(total)].forEach((texto, i) => {
            const td = document.createElement("td");
            td.textContent = texto;
            if (i === 4) td.className = "num";
            fila.appendChild(td);
        });
        const clase = estado === "Pagada" ? "badge-activo" : estado === "Anulada" ? "badge-inactivo" : "badge-pendiente";
        fila.insertAdjacentHTML("beforeend", `
            <td><span class="badge ${clase}">${estado}</span></td>
            <td class="acciones-tabla"><button class="editar" type="button">Ver</button><button class="eliminar" type="button">Anular</button></td>`);
        cuerpo.prepend(fila);

        $("#f-numero").value = numero;
        mostrarAviso(formulario, `Factura ${numero} guardada. Total a cobrar: ${formatoPesos(total)}.`, "exito");
        mostrarTotal();
    });
    mostrarTotal();
}

/* ---------- 10. REPORTES: validar fechas y exportar CSV ---------- */
function iniciarReportes() {
    const formulario = $("#form-reporte");
    if (!formulario) return;
    const desde = $("#r-desde");
    const hasta = $("#r-hasta");

    limpiarInvalidoAlEscribir(formulario);
    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        if (desde.value && hasta.value && hasta.value < desde.value) {
            return marcarInvalido(formulario, hasta, "La fecha final no puede ser anterior a la inicial.");
        }
        $$(".invalido", formulario).forEach((c) => c.classList.remove("invalido"));
        mostrarAviso(formulario, "Reporte generado" + (desde.value ? " desde " + desde.value : "") + (hasta.value ? " hasta " + hasta.value : "") + ".", "exito");
    });

    // Exportar CSV con los datos de las barras (arreglo de filas)
    $(".nuevo", formulario).addEventListener("click", () => {
        const filas = [["Concepto", "Valor"], ...$$(".barra-fila").map((f) => [$(".barra-etiqueta", f).textContent, $(".barra-valor", f).textContent])];
        const csv = filas.map((f) => f.map((c) => '"' + c.replace(/"/g, '""') + '"').join(",")).join("\n");
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
        enlace.download = "reporte-bellasoft.csv";
        enlace.click();
        URL.revokeObjectURL(enlace.href);
    });
}

/* ---------- 11. CONFIGURACIÓN: validar usuario y rol ---------- */
function iniciarConfiguracion() {
    const formUsuario = $("#form-usuario");
    const formRol = $("#form-rol");
    if (!formUsuario || !formRol) return;
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    limpiarInvalidoAlEscribir(formUsuario);
    formUsuario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const nombres = $("#u-nombres");
        const apellidos = $("#u-apellidos");
        const email = $("#u-email");
        const rol = $("#u-rol");
        const password = $("#u-password");

        if (nombres.value.trim() === "") return marcarInvalido(formUsuario, nombres, "Escribe los nombres del usuario.");
        if (apellidos.value.trim() === "") return marcarInvalido(formUsuario, apellidos, "Escribe los apellidos del usuario.");
        if (!regexEmail.test(email.value.trim())) return marcarInvalido(formUsuario, email, "El correo no tiene un formato válido.");
        if (rol.value === "") return marcarInvalido(formUsuario, rol, "Selecciona un rol.");
        if (password.value.length < 8) return marcarInvalido(formUsuario, password, "La contraseña debe tener mínimo 8 caracteres.");

        $$(".invalido", formUsuario).forEach((c) => c.classList.remove("invalido"));
        mostrarAviso(formUsuario, "Usuario válido. Listo para guardar.", "exito");
    });
    formUsuario.addEventListener("reset", () => quitarAviso(formUsuario));

    // Roles: el nombre es obligatorio y no puede repetirse (se compara contra un arreglo)
    limpiarInvalidoAlEscribir(formRol);
    formRol.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const nombre = $("#rol-nombre");
        const existentes = $$(".tabla-datos")[1] ? $$("tbody tr", $$(".tabla-datos")[1]).map((f) => f.children[0].textContent.trim().toLowerCase()) : [];

        if (nombre.value.trim() === "") return marcarInvalido(formRol, nombre, "Escribe el nombre del rol.");
        if (existentes.includes(nombre.value.trim().toLowerCase())) return marcarInvalido(formRol, nombre, "Ese rol ya existe.");

        $$(".invalido", formRol).forEach((c) => c.classList.remove("invalido"));
        mostrarAviso(formRol, "Rol válido. Listo para guardar.", "exito");
    });
    formRol.addEventListener("reset", () => quitarAviso(formRol));
}

document.addEventListener("DOMContentLoaded", () => {
    iniciarLogin();
    iniciarFacturacion();
    iniciarCitas();
    iniciarTratamientos();
    iniciarPacientes();

    iniciarSesion();
    iniciarResumenCitas();
    iniciarListaFacturas();
    iniciarReportes();
    iniciarConfiguracion();
});
