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

    recalcular();
}

/* ---------- Arranque ---------- */
document.addEventListener("DOMContentLoaded", () => {
    iniciarLogin();
    iniciarFacturacion();
});
