/* DB.js — conexión con Supabase y funciones que hablan con la base de datos.
   La lógica del formulario de reservas vive en reservas.js. */
(function () {
  "use strict";

  const SUPABASE_URL = "https://fvoigwlicfnflymdbbwq.supabase.co";
  const SUPABASE_KEY = "sb_publishable_wlFCHv9Yz17LMO3AaAArNQ_wNkeq9tj";

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  // Único punto de entrada a los RPCs: los errores se convierten en excepciones
  // para que la capa de UI decida cómo mostrarlos.
  async function rpc(nombre, parametros) {
    const { data, error } = await db.rpc(nombre, parametros);
    if (error) throw error;
    return data;
  }

  function horariosDisponibles(fecha, personas) {//funcion que llama al rpc para traer los horarios disponibles de la base de datos
    return rpc("horarios_disponibles", {
      p_fecha: fecha,
      p_personas: personas,
    });
  }

  function crearReserva(reserva) {
    //funcion que llama al rpc para crear la reserva en la base de datos
    return rpc("crear_reserva", {
      p_fecha: reserva.fecha,
      p_hora: reserva.horario,
      p_personas: Number(reserva.personas),
      p_nombre: reserva.nombre,
      p_email: reserva.email,
      p_telefono: reserva.telefono,
    });
  }

  async function datosPago() {//funcion que llama al rpc para traer los datos de pago de la base de datos
    // Si falla devuelve null: la UI tiene un número de WhatsApp de respaldo.
    try {
      return await rpc("datos_pago");
    } catch (error) {
      console.error("Error al obtener los datos de pago:", error);
      return null;
    }
  }

  // LOGIN

  async function signInWithPassword(login) {//funcion que llama al rpc para iniciar sesion con correo y contraseña
    const { data, error } = await db.auth.signInWithPassword(login);
    if (error) throw error;
    return { data };
  }

  async function es_admin() {//funcion que llama al rpc para verificar si el usuario es administrador
    const { data, error } = await db.rpc("es_admin");

    if (error) {
      console.error(
        "Error verificando permisos de administrador:",
        error.message,
      );
      return false;
    }
    return data; // Devuelve true o false
  }
  async function signOut() {//funcion que llama al rpc para cerrar sesion
    const { error } = await db.auth.signOut();
    if (error) throw error;
  }
  async function obtenerSesion() {//funcion que llama al rpc para obtener la sesion actual
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    return data.session; // Devuelve la sesión actual o null si no hay sesión
  }

  // traer los datos de las reservas de la base de datos

  async function obtenerReservasPorRango(desde, hasta) {//funcion que llama al rpc para traer las reservas de la base de datos en un rango de fechas
    const { data, error } = await db
      .from("reservas")
      .select(
        "id,cantidad_personas,codigo,telefono,email,fecha,hora,nombre,estado",
      )
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .order("fecha", { ascending: true })
      .order("hora", { ascending: true });
    if (error) throw error;
    return data;
  }
  async function cancelarReserva(id) {//funcion que llama al rpc para cancelar una reserva en la base de datos
    const { data, error } = await db.rpc("cancelar_reserva", { p_id: id });
    if (error) throw error;
    return data;
  }

  async function confirmarPago(id) {//funcion que llama al rpc para confirmar el pago de una reserva en la base de datos
    const { data, error } = await db.rpc("confirmar_pago", {
      p_reserva_id: id,
    });
    if (error) throw error;
    return data;
  }

  window.DB = Object.freeze({
    // Exponer solo las funciones que queremos que la UI use
    horariosDisponibles,
    crearReserva,
    datosPago,
    signInWithPassword,
    es_admin,
    signOut,
    obtenerSesion,
    obtenerReservasPorRango,
    cancelarReserva,
    confirmarPago,
  });
})();
