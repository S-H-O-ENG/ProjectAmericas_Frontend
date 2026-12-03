import logo from '../assets/ProjectAmericasLogo.jpeg';
import { NavLink, useNavigate } from 'react-router-dom';
import { CerrarSesion } from '../utils/CerrarSesion.js';

function NavbarInventario() {
  const navigate = useNavigate();

  function logout() {
    CerrarSesion();
    navigate('/', { replace: true });
  }

  return (
    <aside className="sidebar" id="sidebarMenu">
      <div className="sidebar-logo">
        <img src={logo} alt="Logo Taller De Betancourt" />
        <h2>Project Americas</h2>
        <p>Gestión De Inventarios</p>
      </div>

      <nav className="sidebar-menu">
        <NavLink
          className={({ isActive }) =>
            `nav-link btn text-start text-white w-100 ${isActive ? 'active' : ''}`
          }
          to="/Inventario"
        >
          Inventario
        </NavLink>

        <NavLink
          className={({ isActive }) =>
            `nav-link btn text-start text-white w-100 ${isActive ? 'active' : ''}`
          }
          to="/Movimientos_Inventario"
        >
          Movimientos
        </NavLink>

        <button
          type="button"
          className="btn btn-login-nav w-100"
          onClick={logout}
        >
          <i className="fa-solid fa-right-from-bracket"></i> Salir
        </button>
      </nav>
    </aside>
  );
}

export default NavbarInventario;