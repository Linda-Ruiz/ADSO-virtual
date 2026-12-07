import { useState } from "react";
import { api, fechaCorta } from "../api";
import useDatos from "../hooks/useDatos";
import Aviso from "../components/Aviso";
import Badge from "../components/Badge";
import Estado from "../components/Estado";

// Un solo estado con paciente + historia clínica (el formulario original tenía las 3 secciones juntas)
const vacio = {
  nombres: "", apellidos: "", tipoDocumento: "", numeroDocumento: "", fechaNacimiento: "", sexo: "",
  estado: "Activo", telefono: "", email: "", direccion: "", ciudad: "",
  contactoEmergenciaNombre: "", contactoEmergenciaTelefono: "", observaciones: "", aceptaTratamientoDatos: false,
  alergias: "", enfermedadesPrevias: "", medicamentosActuales: "", cirugiasPrevias: "", tipoPiel: "", embarazoLactancia: false,
};

// Edad calculada desde la fecha de nacimiento (igual que la API)
const calcularEdad = (iso) => {
  if (!iso) return "";
  const nac = new Date(iso), hoy = new Date();
  let edad = hoy.getFullYear() - nac.getFullYear();
  if (hoy < new Date(hoy.getFullYear(), nac.getMonth(), nac.getDate())) edad--;
  return edad >= 0 ? edad : "";
};

// Componente reutilizable para un campo del formulario (props: etiqueta, nombre, form, onChange, ...resto)
function Campo({ etiqueta, name, form, onChange, tipo = "text", completo = false, ...resto }) {
  return (
    <div className={"campo" + (completo ? " campo-completo" : "")}>
      <label htmlFor={"p-" + name}>{etiqueta}</label>
      {tipo === "textarea"
        ? <textarea id={"p-" + name} name={name} rows="3" value={form[name]} onChange={onChange} />
        : <input id={"p-" + name} name={name} type={tipo} value={form[name]} onChange={onChange} {...resto} />}
    </div>
  );
}

function Pacientes() {
  const pac = useDatos("/pacientes");
  const [form, setForm] = useState(vacio);
  const [editandoId, setEditandoId] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [busqueda, setBusqueda] = useState("");

  if (pac.cargando || pac.error) return <div className="content"><Estado cargando={pac.cargando} error={pac.error} /></div>;

  const cambiar = (e) => {
    const { name, type, checked, value } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const validar = () => {
    if (!form.nombres.trim() || !form.apellidos.trim()) return "Nombres y apellidos son obligatorios.";
    if (!form.tipoDocumento) return "Selecciona el tipo de documento.";
    if (!form.numeroDocumento.trim()) return "El número de documento es obligatorio.";
    if (!form.fechaNacimiento) return "La fecha de nacimiento es obligatoria.";
    if (new Date(form.fechaNacimiento) >= new Date()) return "La fecha de nacimiento debe ser anterior a hoy.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return "El correo no es válido.";
    return "";
  };

  const nuevo = () => { setForm(vacio); setEditandoId(null); setAviso(null); };

  const guardar = async (e) => {
    e.preventDefault();
    const problema = validar();
    if (problema) return setAviso({ tipo: "error", texto: problema });

    // Separamos los campos de la historia clínica del resto (desestructuración con "resto")
    const { alergias, enfermedadesPrevias, medicamentosActuales, cirugiasPrevias, tipoPiel, embarazoLactancia, ...datosPaciente } = form;
    // La API no acepta cadenas vacías en sexo (valida con patrón): se envía null
    const cuerpo = { ...datosPaciente, sexo: form.sexo || null, email: form.email || null };

    try {
      const paciente = editandoId
        ? await api("/pacientes/" + editandoId, { method: "PUT", body: cuerpo })
        : await api("/pacientes", { method: "POST", body: cuerpo });

      // Historia clínica: se crea o se actualiza según exista
      const historia = { paciente: { idPaciente: paciente.idPaciente }, alergias, enfermedadesPrevias, medicamentosActuales, cirugiasPrevias, tipoPiel, embarazoLactancia };
      const existente = editandoId ? await api("/historias-clinicas/paciente/" + paciente.idPaciente).catch(() => null) : null;
      if (existente) await api("/historias-clinicas/" + existente.idHistoria, { method: "PUT", body: historia });
      else await api("/historias-clinicas", { method: "POST", body: historia });

      setAviso({ tipo: "exito", texto: editandoId ? "Paciente actualizado." : "Paciente guardado." });
      setForm(vacio); setEditandoId(null);
      pac.recargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: err.message });
    }
  };

  const editar = async (p) => {
    const historia = await api("/historias-clinicas/paciente/" + p.idPaciente).catch(() => null);
    setEditandoId(p.idPaciente);
    // Rellenamos con "" los valores null para que los inputs sigan siendo controlados
    setForm({
      ...vacio,
      ...Object.fromEntries(Object.entries(p).filter(([k, v]) => k in vacio && v !== null)),
      ...(historia ? Object.fromEntries(Object.entries(historia).filter(([k, v]) => k in vacio && v !== null)) : {}),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminar = async (p) => {
    if (!window.confirm("¿Eliminar a " + p.nombres + " " + p.apellidos + "?")) return;
    try {
      await api("/pacientes/" + p.idPaciente, { method: "DELETE" });
      setAviso({ tipo: "exito", texto: "Paciente eliminado." });
      pac.recargar();
    } catch (err) {
      // 409: tiene citas o facturas asociadas. Se ofrece la alternativa de desactivar.
      setAviso({ tipo: "error", texto: err.message + " Puedes cambiar su estado a Inactivo desde Editar." });
    }
  };

  const q = busqueda.toLowerCase();
  const visibles = pac.datos.filter((p) =>
    (p.nombres + " " + p.apellidos).toLowerCase().includes(q) || p.numeroDocumento.includes(q));

  const props = { form, onChange: cambiar };

  return (
    <div className="content">
      <div className="breadcrumb">Inicio &gt; Gestión de Pacientes</div>
      <h1>Gestión de Pacientes</h1>
      <Aviso aviso={aviso} />

      <section className="busqueda">
        <input type="text" placeholder="Buscar por nombre o documento" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <button type="button" onClick={() => setBusqueda("")}>Limpiar</button>
      </section>

      <form className="formulario-paciente" onSubmit={guardar} noValidate>
        <section className="form-card">
          <h3>{editandoId ? "Editando paciente #" + editandoId : "Información del paciente"}</h3>
          <div className="formulario">
            <Campo etiqueta="Nombres" name="nombres" maxLength={100} {...props} />
            <Campo etiqueta="Apellidos" name="apellidos" maxLength={100} {...props} />
            <div className="campo">
              <label htmlFor="p-tipoDocumento">Tipo de documento</label>
              <select id="p-tipoDocumento" name="tipoDocumento" value={form.tipoDocumento} onChange={cambiar}>
                <option value="">Seleccionar tipo</option>
                <option value="CC">CC - Cédula de ciudadanía</option>
                <option value="TI">TI - Tarjeta de identidad</option>
                <option value="CE">CE - Cédula de extranjería</option>
                <option value="PA">PA - Pasaporte</option>
                <option value="RC">RC - Registro civil</option>
              </select>
            </div>
            <Campo etiqueta="Número de documento" name="numeroDocumento" maxLength={20} {...props} />
            <Campo etiqueta="Fecha de nacimiento" name="fechaNacimiento" tipo="date" {...props} />
            <div className="campo">
              <label htmlFor="p-edad">Edad</label>
              <input id="p-edad" type="number" readOnly value={calcularEdad(form.fechaNacimiento)} />
            </div>
            <div className="campo">
              <label htmlFor="p-sexo">Sexo</label>
              <select id="p-sexo" name="sexo" value={form.sexo} onChange={cambiar}>
                <option value="">Seleccionar</option>
                <option>Femenino</option><option>Masculino</option><option>Otro</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="p-estado">Estado</label>
              <select id="p-estado" name="estado" value={form.estado} onChange={cambiar}>
                <option>Activo</option><option>Inactivo</option>
              </select>
            </div>
          </div>
        </section>

        <section className="form-card">
          <h3>Contacto</h3>
          <div className="formulario">
            <Campo etiqueta="Teléfono" name="telefono" tipo="tel" maxLength={20} {...props} />
            <Campo etiqueta="Correo electrónico" name="email" tipo="email" maxLength={120} {...props} />
            <Campo etiqueta="Dirección" name="direccion" maxLength={150} {...props} />
            <Campo etiqueta="Ciudad" name="ciudad" maxLength={80} {...props} />
            <Campo etiqueta="Contacto de emergencia (nombre)" name="contactoEmergenciaNombre" maxLength={100} {...props} />
            <Campo etiqueta="Contacto de emergencia (teléfono)" name="contactoEmergenciaTelefono" tipo="tel" maxLength={20} {...props} />
            <Campo etiqueta="Observaciones" name="observaciones" tipo="textarea" completo {...props} />
            <div className="campo campo-check campo-completo">
              <label htmlFor="p-acepta"><input id="p-acepta" name="aceptaTratamientoDatos" type="checkbox" checked={form.aceptaTratamientoDatos} onChange={cambiar} /> El paciente acepta el tratamiento de sus datos personales</label>
            </div>
          </div>
        </section>

        <section className="form-card">
          <h3>Historia clínica</h3>
          <div className="formulario">
            <Campo etiqueta="Alergias" name="alergias" tipo="textarea" {...props} />
            <Campo etiqueta="Enfermedades previas" name="enfermedadesPrevias" tipo="textarea" {...props} />
            <Campo etiqueta="Medicamentos actuales" name="medicamentosActuales" tipo="textarea" {...props} />
            <Campo etiqueta="Cirugías previas" name="cirugiasPrevias" tipo="textarea" {...props} />
            <Campo etiqueta="Tipo de piel" name="tipoPiel" maxLength={50} {...props} />
            <div className="campo campo-check">
              <label htmlFor="p-embarazo"><input id="p-embarazo" name="embarazoLactancia" type="checkbox" checked={form.embarazoLactancia} onChange={cambiar} /> Embarazo o lactancia</label>
            </div>
          </div>
        </section>

        <div className="botones-formulario">
          <button className="guardar" type="submit">{editandoId ? "Actualizar" : "Guardar"}</button>
          <button className="nuevo" type="button" onClick={nuevo}>Nuevo</button>
        </div>
      </form>

      <section className="table-card">
        <h3>Pacientes Registrados <small>({visibles.length})</small></h3>
        <table className="tabla-pacientes">
          <thead>
            <tr><th>Paciente</th><th>Documento</th><th>Teléfono</th><th>Correo</th><th>Fecha Registro</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {visibles.map((p) => (
              <tr key={p.idPaciente}>
                <td>{p.nombres} {p.apellidos}</td>
                <td>{p.tipoDocumento} {p.numeroDocumento}</td>
                <td>{p.telefono}</td>
                <td>{p.email}</td>
                <td>{fechaCorta(p.fechaRegistro)}</td>
                <td><Badge texto={p.estado} /></td>
                <td className="acciones-tabla">
                  <button className="editar" type="button" onClick={() => editar(p)}>Editar</button>
                  <button className="eliminar" type="button" onClick={() => eliminar(p)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default Pacientes;
