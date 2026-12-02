import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import logoImg from "../assets/ProjectAmericasLogo.jpeg";
import { CerrarSesion } from '../utils/CerrarSesion.js';
import '../css/Clientes.css';
import '../css/Mecanico.css';

const API_TAREAS = 'http://localhost:8080/api/tareas-mecanico';

function Mecanico() {
    const [tareas, setTareas] = useState([]);
    const [ediciones, setEdiciones] = useState({});
    const [guardandoId, setGuardandoId] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [filtroEstado, setFiltroEstado] = useState('TODOS');
    const navigate = useNavigate();

    const obtenerConfigAuth = () => {
        const token = sessionStorage.getItem('token');
        return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    };

    const cargarTareas = async () => {
        setCargando(true);
        try {
            const resp = await axios.get(`${API_TAREAS}/mis-tareas`, obtenerConfigAuth());
            const lista = Array.isArray(resp.data) ? resp.data : [];
            setTareas(lista);

            const mapaEdiciones = {};
            for (const t of lista) {
                mapaEdiciones[t.id] = {
                    observaciones: t.observaciones || '',
                    estado: t.estado || 'PENDIENTE'
                };
            }
            setEdiciones(mapaEdiciones);
        } catch (error) {
            console.error('Error al cargar tareas del mecánico:', error);
            Swal.fire('Error', 'No se pudieron cargar tus tareas asignadas.', 'error');
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarTareas();
    }, []);

    const handleCambioCampo = (tareaId, campo, valor) => {
        setEdiciones((prev) => ({
            ...prev,
            [tareaId]: {
                ...prev[tareaId],
                [campo]: valor
            }
        }));
    };

    const guardarCambiosTarea = async (tareaId) => {
        const datosEdicion = ediciones[tareaId];
        if (!datosEdicion || guardandoId === tareaId) return;

        setGuardandoId(tareaId);
        try {
            const resp = await axios.put(
                `${API_TAREAS}/${tareaId}`,
                {
                    observaciones: datosEdicion.observaciones,
                    estado: datosEdicion.estado
                },
                obtenerConfigAuth()
            );

            const actualizada = resp.data;
            setTareas((prev) => prev.map((t) => (t.id === tareaId ? actualizada : t)));
            setEdiciones((prev) => ({
                ...prev,
                [tareaId]: {
                    observaciones: actualizada.observaciones || '',
                    estado: actualizada.estado || 'PENDIENTE'
                }
            }));

            Swal.fire({
                title: 'Tarea Actualizada',
                text: 'Las observaciones y el estado se guardaron correctamente.',
                icon: 'success',
                timer: 1600,
                showConfirmButton: false
            });
        } catch (error) {
            console.error('Error al actualizar tarea:', error);
            Swal.fire('Error', 'No se pudo actualizar la tarea.', 'error');
        } finally {
            setGuardandoId(null);
        }
    };

    const obtenerClaseBadgeEstado = (estado) => {
        switch (estado) {
            case 'ACTIVO':
                return 'badge badge-estado-activo px-3 py-2';
            case 'RESUELTO':
                return 'badge badge-estado-resuelto px-3 py-2';
            case 'PENDIENTE':
            default:
                return 'badge badge-estado-pendiente px-3 py-2';
        }
    };

    function logout() {
        try {
            CerrarSesion();
        } catch (err) {
            console.error('Error al ejecutar CerrarSesion:', err);
        }
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('role');
        sessionStorage.clear();
        navigate('/', { replace: true });
    }

    const tareasFiltradas =
        filtroEstado === 'TODOS'
            ? tareas
            : tareas.filter((t) => t.estado === filtroEstado);

    return (
        <div className="mecanico-layout">
            <aside className="sidebar offcanvas">
                <div className="sidebar-logo">
                    <img src={logoImg} alt="Logo Taller" />
                    <div className="sidebar-brand-text">
                        <h2>Project Americas</h2>
                        <p>Panel Mecánico</p>
                    </div>
                </div>
                <nav className="sidebar-menu">
                    <a href="#mis-tareas" className="active">
                        <i className="fa-solid fa-wrench"></i>
                        <span>Mis Tareas</span>
                    </a>
                    <button type="button" className="btn-cerrar-sesion" onClick={logout} title="Cerrar Sesión">
                        <i className="fa-solid fa-right-from-bracket"></i>
                        <span>Cerrar Sesión</span>
                    </button>
                </nav>
            </aside>

            <main className="mecanico-main" id="mis-tareas">
                <header className="topbar d-flex justify-content-between align-items-center">
                    <div>
                        <p className="m-0">Bienvenido — Área de Mecánica</p>
                    </div>
                    <div className="d-flex align-items-center gap-3">
                        <div className="inventario-info">
                            <i className="fa-solid fa-wrench"></i>
                            <span>Tareas Asignadas</span>
                        </div>
                        <button
                            type="button"
                            className="btn btn-sm btn-cerrar-sesion-top"
                            onClick={logout}
                            title="Cerrar Sesión"
                        >
                            <i className="fa-solid fa-right-from-bracket me-1"></i>
                            <span>Cerrar sesión</span>
                        </button>
                    </div>
                </header>

                <div className="mecanico-contenedor">
                    <section className="mecanico-panel">
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                            <div>
                                <h2 className="m-0">Órdenes y Tareas del Mecánico</h2>
                                <small className="tarea-box-sub">
                                    Revisa el vehículo, el motivo de ingreso, registra observaciones y actualiza el estado.
                                </small>
                            </div>

                            <div className="d-flex align-items-center gap-2">
                                <select
                                    className="form-select form-select-sm mecanico-filtro-select"
                                    value={filtroEstado}
                                    onChange={(e) => setFiltroEstado(e.target.value)}
                                >
                                    <option value="TODOS">Todos los estados ({tareas.length})</option>
                                    <option value="PENDIENTE">Pendiente</option>
                                    <option value="ACTIVO">Activo</option>
                                    <option value="RESUELTO">Resuelto</option>
                                </select>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-light"
                                    onClick={cargarTareas}
                                    disabled={cargando}
                                    title="Actualizar lista"
                                >
                                    <i className="fa-solid fa-rotate-right"></i>
                                </button>
                            </div>
                        </div>

                        {cargando ? (
                            <p className="text-center tarea-box-sub py-4">Cargando tareas...</p>
                        ) : tareasFiltradas.length === 0 ? (
                            <div className="text-center tarea-box-sub py-5">
                                <i className="fa-solid fa-clipboard-check fa-2x mb-2"></i>
                                <p className="m-0">No tienes tareas asignadas en este filtro.</p>
                            </div>
                        ) : (
                            tareasFiltradas.map((tarea) => {
                                const ed = ediciones[tarea.id] || {
                                    observaciones: tarea.observaciones || '',
                                    estado: tarea.estado || 'PENDIENTE'
                                };

                                return (
                                    <div key={tarea.id} className="tarea-card">
                                        <div className="tarea-header">
                                            <div>
                                                <span className="badge bg-warning text-dark font-monospace me-2">
                                                    {tarea.placa || 'SIN PLACA'}
                                                </span>
                                                <span className="tarea-vehiculo-titulo">
                                                    {tarea.tipoVehiculo || 'Vehículo'} — {tarea.marca} {tarea.modelo}
                                                </span>
                                                <span className="tarea-box-sub ms-2">({tarea.color})</span>
                                            </div>

                                            <span className={obtenerClaseBadgeEstado(tarea.estado)}>
                                                {tarea.estado}
                                            </span>
                                        </div>

                                        <div className="tarea-info-grid">
                                            <div className="tarea-box">
                                                <div className="tarea-box-label">Cliente</div>
                                                <div className="tarea-box-value">
                                                    {tarea.clienteNombre} {tarea.clienteApellido}
                                                </div>
                                                <div className="tarea-box-sub">
                                                    CC: {tarea.clienteCedula || 'N/A'} · Tel: {tarea.clienteTelefono || 'N/A'}
                                                </div>
                                            </div>

                                            <div className="tarea-box">
                                                <div className="tarea-box-label">Motivo de Ingreso</div>
                                                <div className="tarea-box-value">{tarea.motivo}</div>
                                            </div>
                                        </div>

                                        <div className="tarea-controles row g-3 align-items-end">
                                            <div className="col-md-7">
                                                <label className="form-label small tarea-box-sub">
                                                    Observaciones del mecánico:
                                                </label>
                                                <textarea
                                                    rows="2"
                                                    className="form-control"
                                                    placeholder="Escribe diagnóstico, repuestos requeridos o avance..."
                                                    value={ed.observaciones}
                                                    onChange={(e) => handleCambioCampo(tarea.id, 'observaciones', e.target.value)}
                                                />
                                            </div>

                                            <div className="col-md-3">
                                                <label className="form-label small tarea-box-sub">
                                                    Estado de la tarea:
                                                </label>
                                                <select
                                                    className="form-select"
                                                    value={ed.estado}
                                                    onChange={(e) => handleCambioCampo(tarea.id, 'estado', e.target.value)}
                                                >
                                                    <option value="PENDIENTE">PENDIENTE</option>
                                                    <option value="ACTIVO">ACTIVO</option>
                                                    <option value="RESUELTO">RESUELTO</option>
                                                </select>
                                            </div>

                                            <div className="col-md-2">
                                                <button
                                                    type="button"
                                                    className="btn btn-guardar-tarea w-100"
                                                    disabled={guardandoId === tarea.id}
                                                    onClick={() => guardarCambiosTarea(tarea.id)}
                                                >
                                                    {guardandoId === tarea.id ? 'Guardando...' : 'Guardar'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}

export default Mecanico;