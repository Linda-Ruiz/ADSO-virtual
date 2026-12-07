// Muestra "Cargando…" o el error de la API. Úsalo como retorno temprano en cada página.
function Estado({ cargando, error }) {
  if (cargando) return <p className="aviso">Cargando…</p>;
  if (error) return <p className="aviso aviso-error">No se pudo conectar con la API: {error}. ¿Está corriendo en el puerto 8080?</p>;
  return null;
}
export default Estado;
