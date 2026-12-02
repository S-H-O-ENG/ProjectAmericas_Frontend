import { useState, useEffect } from 'react';
// useState: guarda el arreglo de pedidos y re-renderiza la tabla cuando cambia
// useEffect: ejecuta la carga inicial de pedidos una sola vez al montar el componente
import axios from 'axios';
import Swal from 'sweetalert2';

import NavbarJefe from '../components/NavbarJefe';
import '../css/PanelJefe.css';
import '../css/token.css'

const API_URL = 'http://localhost:8080/api/pedidos';

function PanelJefe() {
    // Arreglo vacío inicialmente para que React renderice la estructura sin fallar antes de que llegue la respuesta del backend
    const [datos, setDatos] = useState([]);

    // Obtiene el token desde sessionStorage limpiando posibles comillas o espacios extra
    function obtenerToken() {
        const rawToken = sessionStorage.getItem('token');
        return rawToken ? rawToken.replace(/^"|"$/g, '').trim() : '';
    }

    // Extrae y normaliza el estado del pedido aunque venga vacío, null o con distinta capitalización en el DTO
    const obtenerEstadoPedido = (pedido) => {
        const estadoRaw = pedido?.estado ?? pedido?.EstadoPedido ?? pedido?.estadoPedido;
        if (!estadoRaw || String(estadoRaw).trim() === '') {
            return 'PENDIENTE';
        }
        return String(estadoRaw).trim().toUpperCase();
    };

    // Obtiene el ID numérico del pedido para ordenar y enviar al PATCH
    const obtenerIdPedido = (pedido, index) => {
        const rawId = pedido?.idpedido ?? pedido?.id;
        const parsed = Number(rawId);
        return Number.isFinite(parsed) ? parsed : index + 1;
    };

    // Función para consultar todos los pedidos guardados en PostgreSQL y mantenerlos ordenados por ID
    async function consultar() {
        const token = obtenerToken();

        try {
            const rta = await axios.get(API_URL, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            const lista = Array.isArray(rta.data) ? [...rta.data] : [];
            lista.sort((a, b) => obtenerIdPedido(a, 0) - obtenerIdPedido(b, 0));
            setDatos(lista);
        } catch (error) {
            console.error('Error al obtener pedidos:', error.response?.status || error.message);
            Swal.fire('Error al obtener registros');
        }
    }

    // Se ejecuta una sola vez al entrar a la vista de Inicio
    useEffect(() => {
        consultar();
    }, []);

    // Función para actualizar el estado ('RECIBIDO' o 'CANCELADO') de un pedido
    const cambiarestado = async (id, nuevoestado) => {
        const token = obtenerToken();

        try {
            await axios.patch(
                `${API_URL}/${id}/estado`,
                { estado: nuevoestado },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            await consultar();
        } catch (error) {
            const status = error.response?.status;
            const detalle = error.response?.data?.message || error.response?.data || error.message;
            console.error('Error al actualizar estado:', status, detalle);
            Swal.fire({
                icon: 'error',
                title: 'Error al actualizar',
                text: status ? `HTTP ${status}: ${typeof detalle === 'string' ? detalle : 'Revisa la consola'}` : error.message
            });
        }
    };

    const obtenerClaseEstado = (estado) => {
        const valor = (estado || 'PENDIENTE').toUpperCase();
        if (valor === 'RECIBIDO') return 'badge-estado badge-recibido';
        if (valor === 'CANCELADO') return 'badge-estado badge-cancelado';
        return 'badge-estado badge-pendiente';
    };

    // Estilo directo para garantizar que el botón seleccionado se pinte de color sólido y quede bloqueado sin depender de cascadas CSS
    const obtenerEstiloBoton = (tipoBoton, esRecibido, esCancelado) => {
        if (tipoBoton === 'RECIBIDO' && esRecibido) {
            return {
                opacity: 1,
                backgroundColor: '#C1EDD0',
                borderColor: '#C1EDD0',
                color: '#1d2c42',
                cursor: 'not-allowed'
            };
        }

        if (tipoBoton === 'CANCELADO' && esCancelado) {
            return {
                opacity: 1,
                backgroundColor: '#EB9998',
                borderColor: '#EB9998',
                color: '#1d2c42',
                cursor: 'not-allowed'
            };
        }

        if (esRecibido || esCancelado) {
            return {
                opacity: 0.3,
                cursor: 'not-allowed'
            };
        }

        return undefined;
    };


    return (
        <>
            <NavbarJefe />

            <div className="contenido container-fluid py-4">
                <br />
                <div className="tabla-pedidos-container">
                    <h2 className="mb-4 text-center fw-bold">Estado Pedidos</h2>

                    <div className="row align-items-center encabezado-tabla fw-bold pb-2 mb-2">
                        <div className="col-1 text-center">ID PEDIDO</div>
                        <div className="col-3">Repuesto</div>
                        <div className="col-2">Proveedor</div>
                        <div className="col-1 text-center">Cantidad</div>
                        <div className="col-2 text-center">Importancia</div>
                        <div className="col-3 text-center">Estado</div>
                    </div>

                    {datos.map((pedido, index) => {
                        const pedidoId = obtenerIdPedido(pedido, index);
                        const estadoActual = obtenerEstadoPedido(pedido);
                        const esRecibido = estadoActual === 'RECIBIDO';
                        const esCancelado = estadoActual === 'CANCELADO';
                        const estaBloqueado = esRecibido || esCancelado;

                        return (
                            <div className="row align-items-center fila-pedido py-2" key={pedidoId}>
                                <div className="col-1 text-center fw-bold opacity-75">{pedidoId}</div>
                                <div className="col-3 text-truncate">{pedido.repuesto}</div>
                                <div className="col-2 text-truncate">{pedido.proveedor}</div>
                                <div className="col-1 text-center">{pedido.cantidad}</div>
                                <div className="col-2 text-center text-capitalize">{pedido.importancia}</div>

                                <div className="col-3 d-flex align-items-center justify-content-center gap-2">
                                    <span className={obtenerClaseEstado(estadoActual)}>{estadoActual}</span>

                                    <button
                                        className={`btn btn-outline-success btn-micro ${esRecibido ? 'estado-seleccionado-verde' : ''}`}
                                        style={obtenerEstiloBoton('RECIBIDO', esRecibido, esCancelado)}
                                        onClick={() => cambiarestado(pedidoId, 'RECIBIDO')}
                                        disabled={estaBloqueado}
                                    >
                                        Recibido
                                    </button>
                                    <button
                                        className={`btn btn-outline-danger btn-micro ${esCancelado ? 'estado-seleccionado-rojo' : ''}`}
                                        style={obtenerEstiloBoton('CANCELADO', esRecibido, esCancelado)}
                                        onClick={() => cambiarestado(pedidoId, 'CANCELADO')}
                                        disabled={estaBloqueado}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

export default PanelJefe;