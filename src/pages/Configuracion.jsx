import { useEffect, useState } from "react";
import { api, fechaCorta } from "../api";
import useDatos from "../hooks/useDatos";
import Aviso from "../components/Aviso";
import Badge from "../components/Badge";
import Estado from "../components/Estado";

const usuarioVacio = { nombres: "", apellidos: "", email: "", telefono: "", idRol: "", password: "", activo: true };
const rolVacio = { nombre: "", descripcion: "" };
// Módulos de la matriz y qué acciones existen en la BD (las demás se muestran con —)
const MODULOS = [
  ["pacientes", "Pacientes"], ["citas", "Citas"], ["tratamientos", "Tratamientos"],
  ["facturacion", "Facturación"], ["reportes", "Reportes"], ["configuracion", "Configuración"],
];
const ACCIONES = ["ver", "crear", "editar", "eliminar"];

function Configuracion() {
  const usuarios = useDatos("/usuarios");
  const roles = useDatos("/roles");
  const permisos = useDatos("/permisos");

  const [uForm, setUForm] = useState(usuarioVacio);
  const [uId, setUId] = useState(null);
  const [rForm, setRForm] = useState(rolVacio);
  const [rId, setRId] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [rolPermisos, setRolPermisos] = useState("");        // rol elegido en la matriz
  const [marcados, setMarcados] = useState(new Set());       // ids de permisos marcados

  // Cuando cambia el rol elegido o se recargan los roles, se cargan sus permisos en la matriz
  useEffect(() => {
    const rol = roles.datos.find((r) => String(r.idRol) === String(rolPermisos));
    setMarcados(new Set(rol ? rol.permisos.map((p) => p.idPermiso) : []));
  }, [rolPermisos, roles.datos]);

  const pendiente = [usuarios, roles, permisos].find((x) => x.cargando || x.error);
  if (pendiente) return <div className="content"><Estado cargando={pendiente.cargando} error={pendiente.error} /></div>;

  const ok = (texto) => setAviso({ tipo: "exito", texto });
  const fallo = (e) => setAviso({ tipo: "error", texto: e.message });

  // ---------- Usuarios ----------
  const cambiarU = (e) => {
    const { name, type, checked, value } = e.target;
    setUForm({ ...uForm, [name]: type === "checkbox" ? checked : value });
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    if (!uForm.nombres.trim() || !uForm.apellidos.trim()) return setAviso({ tipo: "error", texto: "Nombres y apellidos son obligatorios." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(uForm.email)) return setAviso({ tipo: "error", texto: "El correo no es válido." });
    if (!uForm.idRol) return setAviso({ tipo: "error", texto: "Selecciona un rol." });
    if (!uId && uForm.password.length < 8) return setAviso({ tipo: "error", texto: "La contraseña debe tener mínimo 8 caracteres." });

    const cuerpo = {
      nombres: uForm.nombres.trim(), apellidos: uForm.apellidos.trim(), email: uForm.email.trim(),
      telefono: uForm.telefono, activo: uForm.activo, rol: { idRol: Number(uForm.idRol) },
      ...(uForm.password ? { password: uForm.password } : {}), // en edición, vacío = no cambiar la clave
    };
    try {
      if (uId) await api("/usuarios/" + uId, { method: "PUT", body: cuerpo });
      else await api("/usuarios", { method: "POST", body: cuerpo });
      ok(uId ? "Usuario actualizado." : "Usuario guardado.");
      setUForm(usuarioVacio); setUId(null); usuarios.recargar();
    } catch (err) { fallo(err); }
  };

  const editarUsuario = (u) => {
    setUId(u.idUsuario);
    setUForm({ nombres: u.nombres, apellidos: u.apellidos, email: u.email, telefono: u.telefono || "", idRol: u.rol.idRol, password: "", activo: u.activo });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const desactivarUsuario = async (u) => {
    try { await api("/usuarios/" + u.idUsuario + "/desactivar", { method: "PATCH" }); ok("Usuario desactivado."); usuarios.recargar(); }
    catch (err) { fallo(err); }
  };

  // ---------- Roles ----------
  const guardarRol = async (e) => {
    e.preventDefault();
    if (!rForm.nombre.trim()) return setAviso({ tipo: "error", texto: "El nombre del rol es obligatorio." });
    try {
      // Al editar se conservan los permisos que ya tenía (PUT reemplaza todo el registro)
      const actual = rId ? roles.datos.find((r) => r.idRol === rId) : null;
      const cuerpo = { ...rForm, permisos: actual ? actual.permisos.map((p) => ({ idPermiso: p.idPermiso })) : [] };
      if (rId) await api("/roles/" + rId, { method: "PUT", body: cuerpo });
      else await api("/roles", { method: "POST", body: cuerpo });
      ok(rId ? "Rol actualizado." : "Rol guardado.");
      setRForm(rolVacio); setRId(null); roles.recargar();
    } catch (err) { fallo(err); }
  };

  const eliminarRol = async (r) => {
    if (!window.confirm("¿Eliminar el rol " + r.nombre + "?")) return;
    try { await api("/roles/" + r.idRol, { method: "DELETE" }); ok("Rol eliminado."); roles.recargar(); }
    catch (err) { fallo(err); }
  };

  // ---------- Permisos ----------
  const permisoDe = (modulo, accion) => permisos.datos.find((p) => p.modulo === modulo && p.accion === accion);

  const alternar = (idPermiso) => {
    const copia = new Set(marcados);               // Set nuevo: no se muta el estado
    copia.has(idPermiso) ? copia.delete(idPermiso) : copia.add(idPermiso);
    setMarcados(copia);
  };

  const guardarPermisos = async (e) => {
    e.preventDefault();
    const rol = roles.datos.find((r) => String(r.idRol) === String(rolPermisos));
    if (!rol) return setAviso({ tipo: "error", texto: "Selecciona un rol." });
    try {
      await api("/roles/" + rol.idRol, {
        method: "PUT",
        body: { nombre: rol.nombre, descripcion: rol.descripcion, permisos: [...marcados].map((idPermiso) => ({ idPermiso })) },
      });
      ok("Permisos de " + rol.nombre + " guardados.");
      roles.recargar();
    } catch (err) { fallo(err); }
  };

  return (
    <div className="content">
      <p className="breadcrumb">Inicio &gt; Configuración</p>
      <h1>Configuración</h1>
      <Aviso aviso={aviso} />

      {/* ===== Usuarios ===== */}
      <form className="formulario-paciente" onSubmit={guardarUsuario} noValidate>
        <section className="form-card">
          <h3>{uId ? "Editando usuario #" + uId : "Datos del usuario"}</h3>
          <div className="formulario">
            <div className="campo"><label htmlFor="u-nombres">Nombres</label><input id="u-nombres" name="nombres" maxLength={100} value={uForm.nombres} onChange={cambiarU} /></div>
            <div className="campo"><label htmlFor="u-apellidos">Apellidos</label><input id="u-apellidos" name="apellidos" maxLength={100} value={uForm.apellidos} onChange={cambiarU} /></div>
            <div className="campo"><label htmlFor="u-email">Correo electrónico</label><input id="u-email" name="email" type="email" autoComplete="off" value={uForm.email} onChange={cambiarU} /></div>
            <div className="campo"><label htmlFor="u-telefono">Teléfono</label><input id="u-telefono" name="telefono" type="tel" value={uForm.telefono} onChange={cambiarU} /></div>
            <div className="campo">
              <label htmlFor="u-rol">Rol</label>
              <select id="u-rol" name="idRol" value={uForm.idRol} onChange={cambiarU}>
                <option value="">Seleccionar rol</option>
                {roles.datos.map((r) => <option key={r.idRol} value={r.idRol}>{r.nombre}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="u-password">Contraseña</label>
              <input id="u-password" name="password" type="password" autoComplete="new-password" placeholder={uId ? "Vacío = no cambiar" : "Mínimo 8 caracteres"} value={uForm.password} onChange={cambiarU} />
            </div>
            <div className="campo campo-completo campo-check">
              <label htmlFor="u-activo"><input id="u-activo" name="activo" type="checkbox" checked={uForm.activo} onChange={cambiarU} /> Usuario activo (puede iniciar sesión)</label>
            </div>
          </div>
        </section>
        <div className="botones-formulario">
          <button className="guardar" type="submit">{uId ? "Actualizar" : "Guardar"}</button>
          <button className="nuevo" type="button" onClick={() => { setUForm(usuarioVacio); setUId(null); }}>Nuevo</button>
        </div>
      </form>

      <section className="table-card">
        <h3>Usuarios del sistema</h3>
        <div className="tabla-scroll">
          <table className="tabla-datos">
            <thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              {usuarios.datos.map((u) => (
                <tr key={u.idUsuario}>
                  <td>{u.nombres} {u.apellidos}</td><td>{u.email}</td><td>{u.rol?.nombre}</td>
                  <td>{fechaCorta(u.ultimoAcceso)}</td>
                  <td><Badge texto={u.activo ? "Activo" : "Inactivo"} /></td>
                  <td className="acciones-tabla">
                    <button className="editar" type="button" onClick={() => editarUsuario(u)}>Editar</button>
                    {u.activo && <button className="eliminar" type="button" onClick={() => desactivarUsuario(u)}>Desactivar</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ===== Roles ===== */}
      <form className="formulario-paciente" onSubmit={guardarRol} noValidate>
        <section className="form-card">
          <h3>{rId ? "Editando rol #" + rId : "Roles"}</h3>
          <div className="formulario">
            <div className="campo"><label htmlFor="rol-nombre">Nombre del rol</label><input id="rol-nombre" maxLength={50} value={rForm.nombre} onChange={(e) => setRForm({ ...rForm, nombre: e.target.value })} /></div>
            <div className="campo"><label htmlFor="rol-descripcion">Descripción</label><input id="rol-descripcion" maxLength={200} value={rForm.descripcion} onChange={(e) => setRForm({ ...rForm, descripcion: e.target.value })} /></div>
          </div>
        </section>
        <div className="botones-formulario">
          <button className="guardar" type="submit">{rId ? "Actualizar rol" : "Guardar rol"}</button>
          <button className="nuevo" type="button" onClick={() => { setRForm(rolVacio); setRId(null); }}>Nuevo</button>
        </div>
      </form>

      <section className="table-card">
        <div className="tabla-scroll">
          <table className="tabla-datos">
            <thead><tr><th>Rol</th><th>Descripción</th><th className="num">Usuarios</th><th>Acciones</th></tr></thead>
            <tbody>
              {roles.datos.map((r) => (
                <tr key={r.idRol}>
                  <td>{r.nombre}</td><td>{r.descripcion}</td>
                  <td className="num">{usuarios.datos.filter((u) => u.rol?.idRol === r.idRol).length}</td>
                  <td className="acciones-tabla">
                    <button className="editar" type="button" onClick={() => { setRId(r.idRol); setRForm({ nombre: r.nombre, descripcion: r.descripcion || "" }); }}>Editar</button>
                    <button className="eliminar" type="button" onClick={() => eliminarRol(r)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ===== Permisos por rol ===== */}
      <form className="formulario-paciente" onSubmit={guardarPermisos}>
        <section className="form-card">
          <h3>Permisos por rol</h3>
          <div className="campo rol-selector">
            <label htmlFor="permisos-rol">Rol</label>
            <select id="permisos-rol" value={rolPermisos} onChange={(e) => setRolPermisos(e.target.value)}>
              <option value="">Seleccionar rol</option>
              {roles.datos.map((r) => <option key={r.idRol} value={r.idRol}>{r.nombre}</option>)}
            </select>
          </div>
          <div className="tabla-scroll">
            <table className="tabla-datos matriz-permisos">
              <thead><tr><th>Módulo</th><th>Ver</th><th>Crear</th><th>Editar</th><th>Eliminar</th></tr></thead>
              <tbody>
                {MODULOS.map(([clave, nombre]) => (
                  <tr key={clave}>
                    <th scope="row">{nombre}</th>
                    {ACCIONES.map((accion) => {
                      const p = permisoDe(clave, accion);
                      // Si ese permiso no existe en la BD se dibuja "—"
                      return p
                        ? <td key={accion}><input type="checkbox" disabled={!rolPermisos} checked={marcados.has(p.idPermiso)} onChange={() => alternar(p.idPermiso)} aria-label={nombre + ": " + accion} /></td>
                        : <td key={accion} className="no-aplica" title="No existe este permiso en la BD">—</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="botones-formulario">
          <button className="guardar" type="submit">Guardar permisos</button>
        </div>
      </form>
    </div>
  );
}

export default Configuracion;
