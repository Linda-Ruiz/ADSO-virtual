import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";

// Menú lateral: cada enlace es una ruta de React Router (NavLink pone la clase "active" solo)
const modulos = [
  { ruta: "/", icono: "📊", texto: "Dashboard" },
  { ruta: "/pacientes", icono: "👥", texto: "Pacientes" },
  { ruta: "/citas", icono: "📅", texto: "Citas" },
  { ruta: "/tratamientos", icono: "✨", texto: "Tratamientos" },
  { ruta: "/facturacion", icono: "🧾", texto: "Facturación" },
  { ruta: "/reportes", icono: "📈", texto: "Reportes" },
  { ruta: "/configuracion", icono: "⚙️", texto: "Configuración" },
];

// Layout = plantilla común de todas las pantallas. <Outlet /> es donde se dibuja la página hija.
function Layout() {
  const navegar = useNavigate();
  const usuario = sessionStorage.getItem("usuario");

  // Sin sesión se vuelve al inicio de sesión (igual que iniciarSesion() del script.js original)
  if (!usuario) return <Navigate to="/login" replace />;

  const nombre = sessionStorage.getItem("nombre") || usuario;
  const rol = sessionStorage.getItem("rol") || "Administrador";
  const iniciales = nombre.split(/[\s@]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

  const cerrarSesion = (e) => {
    e.preventDefault();
    sessionStorage.clear();
    navegar("/login");
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">BellaSoft <span className="dot"></span></div>
        <nav className="nav">
          {modulos.map((m) => (
            <NavLink key={m.ruta} to={m.ruta} end={m.ruta === "/"}>
              <span className="icon">{m.icono}</span> {m.texto}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="user-info">
            <div>Usuario: {rol}</div>
            <div>Bienvenido nuevamente, {nombre}.</div>
          </div>
          <div className="right">
            <div className="notifications">🔔 Notificaciones</div>
            <div className="avatar">{iniciales}</div>
            <a className="cerrar-sesion" href="/login" onClick={cerrarSesion}>Cerrar sesión</a>
          </div>
        </header>

        <Outlet />

        <footer className="pie">
          <p>BellaSoft · Sistema de gestión para clínica estética</p>
          <p>Aprendiz: Linda Camila Ruiz Ayala · Ficha: 3186695</p>
        </footer>
      </main>
    </div>
  );
}

export default Layout;
