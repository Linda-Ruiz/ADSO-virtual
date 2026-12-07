// Mensaje de éxito o error. Si no hay texto no dibuja nada (retorno temprano).
function Aviso({ aviso }) {
  if (!aviso?.texto) return null;
  return <div className={"aviso aviso-" + aviso.tipo} role="status">{aviso.texto}</div>;
}
export default Aviso;
