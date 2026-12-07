import { aPesos } from "../api";

// Componente CON props: recibe un objeto "tratamiento" y un evento "onAgregar" del padre.
// Desestructuración: { tratamiento, onAgregar } en vez de props.tratamiento / props.onAgregar
function TratamientoCard({ tratamiento, onAgregar }) {
  const { nombre, descripcion, categoria, duracionMinutos, precioBase, activo } = tratamiento;

  return (
    <article className="card">
      {/* categoria es un objeto anidado: { idCategoria, nombre, descripcion } */}
      <span className="chip">{categoria?.nombre}</span>
      <h2>{nombre}</h2>
      <p className="desc">{descripcion}</p>
      <p>⏱ {duracionMinutos} min</p>
      <p className="precio">{aPesos(precioBase)}</p>

      {/* Operador ternario: si es verdadero muestra lo primero, si no lo segundo */}
      <p className={activo ? "ok" : "agotado"}>{activo ? "Disponible" : "No disponible"}</p>

      {/* onClick recibe una función flecha: NO se escribe onClick={onAgregar(tratamiento)} */}
      <button type="button" disabled={!activo} onClick={() => onAgregar(tratamiento)}>
        Agregar
      </button>
    </article>
  );
}

export default TratamientoCard;
