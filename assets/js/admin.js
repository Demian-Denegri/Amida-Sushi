function btn_login(estado) {
  // Función para cambiar el estado del botón de login
  const boton = document.getElementById("btn_login");
  if (estado) {
    boton.disabled = true;
    boton.innerText = "Ingresando...";
    boton.classList.add("r-btn--loading");
  } else {
    boton.disabled = false;
    boton.innerText = "Ingresar";
    boton.classList.remove("r-btn--loading");
  }
}

function mostrarPanel(boolean) {
  // Función para mostrar u ocultar el panel de administración según Si se es o NO administrador
  if (boolean) {
    document.getElementById("vista-login").hidden = true;
    document.getElementById("vista-panel").hidden = false;
  } else {
    document.getElementById("vista-login").hidden = false;
    document.getElementById("vista-panel").hidden = true;
  }
}

function setupLogoutButton() {
  const boton = document.getElementById("btn_logout");
  if (!boton) return;
  boton.addEventListener("click", async () => {
    try {
      await DB.signOut();
      mostrarPanel(false);
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  });
}

async function obtenerReservasPorRango(desde, hasta) {
  // Función para obtener reservas por rango de fechas
  try {
    const reservas = await DB.obtenerReservasPorRango(desde, hasta);
    console.log("Reservas obtenidas:", reservas);
    return reservas;
  } catch (error) {
    console.error("Error al obtener las reservas del rango:", error);
    throw error;
  }
}

function renderReservas(reservas) {
  // Función para renderizar las reservas.
  const contenedor = document.getElementById("lista-reservas");
  contenedor.innerHTML = "";
  if (reservas.length === 0) {
    document.querySelector("[data-mensaje='sin-reservas']").hidden = false;
    return;
  } else {
    document.querySelector("[data-mensaje='sin-reservas']").hidden = true;
  }
  reservas.forEach((reserva) => {
    const reservaDiv = document.createElement("div");
    reservaDiv.classList.add("reserva-item");

    const nombre = document.createElement("h3");
    nombre.textContent = reserva.nombre;
    const email = document.createElement("p");
    email.textContent = reserva.email;
    const telefono = document.createElement("p");
    telefono.textContent = reserva.telefono;
    const cantidadPersonas = document.createElement("p");
    cantidadPersonas.textContent = `${reserva.cantidad_personas} personas`;
    const estado = document.createElement("p");
    estado.textContent = `Estado: ${reserva.estado}`;
    const codigo = document.createElement("p");
    codigo.textContent = `Código: ${reserva.codigo}`;
    const fecha = document.createElement("p");
    fecha.textContent = `${reserva.fecha.split("-").reverse().join("/")} a las ${reserva.hora.slice(0, 5)} hs`;

    contenedor.appendChild(reservaDiv);
    reservaDiv.appendChild(nombre);
    reservaDiv.appendChild(email);
    reservaDiv.appendChild(telefono);
    reservaDiv.appendChild(cantidadPersonas);
    reservaDiv.appendChild(estado);
    reservaDiv.appendChild(codigo);
    reservaDiv.appendChild(fecha);

    if (
      reserva.estado === "pendiente_pago" ||
      reserva.estado === "confirmada"
    ) {
      const acciones = document.createElement("div");
      acciones.classList.add("reserva-item__acciones");
      const errorAccion = document.querySelector(
        "[data-mensaje='error-accion']",
      );

      // Confirmar pago: solo mientras la reserva espera la seña
      if (reserva.estado === "pendiente_pago") {
        const botonConfirmar = document.createElement("button");
        botonConfirmar.classList.add("admin-btn", "admin-btn--success");
        botonConfirmar.textContent = "Confirmar pago";
        botonConfirmar.addEventListener("click", async () => {
          if (
            !confirm(
              `¿Ya verificaste que la seña de ${reserva.nombre} ingresó a la cuenta?`,
            )
          )
            return;

          botonConfirmar.disabled = true;

          try {
            await DB.confirmarPago(reserva.id);
          } catch (error) {
            console.error("Error al confirmar el pago:", error);
          } finally {
            await recargarReservas();
          }
        });
        acciones.appendChild(botonConfirmar);
      }

      // Cancelar: SOLO!! pendientes y confirmadas
      const botonCancelar = document.createElement("button");
      botonCancelar.classList.add("admin-btn", "admin-btn--danger");
      botonCancelar.textContent = "Cancelar reserva";
      botonCancelar.addEventListener("click", async () => {
        if (
          !confirm(
            `¿Cancelar la reserva de ${reserva.nombre}? La seña no se devuelve.`,
          )
        )
          return;

        botonCancelar.disabled = true;

        try {
          await DB.cancelarReserva(reserva.id);
        } catch (error) {
          console.error("Error al cancelar la reserva:", error);
          errorAccion.textContent = error.message;
          errorAccion.hidden = false;
        } finally {
          await recargarReservas();
          filtrarReservas();
        }
      });
      acciones.appendChild(botonCancelar);

      reservaDiv.appendChild(acciones);
    }
  });
}

function valorFiltroReservasEstado() {
  // Función para obtener el valor del filtro de estado de reservas
  let estado = document.getElementById("admin-estado").value;
  return estado;
}

function inputFiltroReservas() {
  // Función para obtener el valor del input de búsqueda de reservas
  let input = document
    .getElementById("admin-buscar")
    .value.toLowerCase()
    .trim();
  return input;
}

function formatearFecha(fecha) {
  // Función para formatear la fecha en el formato "m-d-Y" que espera la base de datos
  return flatpickr.formatDate(fecha, "m-d-Y");
}

async function recargarReservas() {
  // Función para recargar las reservas según el rango de fechas seleccionado
  // Sin selector o sin rango completo, no hay nada que recargar
  if (!selectorFechas || selectorFechas.selectedDates.length !== 2) return;

  const [desde, hasta] = selectorFechas.selectedDates;
  await cargarReservas(formatearFecha(desde), formatearFecha(hasta));
}

function filtrarReservas() {
  // Función para filtrar las reservas según el estado y el input de búsqueda
  const estado = valorFiltroReservasEstado();
  const input = inputFiltroReservas().toLowerCase();

  const filtrada = reservasGlobales.filter((reserva) => {
    const coincideEstado = estado === "sinFiltro" || reserva.estado === estado;

    const coincideInput =
      input === "" ||
      reserva.nombre.toLowerCase().includes(input) ||
      reserva.codigo.toLowerCase().includes(input) ||
      reserva.email.toLowerCase().includes(input);

    return coincideEstado && coincideInput;
  });

  renderReservas(filtrada);
  return filtrada;
}

function ocultarMensajes() {
  // Función para ocultar los mensajes de carga, error y sin reservas
  document.querySelector("[data-mensaje='cargando']").hidden = true;
  document.querySelector("[data-mensaje='error']").hidden = true;
  document.querySelector("[data-mensaje='sin-reservas']").hidden = true;
}
let reservasGlobales = []; // Variable global para almacenar las reservas obtenidas del servidor
async function cargarReservas(desde, hasta) {
  // Función para cargar las reservas según el rango de fechas seleccionado
  ocultarMensajes();
  document.querySelector("[data-mensaje='cargando']").hidden = false;
  try {
    reservasGlobales = await obtenerReservasPorRango(desde, hasta);
    renderReservas(reservasGlobales);
  } catch (error) {
    console.error("Error al obtener las reservas:", error);
    document.querySelector("[data-mensaje='error']").hidden = false;
  } finally {
    document.querySelector("[data-mensaje='cargando']").hidden = true;
  }
}

async function cancelarReserva(id) {
  // Función para cancelar una reserva por su ID
  try {
    await DB.cancelarReserva(id);
  } catch (error) {
    console.error("Error al cancelar la reserva:", error);
    throw error;
  }
}

// Función para cancelar una reserva(COSAS DE flatpickr)
let selectorFechas;

function inicializarSelectorFechas() {
  const input = document.getElementById("admin-fechas");
  if (!input || selectorFechas) return;
  selectorFechas = flatpickr(input, {
    mode: "range",
    dateFormat: "Y-m-d",
    altInput: true,
    altFormat: "j \\d\\e F, Y",
    locale: "es",
    rangeSeparator: " a ",
    onChange: async (fechasSeleccionadas) => {
      if (fechasSeleccionadas.length === 1) {
        ocultarMensajes();
        document.getElementById("lista-reservas").innerHTML = "";
        return;
      }
      if (fechasSeleccionadas.length === 2) {
        const [desde, hasta] = fechasSeleccionadas;
        await cargarReservas(formatearFecha(desde), formatearFecha(hasta));
      }
    },
  });
}

document.getElementById("admin-estado").addEventListener("change", () => {
  filtrarReservas();
});

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const login = {
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value,
  };
  try {
    btn_login(true);
    await DB.signInWithPassword(login);
    let admin = await DB.es_admin();
    if (admin) {
      mostrarPanel(true);
      inicializarSelectorFechas();
    } else {
      DB.signOut();
      document.getElementById("login-error").hidden = false;
    }
  } catch (error) {
    DB.signOut();
    document.getElementById("login-error").hidden = false;
    console.error("Error al iniciar sesión:", error);
  } finally {
    btn_login(false);
    document.getElementById("login-form").reset();
  }
});
document.getElementById("admin-buscar").addEventListener("input", () => {
  filtrarReservas();
});
setupLogoutButton();

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const session = await DB.obtenerSesion();
    if (session) {
      // Si hay una sesión activa, mostrar el panel de administración
      const es_admin = await DB.es_admin();
      if (es_admin) {
        mostrarPanel(true);
        inicializarSelectorFechas();
      } else {
        mostrarPanel(false);
        await DB.signOut();
      }
    } else {
      mostrarPanel(false);
    }
  } catch (error) {
    console.error("Error al obtener la sesión:", error);
  }
});
