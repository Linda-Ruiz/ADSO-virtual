import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import InicioSesion from "./pages/Inicio-sesion.jsx";
import Dashboard from "./pages/Dashboard";
import Pacientes from "./pages/Pacientes";
import Citas from "./pages/Citas";
import Tratamientos from "./pages/Tratamientos";
import Facturacion from "./pages/Facturacion";
import Reportes from "./pages/Reportes";
import Configuracion from "./pages/Configuracion";

// App define las rutas: cada URL dibuja una pantalla dentro del Layout
function App() {
  return (
    <Routes>
      <Route path="/login" element={<InicioSesion />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="pacientes" element={<Pacientes />} />
        <Route path="citas" element={<Citas />} />
        <Route path="tratamientos" element={<Tratamientos />} />
        <Route path="facturacion" element={<Facturacion />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="configuracion" element={<Configuracion />} />
      </Route>
    </Routes>
  );
}

export default App;
