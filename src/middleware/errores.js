function crearManejadorErrores({ vistaFormulario, tituloFormulario }) {
  return function manejarErrores(error, req, res, next) {
    if (res.headersSent) {
      return next(error);
    }

    const esValidacion = error.name === "ValidationError";
    const esEntrada =
      esValidacion ||
      error.name === "CastError" ||
      error.codigo === "ENTRADA_INVALIDA" ||
      error.codigo === "FILTRO_INVALIDO" ||
      error.codigo === "ID_INVALIDO" ||
      error.type === "entity.parse.failed";

    const estado = esEntrada ? 400 : 500;
    let mensaje = esEntrada
      ? "Revisá los datos enviados."
      : "No se pudo completar la operación.";

    if (error.codigo === "ID_INVALIDO") {
      mensaje = "El identificador debe tener 24 caracteres hexadecimales.";
    }
    console.error(
      "Solicitud fallida:",
      res.locals.solicitudId,
      error.name,
      error.message,
    );
    const esApi = req.path.startsWith("/api/") || req.path === "/estado";
    if (esApi) {
      return res.status(estado).json({
        error: mensaje,
        campos: esValidacion ? Object.keys(error.errors) : [],
      });
    }

    // Cambio parcial de estado: el controlador guardó id y valores en
    // res.locals antes de escribir. Así un error del esquema vuelve a la
    // pantalla correcta y no a la edición completa ni al formulario de alta.
    if (req.method === "POST" && res.locals.formularioEstado) {
      const formulario = res.locals.formularioEstado;
      const mensajeEstado = esEntrada
        ? "No se pudo validar el cambio de estado. Revisá la opción e intentá nuevamente."
        : "No se pudo guardar el estado en MongoDB. La reserva sigue intacta.";

      return res.status(estado).render("reservas/estado", {
        titulo: "Cambiar estado",
        error: mensajeEstado,
        id: formulario.id,
        valores: formulario.valores,
        estadosPermitidos: res.locals.estadosPermitidos ?? [],
      });
    }

    if (req.method === "POST" && res.locals.formularioEdicion) {
      const formulario = res.locals.formularioEdicion;
      const mensajeEdicion = esEntrada
        ? "No se pudieron validar los cambios. Revisá los datos e intentá nuevamente."
        : "No se pudieron guardar los cambios en MongoDB. Tus datos siguen en el formulario para que puedas reintentarlo.";

      return res.status(estado).render("reservas/editar", {
        titulo: "Editar reserva",
        error: mensajeEdicion,
        id: formulario.id,
        valores: formulario.valores,
        salasPermitidas: res.locals.salasPermitidas ?? [],
        turnosPermitidos: res.locals.turnosPermitidos ?? [],
        estadosPermitidos: res.locals.estadosPermitidos ?? [],
      });
    }

    if (esValidacion && req.method === "POST") {
      return res.status(400).render(vistaFormulario, {
        titulo: tituloFormulario,
        errores: [mensaje],
        valores: req.body ?? {},
        salasPermitidas: res.locals.salasPermitidas ?? [],
        turnosPermitidos: res.locals.turnosPermitidos ?? [],
        estadosPermitidos: res.locals.estadosPermitidos ?? [],
      });
    }

    return res.status(estado).render("no-encontrado", {
      titulo: esEntrada ? "Solicitud inválida" : "Error del servicio",
      mensaje,
    });
  };
}

module.exports = { crearManejadorErrores };
