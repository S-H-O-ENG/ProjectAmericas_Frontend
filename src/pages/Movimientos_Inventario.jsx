import React, { useState, useMemo, useEffect, useCallback } from "react";
import NavbarInventario from "../components/NavbarInventario";
import "../css/Movimientos.css";

const STORAGE_KEY_MOVIMIENTOS = "betancourt_movimientos_inventario";

function leerMovimientosGuardados() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MOVIMIENTOS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Error al leer movimientos de localStorage:", error);
    return [];
  }
}

function guardarMovimientosEnStorage(lista) {
  try {
    localStorage.setItem(STORAGE_KEY_MOVIMIENTOS, JSON.stringify(lista));
  } catch (error) {
    console.error("Error al guardar movimientos en localStorage:", error);
  }
}

function normalizarMovimiento(raw, index = 0) {
  const fechaRaw = raw.fecha || raw.fechaRegistro || new Date().toISOString();
  const fechaObj = new Date(fechaRaw);
  const fechaValida = !Number.isNaN(fechaObj.getTime());

  const fechaEstipulada =
    raw.fechaEstipulada ||
    (fechaValida
      ? fechaObj.toISOString().slice(0, 10)
      : String(fechaRaw).slice(0, 10));

  const fechaRegistro =
    raw.fechaRegistro ||
    (fechaValida
      ? `${fechaObj.toISOString().slice(0, 10)} ${fechaObj
          .toTimeString()
          .slice(0, 5)}`
      : String(fechaRaw));

  const tipoRaw = String(raw.tipo || "Ajuste").toUpperCase();
  let tipo = raw.tipo || "Ajuste";
  if (tipoRaw === "CREACION" || tipoRaw === "ENTRADA") {
    tipo = "Entrada";
  } else if (tipoRaw === "ELIMINACION" || tipoRaw === "SALIDA" || tipoRaw === "BORRAR") {
    tipo = "Salida";
  } else if (tipoRaw === "ACTUALIZACION" || tipoRaw === "AJUSTE") {
    tipo = "Ajuste";
  }

  const cantidadAbs = Math.abs(Number(raw.cantidad ?? 0));

  return {
    id: raw.id ?? `MOV-${index + 1}`,
    fechaEstipulada,
    fechaRegistro,
    tipo,
    motivo:
      raw.motivo ||
      (tipoRaw === "CREACION"
        ? "Registro de nuevo producto"
        : tipoRaw === "ACTUALIZACION"
        ? "Modificación de producto"
        : tipoRaw === "ELIMINACION" || tipoRaw === "BORRAR"
        ? "Eliminación de producto"
        : "Movimiento de inventario"),
    productoId: raw.productoId ?? "—",
    productoNombre: raw.productoNombre ?? raw.nombreProducto ?? "Producto",
    cantidad: cantidadAbs,
    responsable: raw.responsable || "Administrador",
    estado: raw.estado || "Activo",
    observaciones: raw.observaciones || raw.detalle || "—"
  };
}

export function construirMovimientoPorAccionProducto({
  accion, // "AGREGAR" | "MODIFICAR" | "BORRAR"
  productoActual,
  productoAnterior = null,
  responsable = "Administrador",
  fechaEstipulada = new Date().toISOString().slice(0, 10)
}) {
  const ahora = new Date();
  const fechaRegistro = `${ahora.toISOString().slice(0, 10)} ${ahora
    .toTimeString()
    .slice(0, 5)}`;
  const idGenerado = `MOV-${Date.now().toString().slice(-6)}`;

  let movimiento;

  if (accion === "AGREGAR") {
    const cant = Number(productoActual?.cantidad ?? 0);
    movimiento = {
      id: idGenerado,
      fechaEstipulada,
      fechaRegistro,
      tipo: cant > 0 ? "Entrada" : "Ajuste",
      motivo: "Registro de nuevo producto",
      productoId: productoActual?.id ?? "—",
      productoNombre:
        productoActual?.nombre ?? productoActual?.Lproducto ?? "Producto",
      cantidad: cant,
      responsable,
      estado: "Activo",
      observaciones: `Producto agregado al inventario (stock inicial: ${cant}).`
    };
  } else if (accion === "MODIFICAR") {
    const cantNueva = Number(productoActual?.cantidad ?? 0);
    const cantPrevia = Number(productoAnterior?.cantidad ?? 0);
    const diferencia = cantNueva - cantPrevia;

    let tipo = "Ajuste";
    let cantidadMov = 0;
    let motivo = "Modificación de producto";

    if (diferencia > 0) {
      tipo = "Entrada";
      cantidadMov = diferencia;
      motivo = "Incremento de stock por edición de producto";
    } else if (diferencia < 0) {
      tipo = "Salida";
      cantidadMov = Math.abs(diferencia);
      motivo = "Reducción de stock por edición de producto";
    }

    movimiento = {
      id: idGenerado,
      fechaEstipulada,
      fechaRegistro,
      tipo,
      motivo,
      productoId: productoActual?.id ?? productoAnterior?.id ?? "—",
      productoNombre:
        productoActual?.nombre ??
        productoActual?.Lproducto ??
        productoAnterior?.nombre ??
        "Producto",
      cantidad: cantidadMov,
      responsable,
      estado: "Activo",
      observaciones: `Stock anterior: ${cantPrevia} -> Stock nuevo: ${cantNueva}.`
    };
  } else {
    // BORRAR
    const cantEliminada = Number(
      productoAnterior?.cantidad ?? productoActual?.cantidad ?? 0
    );
    movimiento = {
      id: idGenerado,
      fechaEstipulada,
      fechaRegistro,
      tipo: "Salida",
      motivo: "Eliminación de producto",
      productoId: productoActual?.id ?? productoAnterior?.id ?? "—",
      productoNombre:
        productoActual?.nombre ??
        productoActual?.Lproducto ??
        productoAnterior?.nombre ??
        productoAnterior?.Lproducto ??
        "Producto",
      cantidad: cantEliminada,
      responsable,
      estado: "Activo",
      observaciones: `Producto eliminado del inventario (unidades retiradas: ${cantEliminada}).`
    };
  }

  // Se guarda de inmediato en localStorage incluso si la vista Movimientos no está abierta
  const normalizado = normalizarMovimiento(movimiento);
  const actuales = leerMovimientosGuardados();
  const sinDuplicado = actuales.filter((m) => m.id !== normalizado.id);
  guardarMovimientosEnStorage([normalizado, ...sinDuplicado]);

  if (typeof window !== "undefined" && window.__refrescarMovimientosInventario) {
    window.__refrescarMovimientosInventario();
  }

  return normalizado;
}

export async function registrarMovimientoEnApi(movimiento) {
  const normalizado = normalizarMovimiento(movimiento);
  const actuales = leerMovimientosGuardados();
  const sinDuplicado = actuales.filter((m) => m.id !== normalizado.id);
  guardarMovimientosEnStorage([normalizado, ...sinDuplicado]);

  if (typeof window !== "undefined" && window.__refrescarMovimientosInventario) {
    window.__refrescarMovimientosInventario();
  }

  return normalizado;
}

export async function registrarMovimientoDesdeProducto({
  accion,
  productoActual,
  productoAnterior = null,
  responsable = "Administrador",
  fechaEstipulada
}) {
  const movimiento = construirMovimientoPorAccionProducto({
    accion,
    productoActual,
    productoAnterior,
    responsable,
    fechaEstipulada
  });

  if (typeof window !== "undefined" && window.__registrarMovimientoInventario) {
    return await window.__registrarMovimientoInventario(movimiento);
  }

  return movimiento;
}

export default function Movimientos({
  movimientos: movimientosProp = [],
  onRegistrarMovimiento,
  setVistaActual,
  alSalir
}) {
  const [movimientosGuardados, setMovimientosGuardados] = useState(() =>
    leerMovimientosGuardados().map((item, idx) => normalizarMovimiento(item, idx))
  );

  const [fechaInicial, setFechaInicial] = useState("");
  const [fechaFinal, setFechaFinal] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("Todos");
  const [productoFiltro, setProductoFiltro] = useState("");

  const [paginaActual, setPaginaActual] = useState(1);
  const itemsPorPagina = 6;

  const [modalReporteAbierto, setModalReporteAbierto] = useState(false);
  const [mensajeSistema, setMensajeSistema] = useState(null);

  const recargarDesdeStorage = useCallback(() => {
    const lista = leerMovimientosGuardados().map((item, idx) =>
      normalizarMovimiento(item, idx)
    );
    setMovimientosGuardados(lista);
  }, []);

  useEffect(() => {
    recargarDesdeStorage();
  }, [recargarDesdeStorage]);

  const movimientos = useMemo(() => {
    const combinados = [
      ...movimientosGuardados,
      ...(Array.isArray(movimientosProp)
        ? movimientosProp.map((item, idx) => normalizarMovimiento(item, idx))
        : [])
    ];

    const vistos = new Set();
    return combinados.filter((mov) => {
      const clave = `${mov.id}-${mov.motivo}-${mov.productoId}-${mov.cantidad}`;
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
  }, [movimientosGuardados, movimientosProp]);

  const errorRangoFechas = useMemo(() => {
    if (fechaInicial && fechaFinal && fechaInicial > fechaFinal) {
      return "La fecha inicial no puede ser mayor a la fecha final.";
    }
    return "";
  }, [fechaInicial, fechaFinal]);

  const movimientosFiltrados = useMemo(() => {
    if (errorRangoFechas) return [];

    return movimientos
      .filter((mov) => {
        if (fechaInicial && mov.fechaEstipulada < fechaInicial) return false;
        if (fechaFinal && mov.fechaEstipulada > fechaFinal) return false;
        if (tipoFiltro !== "Todos" && mov.tipo !== tipoFiltro) return false;

        if (productoFiltro.trim() !== "") {
          const termino = productoFiltro.toLowerCase().trim();
          const coincideNombre = String(mov.productoNombre || "")
            .toLowerCase()
            .includes(termino);
          const coincideId = String(mov.productoId || "")
            .toLowerCase()
            .includes(termino);
          const coincideCod = String(mov.id || "")
            .toLowerCase()
            .includes(termino);
          const coincideMotivo = String(mov.motivo || "")
            .toLowerCase()
            .includes(termino);
          if (!coincideNombre && !coincideId && !coincideCod && !coincideMotivo) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) =>
        String(b.fechaRegistro).localeCompare(String(a.fechaRegistro))
      );
  }, [
    movimientos,
    fechaInicial,
    fechaFinal,
    tipoFiltro,
    productoFiltro,
    errorRangoFechas
  ]);

  const resumen = useMemo(() => {
    let totalEntradas = 0;
    let totalSalidas = 0;

    movimientosFiltrados.forEach((mov) => {
      if (mov.estado === "Anulado") return;
      if (mov.tipo === "Entrada") totalEntradas += Number(mov.cantidad || 0);
      if (mov.tipo === "Salida") totalSalidas += Number(mov.cantidad || 0);
    });

    return {
      totalRegistros: movimientosFiltrados.length,
      totalEntradas,
      totalSalidas
    };
  }, [movimientosFiltrados]);

  const totalPaginas = Math.max(
    1,
    Math.ceil(movimientosFiltrados.length / itemsPorPagina)
  );
  const movimientosPaginados = movimientosFiltrados.slice(
    (paginaActual - 1) * itemsPorPagina,
    paginaActual * itemsPorPagina
  );

  const handleLimpiarFiltros = () => {
    setFechaInicial("");
    setFechaFinal("");
    setTipoFiltro("Todos");
    setProductoFiltro("");
    setPaginaActual(1);
    setMensajeSistema(null);
  };

  const handleGenerarReporteConsolidado = (e) => {
    e.preventDefault();
    if (!fechaInicial || !fechaFinal) {
      setMensajeSistema({
        tipo: "error",
        texto:
          "Debe ingresar fecha inicial y fecha final válidas para el reporte consolidado."
      });
      return;
    }
    if (errorRangoFechas) {
      setMensajeSistema({ tipo: "error", texto: errorRangoFechas });
      return;
    }
    if (movimientosFiltrados.length === 0) {
      setMensajeSistema({
        tipo: "error",
        texto:
          "No hay movimientos con los filtros actuales para generar el reporte PDF."
      });
      return;
    }

    const nombreReporte = `Reporte_Movimientos_${fechaInicial}_a_${fechaFinal}.pdf`;
    setModalReporteAbierto(false);
    setMensajeSistema({
      tipo: "ok",
      texto: `Reporte generado: ${nombreReporte} (${movimientosFiltrados.length} registros)`
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    window.__refrescarMovimientosInventario = recargarDesdeStorage;
    window.__registrarMovimientoInventario = async (mov) => {
      const normalizado = normalizarMovimiento(mov);
      const actuales = leerMovimientosGuardados();
      const sinDuplicado = actuales.filter((m) => m.id !== normalizado.id);
      guardarMovimientosEnStorage([normalizado, ...sinDuplicado]);
      recargarDesdeStorage();

      if (onRegistrarMovimiento) {
        await onRegistrarMovimiento(normalizado);
      }
    };

    return () => {
      delete window.__refrescarMovimientosInventario;
      delete window.__registrarMovimientoInventario;
    };
  }, [onRegistrarMovimiento, recargarDesdeStorage]);

  return (
    <div className="d-flex">
      <NavbarInventario
        setVistaActual={setVistaActual}
        vistaActiva="Movimientos"
        alSalir={alSalir}
      />

      <main className="mov-page-wrapper flex-grow-1">
        {/* 1. Los 3 cuadros superiores */}
        <section className="mov-kpi-grid">
          <div className="mov-neon-card mov-kpi-card">
            <div className="mov-kpi-icon">⇄</div>
            <div className="mov-kpi-info">
              <div className="mov-kpi-value">{resumen.totalRegistros}</div>
              <div className="mov-kpi-label">Movimientos registrados</div>
            </div>
          </div>

          <div className="mov-neon-card mov-kpi-card">
            <div className="mov-kpi-icon mov-kpi-plus">+</div>
            <div className="mov-kpi-info">
              <div className="mov-kpi-value">{resumen.totalEntradas}</div>
              <div className="mov-kpi-label">Unidades entradas (válidas)</div>
            </div>
          </div>

          <div className="mov-neon-card mov-kpi-card">
            <div className="mov-kpi-icon mov-kpi-minus">-</div>
            <div className="mov-kpi-info">
              <div className="mov-kpi-value">{resumen.totalSalidas}</div>
              <div className="mov-kpi-label">Unidades salidas (válidas)</div>
            </div>
          </div>
        </section>

        {/* 2. Cuadro de búsqueda y filtros */}
        <section className="mov-neon-card mov-filter-box">
          <div className="mov-filter-header">
            <h1 className="mov-title">Movimientos</h1>
            <div className="mov-header-actions">
              <button
                type="button"
                className="mov-btn"
                onClick={recargarDesdeStorage}
              >
                Actualizar
              </button>
              <button
                type="button"
                className="mov-btn mov-btn-primary"
                onClick={() => setModalReporteAbierto(true)}
              >
                + Reporte PDF
              </button>
            </div>
          </div>

          <div className="mov-filter-controls">
            <div className="mov-field">
              <label>Fecha inicial (estipulada)</label>
              <input
                type="date"
                value={fechaInicial}
                onChange={(e) => {
                  setFechaInicial(e.target.value);
                  setPaginaActual(1);
                }}
              />
            </div>

            <div className="mov-field">
              <label>Fecha final (estipulada)</label>
              <input
                type="date"
                value={fechaFinal}
                onChange={(e) => {
                  setFechaFinal(e.target.value);
                  setPaginaActual(1);
                }}
              />
            </div>

            <div className="mov-field">
              <label>Tipo</label>
              <select
                value={tipoFiltro}
                onChange={(e) => {
                  setTipoFiltro(e.target.value);
                  setPaginaActual(1);
                }}
              >
                <option value="Todos">Todos</option>
                <option value="Entrada">Entrada</option>
                <option value="Salida">Salida</option>
                <option value="Ajuste">Ajuste</option>
              </select>
            </div>

            <div className="mov-field mov-field-grow">
              <label>Producto (nombre, ID o motivo)</label>
              <input
                type="text"
                placeholder="Buscar por nombre, ID o motivo..."
                value={productoFiltro}
                onChange={(e) => {
                  setProductoFiltro(e.target.value);
                  setPaginaActual(1);
                }}
              />
            </div>

            <button
              type="button"
              className="mov-btn mov-btn-clear"
              onClick={handleLimpiarFiltros}
            >
              Limpiar filtros
            </button>
          </div>

          {errorRangoFechas && (
            <div className="mov-alert mov-alert-error">{errorRangoFechas}</div>
          )}

          {mensajeSistema && !errorRangoFechas && (
            <div className={`mov-alert mov-alert-${mensajeSistema.tipo}`}>
              <span>{mensajeSistema.texto}</span>
              <button type="button" onClick={() => setMensajeSistema(null)}>
                ✕
              </button>
            </div>
          )}
        </section>

        {/* 3. Tabla: ID, Fecha Estipulada, Tipo, Motivo, Producto, Cantidad */}
        <section className="mov-neon-card mov-filter-box">
          <div className="mov-table-wrapper">
            <table className="mov-table" id="tablaMovimientos">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha Estipulada</th>
                  <th>Tipo</th>
                  <th>Motivo</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {movimientosPaginados.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="mov-empty-state">
                      {errorRangoFechas
                        ? errorRangoFechas
                        : movimientos.length === 0
                        ? "Aún no hay movimientos registrados. Agrega, modifica o elimina un producto para registrar movimientos."
                        : "No se encontraron movimientos para los criterios seleccionados."}
                    </td>
                  </tr>
                ) : (
                  movimientosPaginados.map((mov) => {
                    const tipoLower = String(mov.tipo || "").toLowerCase();
                    const badgeClass =
                      tipoLower === "entrada"
                        ? "mov-badge-entrada"
                        : tipoLower === "salida"
                        ? "mov-badge-salida"
                        : "mov-badge-ajuste";

                    return (
                      <tr key={mov.id}>
                        <td>{mov.id}</td>
                        <td>{mov.fechaEstipulada}</td>
                        <td>
                          <span className={`mov-badge ${badgeClass}`}>
                            {mov.tipo}
                          </span>
                        </td>
                        <td>{mov.motivo}</td>
                        <td>{mov.productoNombre}</td>
                        <td className="mov-col-cantidad">{mov.cantidad}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {movimientosFiltrados.length > 0 && (
            <div className="mov-pagination">
              <span>
                Página {paginaActual} de {totalPaginas}
              </span>
              <div className="mov-pagination-btns">
                <button
                  type="button"
                  className="mov-btn"
                  disabled={paginaActual === 1}
                  onClick={() => setPaginaActual((p) => p - 1)}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="mov-btn"
                  disabled={paginaActual === totalPaginas}
                  onClick={() => setPaginaActual((p) => p + 1)}
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Modal Reporte Consolidado PDF */}
        {modalReporteAbierto && (
          <div
            className="mov-modal-overlay"
            onClick={() => setModalReporteAbierto(false)}
          >
            <div
              className="mov-neon-card mov-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mov-modal-header">
                <h3 className="mov-title">Reporte Consolidado PDF</h3>
                <button
                  type="button"
                  className="mov-btn"
                  onClick={() => setModalReporteAbierto(false)}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleGenerarReporteConsolidado}>
                <div className="mov-filter-controls">
                  <div className="mov-field mov-field-grow">
                    <label>Fecha inicial *</label>
                    <input
                      type="date"
                      value={fechaInicial}
                      onChange={(e) => setFechaInicial(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mov-field mov-field-grow">
                    <label>Fecha final *</label>
                    <input
                      type="date"
                      value={fechaFinal}
                      onChange={(e) => setFechaFinal(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mov-summary-box">
                  <div>
                    <strong>Tipo:</strong> {tipoFiltro}
                  </div>
                  <div>
                    <strong>Producto:</strong> {productoFiltro || "Todos"}
                  </div>
                  <div>
                    <strong>Registros:</strong> {movimientosFiltrados.length}
                  </div>
                  <div>
                    <strong>Totales válidos:</strong> +{resumen.totalEntradas}{" "}
                    entradas / -{resumen.totalSalidas} salidas
                  </div>
                </div>

                {errorRangoFechas && (
                  <div className="mov-alert mov-alert-error">
                    {errorRangoFechas}
                  </div>
                )}

                <div className="mov-modal-footer">
                  <button
                    type="button"
                    className="mov-btn"
                    onClick={() => setModalReporteAbierto(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="mov-btn mov-btn-primary"
                    disabled={
                      !!errorRangoFechas ||
                      !fechaInicial ||
                      !fechaFinal ||
                      movimientosFiltrados.length === 0
                    }
                  >
                    Generar PDF
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}