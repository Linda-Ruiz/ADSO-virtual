# BellaSoft React

Migración completa del front HTML/CSS/JS de BellaSoft a **React + Vite**, conectado a la API REST (Spring Boot).
Se reutiliza tu `estilos.css` tal cual, así que las pantallas se ven igual que las originales.

## Cómo levantarlo
1. Importa `database/bellasoft.sql` en MySQL y levanta **bellasoft-api** en el puerto **8080**.
2. En esta carpeta:
   ```bash
   npm install      # solo la primera vez (o después de clonar)
   npm run dev      # http://localhost:5173
   ```
3. Si tu API está en otra dirección: copia `.env.example` a `.env` y cambia `VITE_API_URL`.
4. Producción: `npm run build` → carpeta `dist/` (el servidor debe redirigir todas las rutas a `index.html`).

Para entrar: cualquier correo válido + contraseña de 6 o más caracteres (ver nota de login abajo).

## Pantallas (todas con datos reales de la API)
| Ruta | Archivo | Qué hace |
|---|---|---|
| `/login` | `pages/Login.jsx` | Validaciones del formulario, guarda la sesión |
| `/` | `pages/Dashboard.jsx` | Totales, últimas y próximas citas, ingresos del mes |
| `/pacientes` | `pages/Pacientes.jsx` | CRUD de paciente + historia clínica, búsqueda, edad calculada |
| `/citas` | `pages/Citas.jsx` | Agendar/editar/cancelar, calendario del mes, filtro por estado |
| `/tratamientos` | `pages/Tratamientos.jsx` | CRUD, filtros por nombre y categoría, desactivar |
| `/facturacion` | `pages/Facturacion.jsx` | Factura con líneas, total, pagos, ver detalle, anular |
| `/reportes` | `pages/Reportes.jsx` | Indicadores por rango de fechas, barras, exportar CSV |
| `/configuracion` | `pages/Configuracion.jsx` | Usuarios, roles y matriz de permisos |

## Dónde está cada tema de la clase
| Tema | Dónde verlo |
|---|---|
| Entrada que solo renderiza `<App />` | `src/main.jsx` |
| Componentes funcionales, mayúscula inicial, `className`, etiquetas semánticas | todos los de `components/` y `pages/` |
| Props y desestructuración | `Badge`, `StatCard`, `Aviso`, `Campo` (en Pacientes) |
| `map` + `key` | tablas y `<select>` de todas las pantallas |
| Operador ternario y `&&` | `Aviso`, `Login`, `Configuracion` (permisos) |
| `useState` (arreglos con spread, objetos, booleanos) | `Facturacion` (líneas), `Configuracion` (permisos con `Set`) |
| `useEffect` | `hooks/useDatos.js`, `Login`, `Reportes`, `Configuracion` |
| Eventos `onChange`, `onClick`, `onSubmit` + `preventDefault` | formularios de todas las pantallas |
| Retornos tempranos (cargando / error) | `components/Estado.jsx` |
| `reduce`, `toLocaleString` | `Facturacion`, `api.js` (`aPesos`) |
| Rutas (React Router) | `App.jsx`, `components/Layout.jsx` |
| Consumo de la API con `fetch` | `api.js` |

## Notas importantes
- **InicioSesion:** la API aún no tiene endpoint de autenticación (JWT quedó pendiente), por eso el login solo valida el formato,
  busca al usuario por correo para mostrar su nombre/rol y bloquea si está inactivo. **No verifica la contraseña.**
  Cuando agregues `/api/auth/login`, solo hay que cambiar la función `enviar` de `Inicio-sesion.jsx`.
- **Puerto:** el `api.js` del proyecto HTML original apuntaba al **8081**; la API está en el **8080**. Aquí ya está corregido.
- Las reglas de negocio (cruce de horarios, documento único, saldo de pagos…) las valida la API; el front muestra su mensaje de error.
