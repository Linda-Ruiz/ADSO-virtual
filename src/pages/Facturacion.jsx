  import { useState } from "react";
import { api, aPesos, fechaCorta, hoyISO } from "../api";
import useDatos from "../hooks/useDatos";
import Aviso from "../components/Aviso";
import Badge from "../components/Badge";
import Estado from "../components/Estado";

const lineaVacia = { idTratamiento: "", cantidad: 1 };

function Facturacion() {
  const facturas = useDatos("/facturas");
  const pagos = useDatos("/pagos");
  const pacientes = useDatos("/pacientes");
  const tratamientos = useDatos("/tratamientos/activos");

  const [idPaciente, setIdPaciente] = useState("");
  const [fecha, setFecha] = useState(hoyISO());
  const [metodo, setMetodo] = useState("Efectivo");
  const [estadoPago, setEstadoPago] = useState("Pendiente");
  const [lineas, setLineas] = useState([lineaVacia]); // arreglo de objetos: se edita con map
  const [descuento, setDescuento] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [detalle, setDetalle] = useState(null);       // { factura, lineas } de la factura que se está viendo

  const todos = [facturas, pagos, pacientes, tratamientos];
  const pendiente = todos.find((x) => x.cargando || x.error);
  if (pendiente) return <div className="content"><Estado cargando={pendiente.cargando} error={pendiente.error} /></div>;

  // Busca el tratamiento de una línea para tomar su precio base
  const precioDe = (idT) => Number(tratamientos.datos.find((t) => t.idTratamiento === Number(idT))?.precioBase || 0);

  // ---- Cálculos: se derivan del estado, no se guardan aparte ----
  const subtotal = lineas.reduce((s, l) => s + precioDe(l.idTratamiento) * Number(l.cantidad || 0), 0);
  const total = subtotal - Number(descuento || 0);

  // Siguiente número: F-0001, F-0002… según el mayor existente
  const siguiente = facturas.datos.reduce((mayor, f) => Math.max(mayor, parseInt(f.numeroFactura.replace(/\D/g, ""), 10) || 0), 0) + 1;
  const numero = "F-" + String(siguiente).padStart(4, "0");

  const cambiarLinea = (i, campo, valor) =>
    setLineas(lineas.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));
  const quitarLinea = (i) => setLineas(lineas.length > 1 ? lineas.filter((_, idx) => idx !== i) : [lineaVacia]);

  const limpiar = () => {
    setIdPaciente(""); setFecha(hoyISO()); setMetodo("Efectivo"); setEstadoPago("Pendiente");
    setLineas([lineaVacia]); setDescuento(0);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const validas = lineas.filter((l) => l.idTratamiento);
    if (!idPaciente) return setAviso({ tipo: "error", texto: "Selecciona un paciente." });
    if (validas.length === 0) return setAviso({ tipo: "error", texto: "Agrega al menos un tratamiento." });
    if (Number(descuento) > subtotal) return setAviso({ tipo: "error", texto: "El descuento no puede superar el subtotal." });

    let montoPago = 0;
    if (estadoPago === "Pagada") montoPago = total;
    if (estadoPago === "Parcial") {
      montoPago = Number(window.prompt("¿Cuánto pagó el paciente? (COP)", ""));
      if (!montoPago || montoPago <= 0 || montoPago >= total) return setAviso({ tipo: "error", texto: "El abono debe ser mayor a 0 y menor al total." });
    }

    try {
      // 1) Factura  2) Sus líneas de detalle  3) El pago (la API cambia sola Pendiente → Parcial → Pagada)
      const factura = await api("/facturas", {
        method: "POST",
        body: {
          numeroFactura: numero, paciente: { idPaciente: Number(idPaciente) },
          fechaEmision: fecha + "T" + new Date().toTimeString().slice(0, 8),
          subtotal, descuento: Number(descuento || 0), impuesto: 0, total, estadoPago: "Pendiente",
        },
      });
      for (const l of validas) {
        const t = tratamientos.datos.find((x) => x.idTratamiento === Number(l.idTratamiento));
        await api("/detalles-factura", {
          method: "POST",
          body: {
            factura: { idFactura: factura.idFactura }, tratamiento: { idTratamiento: t.idTratamiento },
            descripcion: t.nombre, cantidad: Number(l.cantidad), precioUnitario: Number(t.precioBase),
            subtotal: Number(t.precioBase) * Number(l.cantidad),
          },
        });
      }
      if (montoPago > 0) {
        await api("/pagos", { method: "POST", body: { factura: { idFactura: factura.idFactura }, monto: montoPago, metodoPago: metodo } });
      }
      setAviso({ tipo: "exito", texto: "Factura " + numero + " guardada." });
      limpiar(); facturas.recargar(); pagos.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  const ver = async (f) => {
    try {
      const lineasF = await api("/facturas/" + f.idFactura + "/detalles");
      setDetalle({ factura: f, lineas: lineasF });
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  const anular = async (f) => {
    if (!window.confirm("¿Anular la factura " + f.numeroFactura + "?")) return;
    try {
      await api("/facturas/" + f.idFactura + "/anular", { method: "PATCH" });
      setAviso({ tipo: "exito", texto: "Factura anulada." });
      facturas.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  // Método de pago de una factura = el del último pago registrado
  const metodoDe = (idF) => pagos.datos.filter((p) => p.factura.idFactura === idF).at(-1)?.metodoPago || "—";
  const ordenadas = [...facturas.datos].sort((a, b) => b.idFactura - a.idFactura);

  return (
    <div className="content">
      <p className="breadcrumb">Inicio &gt; Facturación</p>
      <h1>Facturación</h1>
      <Aviso aviso={aviso} />

      <form className="formulario-paciente" onSubmit={guardar} noValidate>
        <section className="form-card">
          <h3>Datos de la factura</h3>
          <div className="formulario">
            <div className="campo campo-completo">
              <label htmlFor="f-paciente">Paciente</label>
              <select id="f-paciente" value={idPaciente} onChange={(e) => setIdPaciente(e.target.value)}>
                <option value="">Seleccionar paciente</option>
                {pacientes.datos.filter((p) => p.estado === "Activo").map((p) => (
                  <option key={p.idPaciente} value={p.idPaciente}>{p.nombres} {p.apellidos} — {p.numeroDocumento}</option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-numero">N.º de factura</label>
              <input id="f-numero" value={numero} readOnly />
            </div>
            <div className="campo">
              <label htmlFor="f-fecha">Fecha de emisión</label>
              <input id="f-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="f-metodo">Método de pago</label>
              <select id="f-metodo" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                <option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option><option>Nequi/Daviplata</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-estado">Estado de pago</label>
              <select id="f-estado" value={estadoPago} onChange={(e) => setEstadoPago(e.target.value)}>
                <option>Pendiente</option><option>Parcial</option><option>Pagada</option>
              </select>
            </div>
          </div>
        </section>

        <section className="form-card">
          <h3>Detalle</h3>
          <div className="tabla-scroll">
            <table className="tabla-datos detalle-factura">
              <thead>
                <tr><th>Tratamiento</th><th className="num">Cantidad</th><th className="num">Precio unitario</th><th className="num">Subtotal</th><th></th></tr>
              </thead>
              <tbody>
                {lineas.map((l, i) => (
                  <tr className="linea" key={i}>
                    <td>
                      <select value={l.idTratamiento} onChange={(e) => cambiarLinea(i, "idTratamiento", e.target.value)} aria-label="Tratamiento">
                        <option value="">Seleccionar tratamiento</option>
                        {tratamientos.datos.map((t) => <option key={t.idTratamiento} value={t.idTratamiento}>{t.nombre}</option>)}
                      </select>
                    </td>
                    <td className="num"><input type="number" min="1" value={l.cantidad} onChange={(e) => cambiarLinea(i, "cantidad", e.target.value)} aria-label="Cantidad" /></td>
                    <td className="num"><input type="number" value={precioDe(l.idTratamiento)} readOnly tabIndex={-1} aria-label="Precio unitario" /></td>
                    <td className="num subtotal-linea">{aPesos(precioDe(l.idTratamiento) * Number(l.cantidad || 0))}</td>
                    <td><button className="eliminar quitar-linea" type="button" onClick={() => quitarLinea(i)}>Quitar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn-secundario" type="button" onClick={() => setLineas([...lineas, lineaVacia])}>+ Agregar tratamiento</button>
          <dl className="resumen-factura">
            <div><dt>Subtotal</dt><dd>{aPesos(subtotal)}</dd></div>
            <div><dt><label htmlFor="descuento">Descuento</label></dt><dd><input id="descuento" type="number" min="0" value={descuento} onChange={(e) => setDescuento(e.target.value)} /></dd></div>
            <div className="total"><dt>Total</dt><dd>{aPesos(total)}</dd></div>
          </dl>
        </section>

        <div className="botones-formulario">
          <button className="guardar" type="submit">Guardar factura</button>
          <button className="nuevo" type="button" onClick={limpiar}>Nueva</button>
        </div>
      </form>

      {detalle && (
        <section className="table-card">
          <h3>Detalle de {detalle.factura.numeroFactura}
            {" "}<button className="nuevo" type="button" onClick={() => setDetalle(null)}>Cerrar</button></h3>
          <table className="tabla-datos">
            <thead><tr><th>Descripción</th><th className="num">Cant.</th><th className="num">Unitario</th><th className="num">Subtotal</th></tr></thead>
            <tbody>
              {detalle.lineas.map((d) => (
                <tr key={d.idDetalle}><td>{d.descripcion}</td><td className="num">{d.cantidad}</td><td className="num">{aPesos(d.precioUnitario)}</td><td className="num">{aPesos(d.subtotal)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="table-card">
        <h3>Facturas emitidas</h3>
        <div className="tabla-scroll">
          <table className="tabla-datos">
            <thead><tr><th>N.º</th><th>Fecha</th><th>Paciente</th><th>Método</th><th className="num">Total</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              {ordenadas.map((f) => (
                <tr key={f.idFactura}>
                  <td>{f.numeroFactura}</td>
                  <td>{fechaCorta(f.fechaEmision)}</td>
                  <td>{f.paciente.nombres} {f.paciente.apellidos}</td>
                  <td>{metodoDe(f.idFactura)}</td>
                  <td className="num">{aPesos(f.total)}</td>
                  <td><Badge texto={f.estadoPago} /></td>
                  <td className="acciones-tabla">
                    <button className="editar" type="button" onClick={() => ver(f)}>Ver</button>
                    {f.estadoPago !== "Anulada" && <button className="eliminar" type="button" onClick={() => anular(f)}>Anular</button>}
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

export default Facturacion;
