// Tarjeta de resumen reutilizable: props emoji, etiqueta y valor
function StatCard({ emoji, etiqueta, valor }) {
  return (
    <div className="stat-card">
      <span className="emoji">{emoji}</span>
      <div>
        <div className="label">{etiqueta}</div>
        <div className="value">{valor}</div>
      </div>
    </div>
  );
}
export default StatCard;
