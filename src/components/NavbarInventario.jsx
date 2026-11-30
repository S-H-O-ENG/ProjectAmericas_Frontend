
import logo from '../assets/ProjectAmericasLogo.jpeg';
import { NavLink, useNavigate } from 'react-router-dom';
import { CerrarSesion } from '../utils/CerrarSesion.js';
import '../App.jsx'


function NavbarInventario() {
  const navigate = useNavigate();
  function logout() {
    CerrarSesion();
    navigate('/', { replace: true });
  }


  return (
    <aside className="sidebar offcanvas offcanvas-start show" tabIndex="-1" id="sidebarMenu">
      <div className="sidebar-logo">
        <img src={logo} alt="Logo Taller De Betancourt" />
        <h2>Project Americas</h2>
        <p>Gestión De Inventarios</p>
      </div>

      <nav className="sidebar-menu">
        <button  className='btn text-start text-white w-100'>
          <li className="nav-item">
            <NavLink className="nav-link" to="/Inventario">Inventario</NavLink>
          </li>
        </button>

        <button className='btn text-start text-white w-100'>
          <li className="nav-item">
            <NavLink className="nav-link" to="/Movimientos_Inventario">Movimientos</NavLink>
          </li>
        </button>

        <button
          type="button"
          className="btn btn-login-nav"
          onClick={logout}
        >
          <i className="fa-solid fa-right-from-bracket"></i> Salir
        </button>
      </nav>
    </aside >
  );
}
export default NavbarInventario;