import { useState, useEffect } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { Modal } from 'bootstrap';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';

import PanelJefe from './pages/PanelJefe.jsx';
import Pedidos from './pages/Pedidos.jsx';
import Proveedores from './pages/Proveedores.jsx';
import GestionClientes from './pages/GestionClientes.jsx';
import Movimientos from './pages/Movimientos_Inventario.jsx';
import ProteccionPaginas from './components/RutasProtegidas.jsx';
import Inventario from './pages/inventario.jsx';
import Mecanico from './pages/Mecanico.jsx';

import logo from './assets/ProjectAmericasLogo.jpeg';
import supra from './assets/supra.png';
import './App.css';
import './css/token.css';

const LOGIN_URL = 'http://localhost:8080/api/auth/login';
const RECUPERAR_URL = 'http://localhost:8080/api/auth/recuperar'; // se usa una api para el funcionamiento del backend en java 

const RUTA_POR_ROL = {
  SUPER_ADMIN: '/Inicio',
  admin: '/Inicio',
  ADMINISTRATIVO: '/Inventario',
  AUXILIAR: '/GestionClientes',
  MECANICO: '/Mecanico',
};

function limpiarModalBootstrap() {
  document.body.classList.remove('modal-open');
  document.querySelectorAll('.modal-backdrop').forEach((el) => el.remove());
  document.body.style.overflow = 'unset';
  document.body.style.paddingRight = '';
}

function Landing() {
  const navigate = useNavigate();
  const [mensaje, setMensaje] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cedula, setCedula] = useState('');

  useEffect(() => {
    const spotlight = document.querySelector('.pa-grid-spotlight');
    if (!spotlight) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handleMouseMove = (e) => {
      spotlight.style.setProperty('--gx', `${e.clientX}px`);
      spotlight.style.setProperty('--gy', `${e.clientY}px`);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Cierra el modal de login y, cuando termina de cerrarse, abre el de recuperación
  function abrirModalRecuperacion(e) {
    e.preventDefault();

    const loginEl = document.getElementById('loginModal');
    const recEl = document.getElementById('RecuperalModal');
    if (!loginEl || !recEl) return;

    loginEl.addEventListener(
      'hidden.bs.modal',
      () => Modal.getOrCreateInstance(recEl).show(),
      { once: true }
    );

    Modal.getOrCreateInstance(loginEl).hide();
  }

  async function recuperarPassword(e) {
  e.preventDefault();
  if (!cedula.trim()) return;

  try {
    const { data } = await axios.post(RECUPERAR_URL, { cedula: Number(cedula) });

    const recEl = document.getElementById('RecuperalModal');
    if (recEl) Modal.getInstance(recEl)?.hide();
    limpiarModalBootstrap();
    setCedula('');

    await Swal.fire({
      icon: 'success',
      title: 'Contraseña restablecida',
      html: `Cuenta: <b>${data.correo}</b><br><br>
             Nueva contraseña:<br>
             <code style="font-size:1.4rem">${data.nuevaPassword}</code>`,
    });
  } catch (error) {
    const texto = error.response?.status === 404
      ? 'No existe un usuario con esa cédula.'
      : 'No se pudo procesar la solicitud.';
    Swal.fire('Error', texto, 'error');
    console.error(error);
  }
}
  async function login(e) {
    e.preventDefault();
    setMensaje('');

    if (!email || !password) {
      setMensaje('Correo y contraseña obligatorios');
      return;
    }

    try {
      const { data } = await axios.post(LOGIN_URL, { correo: email, password });

      const destino = RUTA_POR_ROL[data.role];
      if (!destino) {
        console.warn('Rol no reconocido:', data.role);
        setMensaje('Tu rol no tiene acceso configurado');
        return;
      }

      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('role', data.role);

      limpiarModalBootstrap();
      await Swal.fire(`¡Bienvenido/a ${data.nombre}!`);
      navigate(destino);
    } catch (error) {
      if (error.response?.status === 401) {
        setMensaje('Correo o contraseña incorrectos');
      } else {
        setMensaje('Error al conectar con el servidor');
      }
      console.error(error);
    }
  }

  return (
    <>
      <div className="pa-grid-spotlight" aria-hidden="true" />

      <header className="header-principal navbar navbar-expand-lg">
        <div className="container-fluid container-header">
          <div className="logo-marca-wrapper d-flex align-items-center">
            <img src={logo} alt="Logo Taller" className="logo-header me-2" />
            <h1 className="marca m-0">Project Americas</h1>
          </div>

          <button
            className="navbar-toggler custom-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
            aria-controls="navbarNav"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <nav className="collapse navbar-collapse navegar" id="navbarNav">
            <ul className="navbar-nav ms-auto align-items-center">
              <li className="nav-item">
                <a className="nav-link" href="#Nosotros">Sobre Nosotros</a>
              </li>
              <li className="nav-item">
                <a className="nav-link" href="#donde">Encuéntranos</a>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className="btn btn-login-nav"
                  data-bs-toggle="modal"
                  data-bs-target="#loginModal"
                >
                  Login
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      {/* Modal 1: Iniciar Sesión */}
      <div className="modal fade" id="loginModal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content modal-login">
            <div className="modal-header border-0">
              <h2 className="modal-title w-100 text-center">Iniciar Sesión</h2>
              <button
                type="button"
                className="btn-cerrar"
                data-bs-dismiss="modal"
                aria-label="Cerrar"
              >
                X
              </button>
            </div>
            <div className="modal-body">
              <form onSubmit={login}>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Correo Electrónico:</label>
                  <input
                    type="email"
                    className="form-control"
                    id="email"
                    placeholder="Ingresa tu correo"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="password" className="form-label">Contraseña:</label>
                  <input
                    type="password"
                    className="form-control"
                    id="password"
                    placeholder="Ingresa tu contraseña"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-login btn-ingresar w-100">
                  Ingresar
                </button>

                <div className="d-flex justify-content-between mt-3">
                  <a
                    href="#RecuperalModal"
                    className="link-login"
                    onClick={abrirModalRecuperacion}
                  >
                    ¿Olvidaste tu contraseña?
                  </a>
                </div>
              </form>
              {mensaje && <p className="text-danger text-center mt-2">{mensaje}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Modal 2: Recuperar contraseña (pide cédula) */}
      <div className="modal fade" id="RecuperalModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content modal-login">
            <div className="modal-header border-0">
              <h2 className="modal-title w-100 text-center">Recuperar Contraseña</h2>
              <button
                type="button"
                className="btn-cerrar"
                data-bs-dismiss="modal"
                aria-label="Cerrar"
              >
                X
              </button>
            </div>
            <div className="modal-body">
              <form onSubmit={recuperarPassword}>
                <div className="mb-4">
                  <label htmlFor="cedula" className="form-label">Cédula:</label>
                  <input
                    type="number"
                    className="form-control"
                    id="cedula"
                    placeholder="Ingresa tu cédula"
                    required
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-login btn-ingresar w-100">
                  Recuperar contraseña
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <section className="banner-taller text-center d-flex flex-column justify-content-center align-items-center">
        <img src={supra} alt="supra" className="carro-animado" />
        <h1>Potencia y Rendimiento</h1>
        <p>Tu vehículo en manos de verdaderos profesionales</p>
      </section>

      <main className="container my-5 contenido-principal">
        <section
          className="seccion-contenedor p-4 mb-5 text-center"
          id="Nosotros"
          style={{ background: 'rgba(24, 24, 31, 0.6)', borderRadius: '8px' }}
        >
          <h2>¿Quiénes somos?</h2>
          <p
            className="mx-auto mt-3 text-secondary"
            style={{ maxWidth: '800px', fontFamily: "'Lato', sans-serif", lineHeight: '1.6' }}
          >
            Somos un taller automotriz comprometido con la excelencia mecánica. Contamos con tecnología de
            vanguardia y un equipo de técnicos altamente calificados para ofrecerte soluciones confiables y seguras.
          </p>
        </section>

        <section
          className="seccion-contenedor p-4 mb-5 text-center"
          id="donde"
          style={{ background: 'rgba(24, 24, 31, 0.6)', borderRadius: '8px' }}
        >
          <h2 className="mb-4">Encuéntranos</h2>
          <h4 className="mb-4">Project Americas</h4>
          <div
            className="ratio ratio-21x9 mx-auto"
            style={{ maxWidth: '1000px', borderRadius: '8px', overflow: 'hidden' }}
          >
            <iframe
              title="Ubicación del taller"
              src="https://www.google.com/maps?q=4.60001,-74.093416+(Project+Am%C3%A9ricas)&hl=es&z=16&output=embed"
              style={{ border: '0' }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>
      </main>
    </>
  );
}

function App() {
  const location = useLocation();
  const [movimientos, setMovimientos] = useState([]);

  const registrarMovimiento = (movimiento) => {
    setMovimientos((prev) => [movimiento, ...prev]);
  };

  useEffect(() => {
    console.log('RUTA:', location.pathname);
  }, [location]);

  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route
        path="/Inicio"
        element={
          <ProteccionPaginas rolesPermitidos={['SUPER_ADMIN', 'admin']}>
            <PanelJefe />
          </ProteccionPaginas>
        }
      />
      <Route
        path="/Pedidos"
        element={
          <ProteccionPaginas rolesPermitidos={['SUPER_ADMIN', 'admin']}>
            <Pedidos />
          </ProteccionPaginas>
        }
      />
      <Route
        path="/ProveedoresGestion"
        element={
          <ProteccionPaginas rolesPermitidos={['SUPER_ADMIN', 'admin']}>
            <Proveedores />
          </ProteccionPaginas>
        }
      />
      <Route
        path="/Inventario"
        element={
          <ProteccionPaginas rolesPermitidos={['ADMINISTRATIVO']}>
            <Inventario onRegistrarMovimiento={registrarMovimiento} />
          </ProteccionPaginas>
        }
      />
      <Route
        path="/GestionClientes"
        element={
          <ProteccionPaginas rolesPermitidos={['AUXILIAR']}>
            <GestionClientes />
          </ProteccionPaginas>
        }
      />
      <Route
        path="/Movimientos_Inventario"
        element={
          <ProteccionPaginas rolesPermitidos={['ADMINISTRATIVO']}>
            <Movimientos />
          </ProteccionPaginas>
        }
      />
      <Route
        path="/Mecanico"
        element={
          <ProteccionPaginas rolesPermitidos={['MECANICO', 'SUPER_ADMIN', 'admin']}>
            <Mecanico />
          </ProteccionPaginas>
        }
      />
    </Routes>
  );
}

export default App;
