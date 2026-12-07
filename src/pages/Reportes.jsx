import { useEffect, useState } from "react";
import { api, aPesos } from "../api";
import StatCard from "../components/StatCard";
import Aviso from "../components/Aviso";

// Barra horizontal: el ancho es el valor relativo al mayor de la lista
function Barras({ filas, formato = (v) => v }) {
  const mayor = Math.max(...filas.map((f) => f.valor), 1);
  return (
    <div className="barras">
      {filas.map((f) => (
        <div className="barra-fila" key={f.etiqueta}>
          <span className="barra-etiqueta">{f.etiqueta}</span>
          <span className="barra-pista"><span className="barra-relleno" style={{ width: (f.valor / mayor) * 100 + "%" }}></span></span>
          <span className="barra-valor">{formato(f.valor)}</span>
        </div>
      ))}
      {filas.length === 0 && <p>Sin datos en el periodo.</p>}
    </div>
  );
}

function Reportes() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [r, setR] = useState(null);
  const [aviso, setAviso] = useState(null);

  const generar = (d = desde, h = hasta) => {
    const params = new URLSearchParams();
    if (d) params.set("desde", d);
    if (h) params.set("hasta", h);
    api("/reportes/resumen?" + params)
      .then((datos) => { setR(datos); setAviso(null); })
      .catch((e) => setAviso({ tipo: "error", texto: e.message }));
  };

  // Al abrir la pantalla se pide el reporte del mes actual (la API usa ese rango por defecto)
  useEffect(() => { generar("", ""); }, []);

  const exportarCSV = () => {
    if (!r) return;
    const filas = [
      ["Reporte BellaSoft", r.desde + " a " + r.hasta], ["Ingresos", r.ingresos], ["Facturas emitidas", r.facturasEmitidas],
      ["Citas atendidas", r.citasAtendidas], ["Pacientes nuevos", r.pacientesNuevos], [],
      ["Tratamiento", "Ingresos"], ...r.ingresosPorTratamiento.map((i) => [i.tratamiento, i.ingresos]), [],
      ["Estado de cita", "Cantidad"], ...Object.entries(r.citasPorEstado),
    ];
    const csv = filas.map((f) => f.map((c) => '"' + String(c).replaceAll('"', '""') + '"').join(",")).join("\n");
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    enlace.download = "reporte-bellasoft.csv";
    enlace.click();
  };

  const enviar = (e) => {
    e.preventDefault();
    if (desde && hasta && hasta < desde) return setAviso({ tipo: "error", texto: "La fecha 'hasta' no puede ser anterior a 'desde'." });
    generar();
  };

  return (
    <div className="content">
      <p className="breadcrumb">Inicio &gt; Reportes</p>
      <h1>Reportes</h1>
      <Aviso aviso={aviso} />

      <form className="filtros" onSubmit={enviar}>
        <div className="campo"><label htmlFor="r-desde">Desde</label><input id="r-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></div>
        <div className="campo"><label htmlFor="r-hasta">Hasta</label><input id="r-hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></div>
        <button className="guardar" type="submit">Generar reporte</button>
        <button className="nuevo" type="button" onClick={exportarCSV}>Exportar CSV</button>
      </form>

      {r ? (
        <>
          <p>Periodo: {r.desde} a {r.hasta}</p>
          <section className="stats">
            <StatCard emoji="💰" etiqueta="Ingresos" valor={aPesos(r.ingresos)} />
            <StatCard emoji="🧾" etiqueta="Facturas emitidas" valor={r.facturasEmitidas} />
            <StatCard emoji="✅" etiqueta="Citas atendidas" valor={r.citasAtendidas} />
            <StatCard emoji="👥" etiqueta="Pacientes nuevos" valor={r.pacientesNuevos} />
          </section>
          <section className="grid-2">
            <div className="panel">
              <div className="panel-title">Ingresos por tratamiento</div>
              <Barras formato={aPesos} filas={r.ingresosPorTratamiento.map((i) => ({ etiqueta: i.tratamiento, valor: Number(i.ingresos) }))} />
            </div>
            <div className="panel">
              <div className="panel-title">Citas por estado</div>
              <Barras filas={Object.entries(r.citasPorEstado).map(([etiqueta, valor]) => ({ etiqueta, valor }))} />
            </div>
          </section>
        </>
      ) : !aviso && <p className="aviso">Cargando…</p>}
    </div>
  );
}

export default Reportes;
