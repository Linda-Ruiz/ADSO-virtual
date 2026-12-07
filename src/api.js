// Conexión con la API REST de BellaSoft (Spring Boot, puerto 8080).
// Si la API está en otra dirección, define VITE_API_URL en un archivo .env
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

export async function api(ruta, opciones = {}) {
  const respuesta = await fetch(API_URL + ruta, {
    headers: { "Content-Type": "application/json" },
    ...opciones,
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  if (respuesta.status === 204) return null; // DELETE correcto: sin cuerpo
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // La API responde { estado, error, mensaje, detalles[] }
    const detalle = datos?.detalles?.length ? " " + datos.detalles.join("; ") : "";
    throw new Error((datos?.mensaje || "Error " + respuesta.status) + detalle);
  }
  return datos;
}

// ---- Utilidades de formato (toLocaleString, visto en clase) ----
export const aPesos = (valor) => "$" + Math.round(Number(valor) || 0).toLocaleString("es-CO");
export const fechaCorta = (iso) => (iso ? new Date(iso).toLocaleDateString("es-CO") : "—");
export const hoyISO = () => new Date().toISOString().slice(0, 10);
export const hora = (t) => (t ? t.slice(0, 5) : "");
