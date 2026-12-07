import { useEffect, useState } from "react";
import { api } from "../api";
import TratamientoCard from "./TratamientoCard";

function Catalogo({ onAgregar }) {
  // ---- ESTADOS (useState): variable + su "set" ----
  const [tratamientos, setTratamientos] = useState([]); // datos que llegan de la API
  const [cargando, setCargando] = useState(true);        // booleano
  const [error, setError] = useState("");                // texto vacío = sin error
  const [texto, setTexto] = useState("");                // lo que escribe el usuario
  const [categoria, setCategoria] = useState("todas");   // filtro del select

  // ---- EFECTO (useEffect): sincroniza con un sistema externo (la API) ----
  // El arreglo [] al final significa: ejecútalo UNA sola vez, cuando el componente se monta.
  useEffect(() => {
    api("/tratamientos/activos")
      .then((datos) => setTratamientos(datos))
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  // ---- Retornos tempranos: cargando / error ----
  if (cargando) return <p className="aviso">Cargando tratamientos…</p>;
  if (error)
    return (
      <p className="aviso error">
        No se pudo conectar con la API: {error}. ¿Está corriendo en el puerto 8080?
      </p>
    );

  // Categorías únicas para el select (a partir de los datos que llegaron)
  const categorias = [...new Set(tratamientos.map((t) => t.categoria?.nombre))];

  // Filtro: se calcula en cada render, no se guarda en otro estado (evita estados redundantes)
  const visibles = tratamientos.filter(
    (t) =>
      t.nombre.toLowerCase().includes(texto.toLowerCase()) &&
      (categoria === "todas" || t.categoria?.nombre === categoria)
  );

  return (
    <section id="catalogo">
      <div className="filtros">
        {/* onChange: cada tecla actualiza el estado */}
        <input
          type="search"
          placeholder="Buscar tratamiento…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="todas">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => { setTexto(""); setCategoria("todas"); }}>
          Limpiar
        </button>
      </div>

      <div className="grilla">
        {/* map + key única (el ID de la base de datos) */}
        {visibles.map((t) => (
          <TratamientoCard key={t.idTratamiento} tratamiento={t} onAgregar={onAgregar} />
        ))}
      </div>

      {visibles.length === 0 && <p className="aviso">No hay resultados.</p>}
    </section>
  );
}

export default Catalogo;
