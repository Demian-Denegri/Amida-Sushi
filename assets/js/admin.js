function btn_login(estado) {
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
  if (boolean) {
    document.getElementById("vista-login").hidden = true;
    document.getElementById("vista-panel").hidden = false;
  } else {
    document.getElementById("vista-login").hidden = false;
    document.getElementById("vista-panel").hidden = true;
  }
}

function btn_logout() {
  const boton = document.getElementById("btn_logout");
  boton.addEventListener("click", async () => {
    try {
      await DB.signOut();
      mostrarPanel(false);
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  });
}

async function obtenerReservasPorRango(desde, hasta) { // Función para obtener reservas por rango de fechas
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
    reservaDiv.innerHTML = `
      <h3>${reserva.nombre}</h3>
      <p>${reserva.email}</p>
      <p>${reserva.telefono}</p>
      <p>${reserva.cantidad_personas} personas</p>
      <p>Estado: ${reserva.estado}</p>
      <p>Código: ${reserva.codigo}</p>
      <p>${reserva.fecha.split("-").reverse().join("/")} a las ${reserva.hora.slice(0, 5)} hs</p>
      <button class="admin-btn admin-btn--danger" onclick="cancelarReserva('${reserva.id}')"> Cancelar reserva </button>
    `;
    contenedor.appendChild(reservaDiv);
  });
}

function formatearFecha(fecha) {
  return flatpickr.formatDate(fecha, "m-d-Y");
}

function ocultarMensajes() {
  document.querySelector("[data-mensaje='cargando']").hidden = true;
  document.querySelector("[data-mensaje='error']").hidden = true;
  document.querySelector("[data-mensaje='sin-reservas']").hidden = true;
}

async function cargarReservas(desde, hasta) {
  ocultarMensajes();
  document.querySelector("[data-mensaje='cargando']").hidden = false;
  try {
    const reservas = await obtenerReservasPorRango(desde, hasta);
    renderReservas(reservas);
  } catch (error) {
    console.error("Error al obtener las reservas:", error);
    document.querySelector("[data-mensaje='error']").hidden = false;
  } finally {
    document.querySelector("[data-mensaje='cargando']").hidden = true;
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

document.getElementById("btn_logout").addEventListener("click", btn_logout());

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
