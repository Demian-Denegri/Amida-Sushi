const SUPABASE_URL = "https://fvoigwlicfnflymdbbwq.supabase.co";
const SUPABASE_KEY = "sb_publishable_wlFCHv9Yz17LMO3AaAArNQ_wNkeq9tj";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const hoy = new Date().toISOString().split("T")[0];
document.getElementById("reserva-fecha").min = hoy;

async function cargarHorarios() {
  // carga franjas horarias disponibles según fecha y cantidad de personas
  const errorMsg = document.querySelector(".r-mensaje--error");
  const emptyMsg = document.querySelector(".r-mensaje--sin-lugar");
  const loadingMsg = document.querySelector(".r-mensaje--cargando");
  const contenedor = document.querySelector(".r-franjas");

  errorMsg.hidden = true;
  emptyMsg.hidden = true;
  loadingMsg.hidden = false;
  contenedor.replaceChildren(); // limpia franjas horarias anteriores

  const fecha = document.getElementById("reserva-fecha").value;
  const cantPersonas = Number(
    document.getElementById("reserva-personas").value,
  );

  if (!fecha || cantPersonas === 0) {
    // si no hay fecha o cantidad de personas menor a 0, muestra mensaje de error
    loadingMsg.hidden = true;
    errorMsg.hidden = false;
    return;
  }

  const { data, error } = await db.rpc("horarios_disponibles", {
    // llama a la función de la base de datos para obtener franjas horarias disponibles
    p_fecha: fecha,
    p_personas: cantPersonas,
  });

  loadingMsg.hidden = true; // oculta mensaje de carga

  if (error || !data) {
    // si hay error o no hay datos, muestra mensaje de error
    errorMsg.hidden = false;
    return;
  }

  if (data.length === 0) {
    // si no hay franjas horarias disponibles, muestra mensaje de sin lugar
    emptyMsg.hidden = false;
    return;
  }

  mostrarHorarios(data); //llamo a la función para mostrar las franjas horarias disponibles y le paso el array de horarios obtenidos de la base de datos
}

function mostrarHorarios(horarios) {
  const contenedor = document.querySelector(".r-franjas"); // selecciona el contenedor donde se mostrarán las franjas horarias
  contenedor.replaceChildren(...horarios.map(crearFranja)); // crea un botón para cada franja horaria y los agrega al contenedor
}

function crearFranja(franja) {
  const boton = document.createElement("button");
  boton.className = "r-franja";
  boton.type = "button";
  boton.dataset.hora = franja.hora;
  boton.dataset.cupos = franja.lugares_libres;
  boton.setAttribute("aria-pressed", "false");

  const hora = document.createElement("span");
  hora.className = "r-franja__hora";
  hora.textContent = franja.hora.slice(0, 5) + " hs"; // muestra la hora de la franja horaria en formato HH:MM

  const meta = document.createElement("span");
  meta.className = "r-franja__detalle";

  const punto = document.createElement("span");
  punto.className = "r-franja__punto";
  punto.setAttribute("aria-hidden", "true");

  const etiqueta = document.createElement("span");
  etiqueta.className = "r-franja__texto";
  etiqueta.textContent =
    franja.lugares_libres > 0
      ? `${franja.lugares_libres} lugares`
      : "Sin lugar"; // muestra la cantidad de lugares disponibles o "Sin lugar" si no hay cupos
  if (franja.lugares_libres === 1) {
    etiqueta.textContent = `${franja.lugares_libres} lugar`; // si hay un solo lugar disponible, muestra "1 lugar" en singular
  }
  boton.addEventListener("click", () => {
    // agrega un evento de click al botón para seleccionar la franja horaria
    document.querySelectorAll(".r-franja").forEach(
      (b) => b.setAttribute("aria-pressed", "false"), // deselecciona todos los botones
    );
    boton.setAttribute("aria-pressed", "true"); // selecciona el botón clickeado
    document.getElementById("reserva-horario").value = franja.hora.slice(0, 5); // guarda la franja horaria seleccionada en un input oculto para enviarla con el formulario
    cargarDatosReserva(); // actualiza los datos de la reserva en el resumen
    document.getElementById("datos-reserva-titulo").scrollIntoView();
  });

  meta.append(punto, etiqueta); // agrega el punto y la etiqueta al contenedor de meta
  boton.append(hora, meta); // agrega la hora y el contenedor de meta al botón

  return boton; // devuelve el botón creado
}
const limpiarInputOculto = () => {
  // función para limpiar el input oculto que guarda la franja horaria seleccionada(el valor de esto es lo que se va a mandar a la DB mastarde)
  // limpia el input oculto que guarda la franja horaria seleccionada
  document.getElementById("reserva-horario").value = "";
};

function cargarDatosReserva() {
  let horario = document.getElementById("reserva-horario").value;
  let fecha = document.getElementById("reserva-fecha").value;
  let personas = document.getElementById("reserva-personas").value;

  document.getElementById("horario").textContent = horario;
  document.getElementById("fecha").textContent = fecha;
  document.getElementById("personas").textContent = personas;
}

function msg_reservaCreada(reserva, data) {
  const card = document.getElementById("confirmacion-reserva");
  const fechaFormateada = reserva.fecha.split("-").reverse().join("/");
  const montoFormateado = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(data.sena_monto);

  document.getElementById("confirmacion-reserva-nombre").textContent =
    reserva.nombre;
  document.getElementById("confirmacion-reserva-fecha").textContent =
    fechaFormateada;
  document.getElementById("confirmacion-reserva-horario").textContent =
    reserva.horario + " hs";
  document.getElementById("confirmacion-reserva-personas").textContent =
    reserva.personas;
  document.getElementById("confirmacion-reserva-codigo").textContent =
    data.codigo;
  document.getElementById("confirmacion-reserva-sena").textContent =
    montoFormateado;
  document.getElementById("confirmacion-reserva-vencimiento").textContent =
    new Date(data.vence_en).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  card.hidden = false;
  card.focus();
}

function msg_error() {
  const card = document.getElementById("error-reserva");
  card.hidden = false;
  card.focus();
}

async function crearReserva(reserva) {
  // crea una reserva en la base de datos
  let p_fecha = reserva.fecha;
  let p_hora = reserva.horario;
  let p_personas = Number(reserva.personas);
  let p_nombre = reserva.nombre;
  let p_email = reserva.email;
  let p_telefono = reserva.telefono;

  const { data, error } = await db.rpc("crear_reserva", {
    p_fecha,
    p_hora,
    p_personas,
    p_nombre,
    p_email,
    p_telefono,
  });
  if (error) {
    // si hay error al crear la reserva, muestra un mensaje de error
    console.error("Error al crear la reserva:", error);
    msg_error();
  } else {
    msg_reservaCreada(reserva, data);
  }
  return data;
}

const limpiarFranjas = () => {
  // limpia las franjas horarias mostradas en el contenedor

  document.querySelector(".r-franjas").replaceChildren();
};

document.getElementById("btn-ver-horarios").addEventListener("click", () => {
  cargarHorarios();
  limpiarInputOculto();
});

document.getElementById("reserva-personas").addEventListener("change", () => {
  limpiarFranjas();
  limpiarInputOculto();
});

document.getElementById("reserva-fecha").addEventListener("change", () => {
  limpiarFranjas();
  limpiarInputOculto();
});

function setBotonEnviando(enviando) {
  // función para cambiar el estado del botón de enviar mientras se está enviando la reserva
  const submitBtn = document.getElementById("btn-confirmar-reserva");
  submitBtn.disabled = enviando;
  submitBtn.textContent = enviando ? "Enviando..." : "Reservar";
}

const form = document.getElementById("reservar");
form.addEventListener("submit", async (e) => {
  e.preventDefault(); // evita que la página se recargue
  const datos = new FormData(form); // obtiene los datos del formulario
  const reserva = Object.fromEntries(datos.entries()); // convierte los datos del formulario en un objeto
  try {
    setBotonEnviando(true);
    await crearReserva(reserva);
  } catch (error) {
    //para errores genericos, como problemas de red o errores inesperados
    console.error(error);
    msg_error();
  } finally {
    setBotonEnviando(false);
  }
});
