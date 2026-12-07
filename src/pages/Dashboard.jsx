import { Link } from "react-router-dom";
import useDatos from "../hooks/useDatos";
import StatCard from "../components/StatCard";
import Badge from "../components/Badge";
import Estado from "../components/Estado";
import { aPesos, hora } from "../api";

function Dashboard() {
  const pacientes = useDatos("/pacientes");
  const citas = useDatos("/citas");
  const tratamientos = useDatos("/tratamientos");
  const resumen = useDatos("/reportes/resumen");

  // Si cualquiera está cargando o falló, se muestra el aviso (retorno temprano)
  const pendiente = [pacientes, citas, tratamientos, resumen].find((x) => x.cargando || x.error);
  if (pendiente) return <div className="content"><Estado cargando={pendiente.cargando} error={pendiente.error} /></div>;

  const hoy = new Date().toISOString().slice(0, 10);
  // Últimas citas = las más recientes por fecha; próximas = desde hoy en adelante, ordenadas
  const ultimas = [...citas.datos].sort((a, b) => (b.fecha + b.horaInicio).localeCompare(a.fecha + a.horaInicio)).slice(0, 3);
  const proximas = citas.datos
    .filter((c) => c.fecha >= hoy && c.estado !== "Cancelada")
    .sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio))
    .slice(0, 5);

  return (
    <div className="content">
      <section className="stats">
        <StatCard emoji="👥" etiqueta="Pacientes" valor={pacientes.datos.length} />
        <StatCard emoji="🗓️" etiqueta="Citas" valor={citas.datos.length} />
        <StatCard emoji="🧴" etiqueta="Tratamientos" valor={tratamientos.datos.length} />
        <StatCard emoji="💰" etiqueta="Ingresos del mes" valor={aPesos(resumen.datos.ingresos)} />
      </section>

      <section className="actions">
        <Link className="btn btn-green" to="/citas">🟢 Ver todas</Link>
        <Link className="btn btn-pink" to="/citas">💗 Gestionar citas</Link>
      </section>

      <section className="panels">
        <div className="panel">
          <div className="panel-title">Últimas citas</div>
          <table>
            <thead><tr><th>Paciente</th><th>Documento</th><th>Teléfono</th><th>Estado</th></tr></thead>
            <tbody>
              {ultimas.map((c) => (
                <tr key={c.idCita}>
                  <td>{c.paciente.nombres} {c.paciente.apellidos}</td>
                  <td>{c.paciente.numeroDocumento}</td>
                  <td>{c.paciente.telefono}</td>
                  <td><Badge texto={c.paciente.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <div className="panel-title">Próximas citas</div>
          <table className="proximas">
            <thead><tr><th>Fecha</th><th>Hora</th><th>Paciente</th></tr></thead>
            <tbody>
              {proximas.map((c) => (
                <tr key={c.idCita}>
                  <td>{new Date(c.fecha + "T00:00").toLocaleDateString("es-CO")}</td>
                  <td>{hora(c.horaInicio)}</td>
                  <td>{c.paciente.nombres} {c.paciente.apellidos}</td>
                </tr>
              ))}
              {proximas.length === 0 && <tr><td colSpan="3">No hay citas próximas.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
