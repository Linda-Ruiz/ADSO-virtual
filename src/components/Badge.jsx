// Props: "texto". Elige la clase según el valor (operador ternario / objeto de mapeo)
const clases = {
  Activo: "badge-activo", Pagada: "badge-activo",
  Inactivo: "badge-inactivo", Anulada: "badge-inactivo",
  Pendiente: "badge-pendiente", Parcial: "badge-pendiente",
};
function Badge({ texto }) {
  return <span className={"badge " + (clases[texto] || "")}>{texto}</span>;
}
export default Badge;
