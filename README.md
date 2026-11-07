# BellaSoft · Sistema de gestión para clínica estética

Interfaz web (HTML + CSS + JavaScript) para gestionar pacientes, citas, tratamientos y facturación.

## Cómo ejecutarlo
Abrir `inicio-sesion.html` en el navegador (no requiere instalación). Cualquier correo válido y una
contraseña de 6+ caracteres permiten entrar, porque la verificación real se hará con la base de datos.

## Funcionalidades en JavaScript (`script.js`)
| Página | Qué hace |
|---|---|
| Inicio de sesión | Valida correo (no vacío, formato) y contraseña (mínimo 6 caracteres) y muestra el error |
| Facturación | Autocompleta el precio del tratamiento, calcula subtotal por línea, subtotal y total; agrega/quita líneas; el descuento nunca deja el total en negativo |
| Citas | Valida el formulario (horas, fecha no pasada), agenda, edita y cancela citas; filtra por estado; selecciona día en el calendario |
| Tratamientos | Filtra por nombre y categoría, activa/desactiva y valida el registro |
| Pacientes | Busca por nombre o documento, calcula la edad y valida el registro (documento único, correo, teléfono) |

Se usa `querySelector` / `querySelectorAll`, eventos `submit`, `click`, `input` y `change`, y
manipulación del DOM (`createElement`, `classList`, `textContent`).

## Convención de commits
`tipo(módulo): descripción corta en infinitivo` — tipos usados: `feat`, `fix`, `style`, `docs`, `refactor`.
