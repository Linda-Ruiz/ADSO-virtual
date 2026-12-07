import { aPesos } from "../api";

// Recibe el arreglo "items" (estado del padre) y calcula el total con reduce
function Carrito({ items, onQuitar, onVaciar }) {
  const total = items.reduce((suma, item) => suma + Number(item.precioBase), 0);

  return (
    <aside id="carrito" className="carrito">
      <h2>Mi selección ({items.length})</h2>

      {/* Renderizado condicional con && */}
      {items.length === 0 && <p>Aún no has agregado tratamientos.</p>}

      <ul>
        {items.map((item, indice) => (
          // Aquí el mismo tratamiento puede repetirse, por eso la key combina id + posición
          <li key={item.idTratamiento + "-" + indice}>
            {item.nombre} — {aPesos(item.precioBase)}
            <button type="button" onClick={() => onQuitar(indice)}>✕</button>
          </li>
        ))}
      </ul>

      <p className="total">Total: {aPesos(total)}</p>
      {items.length > 0 && (
        <button type="button" onClick={onVaciar}>
          Vaciar
        </button>
      )}
    </aside>
  );
}

export default Carrito;
