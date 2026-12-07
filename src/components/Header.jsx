// Componente SIN props: barra superior. Nombre en mayúscula, usa etiquetas semánticas.
function Header() {
  return (
    <header className="header">
      <a className="logo" href="#">
        BellaSoft <span className="dot"></span>
      </a>
      <nav className="menu">
        <a href="#catalogo">Catálogo</a>
        <a href="#carrito">Mi selección</a>
      </nav>
    </header>
  );
}

export default Header;
