import { useState } from "react";
import { api, aPesos } from "../api";
import useDatos from "../hooks/useDatos";
import Aviso from "../components/Aviso";
import Badge from "../components/Badge";
import Estado from "../components/Estado";

// Estado inicial del formulario (se reutiliza para "Nuevo")
const vacio = {
  nombre: "", idCategoria: "", duracionMinutos: "", precioBase: "",
  numeroSesionesRecomendadas: 1, activo: true, requiereConsentimiento: false, descripcion: "",
};

function Tratamientos() {
  const trat = useDatos("/tratamientos");
  const cats = useDatos("/categorias-tratamiento");
  const [form, setForm] = useState(vacio);
  const [editandoId, setEditandoId] = useState(null); // null = creando
  const [aviso, setAviso] = useState(null);
  const [texto, setTexto] = useState("");
  const [filtroCat, setFiltroCat] = useState("");

  if (trat.cargando || cats.cargando || trat.error || cats.error)
    return <div className="content"><Estado cargando={trat.cargando || cats.cargando} error={trat.error || cats.error} /></div>;

  // Un solo manejador para todos los campos: usa el atributo "name" del input
  const cambiar = (e) => {
    const { name, type, checked, value } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const validar = () => {
    if (form.nombre.trim() === "") return "El nombre es obligatorio.";
    if (!form.idCategoria) return "Selecciona una categoría.";
    if (Number(form.duracionMinutos) < 5) return "La duración mínima es de 5 minutos.";
    if (form.precioBase === "" || Number(form.precioBase) < 0) return "El precio no puede ser negativo.";
    return "";
  };

  // La API espera la categoría como objeto { idCategoria }
  const aCuerpo = () => ({
    nombre: form.nombre.trim(),
    descripcion: form.descripcion,
    categoria: { idCategoria: Number(form.idCategoria) },
    duracionMinutos: Number(form.duracionMinutos),
    precioBase: Number(form.precioBase),
    numeroSesionesRecomendadas: Number(form.numeroSesionesRecomendadas) || 1,
    requiereConsentimiento: form.requiereConsentimiento,
    activo: form.activo,
  });

  const nuevo = () => { setForm(vacio); setEditandoId(null); setAviso(null); };

  const guardar = async (e) => {
    e.preventDefault();
    const problema = validar();
    if (problema) return setAviso({ tipo: "error", texto: problema });
    try {
      if (editandoId) await api("/tratamientos/" + editandoId, { method: "PUT", body: aCuerpo() });
      else await api("/tratamientos", { method: "POST", body: aCuerpo() });
      setAviso({ tipo: "exito", texto: editandoId ? "Tratamiento actualizado." : "Tratamiento guardado." });
      setForm(vacio); setEditandoId(null);
      trat.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  const editar = (t) => {
    setEditandoId(t.idTratamiento);
    setForm({
      nombre: t.nombre, idCategoria: t.categoria.idCategoria, duracionMinutos: t.duracionMinutos,
      precioBase: t.precioBase, numeroSesionesRecomendadas: t.numeroSesionesRecomendadas,
      activo: t.activo, requiereConsentimiento: t.requiereConsentimiento, descripcion: t.descripcion || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const desactivar = async (t) => {
    try {
      await api("/tratamientos/" + t.idTratamiento + "/desactivar", { method: "PATCH" });
      setAviso({ tipo: "exito", texto: "Tratamiento desactivado." });
      trat.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  // Filtro calculado en cada render (no se guarda en otro estado)
  const visibles = trat.datos
    .filter((t) => t.nombre.toLowerCase().includes(texto.toLowerCase()))
    .filter((t) => !filtroCat || t.categoria?.nombre === filtroCat)
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  return (
    <div className="content">
      <p className="breadcrumb">Inicio &gt; Tratamientos</p>
      <h1>Gestión de Tratamientos</h1>
      <Aviso aviso={aviso} />

      <form className="formulario-paciente" onSubmit={guardar} noValidate>
        <section className="form-card">
          <h3>{editandoId ? "Editando tratamiento #" + editandoId : "Información del tratamiento"}</h3>
          <div className="formulario">
            <div className="campo">
              <label htmlFor="t-nombre">Nombre</label>
              <input id="t-nombre" name="nombre" maxLength={120} value={form.nombre} onChange={cambiar} />
            </div>
            <div className="campo">
              <label htmlFor="t-categoria">Categoría</label>
              <select id="t-categoria" name="idCategoria" value={form.idCategoria} onChange={cambiar}>
                <option value="">Seleccionar categoría</option>
                {cats.datos.map((c) => <option key={c.idCategoria} value={c.idCategoria}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="t-duracion">Duración (minutos)</label>
              <input id="t-duracion" name="duracionMinutos" type="number" min="5" step="5" value={form.duracionMinutos} onChange={cambiar} />
            </div>
            <div className="campo">
              <label htmlFor="t-precio">Precio base (COP)</label>
              <input id="t-precio" name="precioBase" type="number" min="0" step="1000" value={form.precioBase} onChange={cambiar} />
            </div>
            <div className="campo">
              <label htmlFor="t-sesiones">Sesiones recomendadas</label>
              <input id="t-sesiones" name="numeroSesionesRecomendadas" type="number" min="1" value={form.numeroSesionesRecomendadas} onChange={cambiar} />
            </div>
            <div className="campo campo-check">
              <label htmlFor="t-activo"><input id="t-activo" name="activo" type="checkbox" checked={form.activo} onChange={cambiar} /> Tratamiento activo</label>
            </div>
            <div className="campo campo-check campo-completo">
              <label htmlFor="t-consentimiento"><input id="t-consentimiento" name="requiereConsentimiento" type="checkbox" checked={form.requiereConsentimiento} onChange={cambiar} /> Requiere consentimiento informado</label>
            </div>
            <div className="campo campo-completo">
              <label htmlFor="t-descripcion">Descripción</label>
              <textarea id="t-descripcion" name="descripcion" rows="3" value={form.descripcion} onChange={cambiar} />
            </div>
          </div>
        </section>
        <div className="botones-formulario">
          <button className="guardar" type="submit">{editandoId ? "Actualizar" : "Guardar"}</button>
          <button className="nuevo" type="button" onClick={nuevo}>Nuevo</button>
        </div>
      </form>

      <section className="table-card">
        <h3>Tratamientos registrados <small>({visibles.length})</small></h3>
        <div className="filtros">
          <input type="search" placeholder="Buscar por nombre" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <select value={filtroCat} onChange={(e) => setFiltroCat(e.target.value)}>
            <option value="">Todas las categorías</option>
            {cats.datos.map((c) => <option key={c.idCategoria} value={c.nombre}>{c.nombre}</option>)}
          </select>
        </div>
        <div className="tabla-scroll">
          <table className="tabla-datos">
            <thead>
              <tr><th>Tratamiento</th><th>Categoría</th><th>Descripción</th><th>Duración</th><th className="num">Precio base</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {visibles.map((t) => (
                <tr key={t.idTratamiento}>
                  <td>{t.nombre}</td>
                  <td>{t.categoria?.nombre}</td>
                  <td>{t.descripcion}</td>
                  <td>{t.duracionMinutos} min</td>
                  <td className="num">{aPesos(t.precioBase)}</td>
                  <td><Badge texto={t.activo ? "Activo" : "Inactivo"} /></td>
                  <td className="acciones-tabla">
                    <button className="editar" type="button" onClick={() => editar(t)}>Editar</button>
                    {t.activo && <button className="eliminar" type="button" onClick={() => desactivar(t)}>Desactivar</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Tratamientos;
