import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function InicioSesion() {
  const navegar = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [campoMalo, setCampoMalo] = useState(""); // "email" | "password" | ""

  // El CSS del login usa una clase en el <body>; la ponemos al entrar y la quitamos al salir
  useEffect(() => {
    document.body.classList.add("pagina-login");
    return () => document.body.classList.remove("pagina-login");
  }, []);

  const falla = (texto, campo) => { setError(texto); setCampoMalo(campo); };

  const enviar = async (e) => {
    e.preventDefault(); // evita recargar la página (SPA)
    setError(""); setCampoMalo("");
    const correo = email.trim();

    if (correo === "") return falla("Escribe tu correo electrónico.", "email");
    if (!regexEmail.test(correo)) return falla("El correo no tiene un formato válido.", "email");
    if (password === "") return falla("Escribe tu contraseña.", "password");
    if (password.length < 6) return falla("La contraseña debe tener al menos 6 caracteres.", "password");

    // La API todavía no tiene endpoint de login (JWT queda pendiente). Por ahora se busca
    // al usuario por correo para mostrar su nombre y rol; si la API está apagada se entra igual.
    sessionStorage.setItem("usuario", correo);
    try {
      const usuarios = await api("/usuarios");
      const u = usuarios.find((x) => x.email.toLowerCase() === correo.toLowerCase());
      if (u && !u.activo) { sessionStorage.clear(); return falla("Este usuario está inactivo.", "email"); }
      if (u) {
        sessionStorage.setItem("nombre", u.nombres + " " + u.apellidos);
        sessionStorage.setItem("rol", u.rol?.nombre || "");
      }
    } catch { /* API apagada: se continúa sin datos del usuario */ }
    navegar("/");
  };

  return (
    <main className="login">
      <aside className="login-marca">
        <div className="logo">BellaSoft <span className="dot"></span></div>
        <p>Agenda, pacientes y facturación de tu clínica en un solo lugar.</p>
      </aside>

      <section className="login-form">
        <h1>Iniciar sesión</h1>
        <p className="login-ayuda">Ingresa con tu correo y contraseña.</p>

        <form onSubmit={enviar} noValidate>
          {/* Renderizado condicional con && */}
          {error && <div className="login-error" role="alert">{error}</div>}

          <div className="campo">
            <label htmlFor="login-email">Correo electrónico</label>
            <input id="login-email" type="email" maxLength={120} autoComplete="username"
              className={campoMalo === "email" ? "invalido" : ""}
              value={email} onChange={(e) => { setEmail(e.target.value); setError(""); setCampoMalo(""); }} />
          </div>

          <div className="campo">
            <label htmlFor="login-password">Contraseña</label>
            <input id="login-password" type="password" autoComplete="current-password"
              className={campoMalo === "password" ? "invalido" : ""}
              value={password} onChange={(e) => { setPassword(e.target.value); setError(""); setCampoMalo(""); }} />
          </div>

          <button className="btn-primary login-boton" type="submit">Iniciar sesión</button>
        </form>
      </section>
    </main>
  );
}

export default InicioSesion;
