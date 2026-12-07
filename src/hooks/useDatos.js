import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

// Hook personalizado: encapsula el patrón useState + useEffect + fetch que se repite en cada pantalla.
// Devuelve los datos, si está cargando, el error y una función para volver a consultar.
export default function useDatos(ruta) {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const recargar = useCallback(() => {
    setCargando(true);
    api(ruta)
      .then((d) => { setDatos(d); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, [ruta]);

  // Se ejecuta al montar el componente (y si cambia la ruta)
  useEffect(() => { recargar(); }, [recargar]);

  return { datos, cargando, error, recargar };
}
