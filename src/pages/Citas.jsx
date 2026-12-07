import { useState } from "react";
import { api, hoyISO, hora } from "../api";
import useDatos from "../hooks/useDatos";
import Aviso from "../components/Aviso";
import Estado from "../components/Estado";

const ESTADOS = ["Programada", "Confirmada", "Atendida", "Cancelada", "No asistió"];
const vacio = { idPaciente: "", idTratamiento: "", idProfesional: "", fecha: "", horaInicio: "", horaFin: "", estado: "Programada" };
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

// "No asistió" -> "noasistio" (así se llaman las clases CSS estado-*)
const claseEstado = (e) => "estado-" + e.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\s]/g, "");

function Citas() {
  const citas = useDatos("/citas");
  const pacientes = useDatos("/pacientes");
  const tratamientos = useDatos("/tratamientos/activos");
  const usuarios = useDatos("/usuarios");

  const [form, setForm] = useState(vacio);
  const [editandoId, setEditandoId] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState("");
  const [diaSel, setDiaSel] = useState(hoyISO());      // día elegido en el calendario
  const [mes, setMes] = useState(new Date());          // mes que se está viendo

  const todos = [citas, pacientes, tratamientos, usuarios];
  const pendiente = todos.find((x) => x.cargando || x.error);
  if (pendiente) return <div className="content"><Estado cargando={pendiente.cargando} error={pendiente.error} /></div>;

  // Solo profesionales activos pueden atender (regla de la API)
  const profesionales = usuarios.datos.filter((u) => u.activo && u.rol?.nombre === "Profesional");

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    if (Object.entries(form).some(([k, v]) => v === "")) return setAviso({ tipo: "error", texto: "Completa todos los campos de la cita." });
    if (form.horaFin <= form.horaInicio) return setAviso({ tipo: "error", texto: "La hora de fin debe ser posterior a la de inicio." });

    const cuerpo = {
      paciente: { idPaciente: Number(form.idPaciente) },
      tratamiento: { idTratamiento: Number(form.idTratamiento) },
      profesional: { idUsuario: Number(form.idProfesional) },
      fecha: form.fecha, horaInicio: form.horaInicio, horaFin: form.horaFin, estado: form.estado,
    };
    try {
      if (editandoId) await api("/citas/" + editandoId, { method: "PUT", body: cuerpo });
      else await api("/citas", { method: "POST", body: cuerpo });
      setAviso({ tipo: "exito", texto: editandoId ? "Cita actualizada." : "Cita agendada." });
      setForm(vacio); setEditandoId(null); citas.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message }); // incluye el cruce de horario (409)
    }
  };

  const editar = (c) => {
    setEditandoId(c.idCita);
    setForm({
      idPaciente: c.paciente.idPaciente, idTratamiento: c.tratamiento.idTratamiento, idProfesional: c.profesional.idUsuario,
      fecha: c.fecha, horaInicio: hora(c.horaInicio), horaFin: hora(c.horaFin), estado: c.estado,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelar = async (c) => {
    const motivo = window.prompt("Motivo de la cancelación (opcional):", "") ?? null;
    if (motivo === null) return;
    try {
      await api("/citas/" + c.idCita + "/cancelar?motivo=" + encodeURIComponent(motivo), { method: "PATCH" });
      setAviso({ tipo: "exito", texto: "Cita cancelada." });
      citas.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  // ---- Calendario del mes visto ----
  const anio = mes.getFullYear(), m = mes.getMonth();
  const diasMes = new Date(anio, m + 1, 0).getDate();
  const primerDia = (new Date(anio, m, 1).getDay() + 6) % 7; // lunes = 0
  const celdas = [...Array(primerDia).fill(null), ...Array.from({ length: diasMes }, (_, i) => i + 1)];
  const iso = (d) => `${anio}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const fechasConCita = new Set(citas.datos.map((c) => c.fecha));
  const semanas = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));

  const visibles = citas.datos
    .filter((c) => c.fecha === diaSel)
    .filter((c) => !filtroEstado || c.estado === filtroEstado)
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

  return (
    <div className="content">
      <p className="breadcrumb">Inicio &gt; Gestión de Citas</p>
      <h1>Gestión de Citas</h1>
      <Aviso aviso={aviso} />

      <section className="form-card">
        <form onSubmit={guardar} noValidate>
          <div className="form-grid">
            <label htmlFor="paciente">Paciente</label>
            <select id="paciente" name="idPaciente" value={form.idPaciente} onChange={cambiar}>
              <option value="">Seleccionar paciente</option>
              {pacientes.datos.filter((p) => p.estado === "Activo").map((p) => (
                <option key={p.idPaciente} value={p.idPaciente}>{p.nombres} {p.apellidos} — {p.numeroDocumento}</option>
              ))}
            </select>

            <label htmlFor="tratamiento">Tratamiento</label>
            <select id="tratamiento" name="idTratamiento" value={form.idTratamiento} onChange={cambiar}>
              <option value="">Seleccionar tratamiento</option>
              {tratamientos.datos.map((t) => <option key={t.idTratamiento} value={t.idTratamiento}>{t.nombre}</option>)}
            </select>

            <label htmlFor="profesional">Profesional</label>
            <select id="profesional" name="idProfesional" value={form.idProfesional} onChange={cambiar}>
              <option value="">Seleccionar profesional</option>
              {profesionales.map((u) => <option key={u.idUsuario} value={u.idUsuario}>{u.nombres} {u.apellidos}</option>)}
            </select>

            <label htmlFor="fecha">Fecha</label>
            <input id="fecha" name="fecha" type="date" value={form.fecha} onChange={cambiar} />
            <label htmlFor="horaInicio">Hora de inicio</label>
            <input id="horaInicio" name="horaInicio" type="time" value={form.horaInicio} onChange={cambiar} />
            <label htmlFor="horaFin">Hora de fin</label>
            <input id="horaFin" name="horaFin" type="time" value={form.horaFin} onChange={cambiar} />

            <label htmlFor="estado">Estado</label>
            <select id="estado" name="estado" value={form.estado} onChange={cambiar}>
              {ESTADOS.map((e) => <option key={e}>{e}</option>)}
            </select>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary">{editandoId ? "Actualizar cita" : "Agendar cita"}</button>
            {editandoId && <button type="button" className="btn-secundario" onClick={() => { setForm(vacio); setEditandoId(null); }}>Cancelar edición</button>}
          </div>
        </form>
      </section>

      <section className="lower">
        <div>
          <p className="section-title">
            <button type="button" className="btn-secundario" onClick={() => setMes(new Date(anio, m - 1, 1))}>‹</button>{" "}
            Calendario {MESES[m]} {anio}{" "}
            <button type="button" className="btn-secundario" onClick={() => setMes(new Date(anio, m + 1, 1))}>›</button>
          </p>
          <div className="calendar">
            <p className="month">{MESES[m].toUpperCase()}</p>
            <table>
              <thead><tr><th>Lu</th><th>Ma</th><th>Mi</th><th>Ju</th><th>Vi</th><th>Sa</th><th>Do</th></tr></thead>
              <tbody>
                {semanas.map((sem, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }, (_, j) => sem[j] ?? null).map((d, j) => (
                      <td key={j}>
                        {d && (
                          <span
                            className={"day" + (fechasConCita.has(iso(d)) ? " highlight" : "") + (iso(d) === diaSel ? " selected" : "")}
                            style={{ cursor: "pointer" }}
                            onClick={() => setDiaSel(iso(d))}
                          >{d}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <p className="section-title">Citas del {new Date(diaSel + "T00:00").toLocaleDateString("es-CO")}</p>
          <div className="filtros">
            <label htmlFor="filtro-estado">Filtrar por estado</label>
            <select id="filtro-estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="">Todos</option>
              {ESTADOS.map((e) => <option key={e}>{e}</option>)}
            </select>
          </div>
          <div className="table-wrap">
            <table className="citas">
              <thead><tr><th>Hora</th><th>Paciente</th><th>Tratamiento</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {visibles.map((c) => (
                  <tr key={c.idCita}>
                    <td>{hora(c.horaInicio)} – {hora(c.horaFin)}</td>
                    <td>{c.paciente.nombres} {c.paciente.apellidos}</td>
                    <td>{c.tratamiento.nombre}</td>
                    <td className={claseEstado(c.estado)}>{c.estado}</td>
                    <td>
                      <div className="acciones">
                        <button className="btn-editar" type="button" onClick={() => editar(c)}>Editar</button>
                        {c.estado !== "Cancelada" && <button className="btn-cancelar" type="button" onClick={() => cancelar(c)}>Cancelar</button>}
                      </div>
                    </td>
                  </tr>
                ))}
                {visibles.length === 0 && <tr><td colSpan="5">No hay citas para este día.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Citas;
