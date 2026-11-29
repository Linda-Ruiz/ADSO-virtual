git status/* =====================================================
   api.js – Conexión del front con la API REST de BellaSoft
   (Spring Boot, puerto 8081). Usa fetch() y devuelve JSON.
   ===================================================== */
const API_URL = "http://localhost:8081/api";

async function api(ruta, opciones = {}) {
    const respuesta = await fetch(API_URL + ruta, {
        headers: { "Content-Type": "application/json" },
        ...opciones,
        body: opciones.body ? JSON.stringify(opciones.body) : undefined,
    });
    if (respuesta.status === 204) return null;            // DELETE correcto: sin cuerpo
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok) {
        // La API responde { estado, error, mensaje, detalles[] }
        const detalle = datos && datos.detalles && datos.detalles.length ? " " + datos.detalles.join("; ") : "";
        throw new Error(((datos && datos.mensaje) || "Error " + respuesta.status) + detalle);
    }
    return datos;
}

const pesosApi = (v) => "$" + Number(v).toLocaleString("es-CO");
