/* reservas.js — comportamiento del formulario de reservas.
   Todo lo que toca el HTML del formulario vive acá; el acceso a datos en DB.js. */
(function () {
  "use strict";

  const DB = window.DB;
  const porId = (id) => document.getElementById(id);
  const NUMERO_RESPALDO = "5491151118183"; // WhatsApp por defecto (San Justo)

  let datosPago = null;

  porId("reserva-fecha").min = new Date().toISOString().split("T")[0];

  async function cargarDatosPago() {
    datosPago = await DB.datosPago();
  }
  cargarDatosPago();

  /* ------------------------------------------------------------ horarios --- */
  async function cargarHorarios() {
    const errorMsg = document.querySelector(".r-mensaje--error");
    const emptyMsg = document.querySelector(".r-mensaje--sin-lugar");
    const loadingMsg = document.querySelector(".r-mensaje--cargando");
    const contenedor = document.querySelector(".r-franjas");

    errorMsg.hidden = true;
    emptyMsg.hidden = true;
    loadingMsg.hidden = false;
    contenedor.replaceChildren(); // limpia franjas horarias anteriores

    const fecha = porId("reserva-fecha").value;
    const cantPersonas = Number(porId("reserva-personas").value);

    if (!fecha || cantPersonas === 0) {
      loadingMsg.hidden = true;
      errorMsg.hidden = false;
      return;
    }

    try {
      const horarios = await DB.horariosDisponibles(fecha, cantPersonas);
      loadingMsg.hidden = true;

      if (!horarios) {
        errorMsg.hidden = false;
        return;
      }

      if (horarios.length === 0) {
        emptyMsg.hidden = false;
        return;
      }

      mostrarHorarios(horarios);
    } catch (error) {
      console.error("Error al cargar los horarios:", error);
      loadingMsg.hidden = true;
      errorMsg.hidden = false;
    }
  }

  function mostrarHorarios(horarios) {
    const contenedor = document.querySelector(".r-franjas");
    contenedor.replaceChildren(...horarios.map(crearFranja));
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
    hora.textContent = franja.hora.slice(0, 5) + " hs";

    const meta = document.createElement("span");
    meta.className = "r-franja__detalle";

    const punto = document.createElement("span");
    punto.className = "r-franja__punto";
    punto.setAttribute("aria-hidden", "true");

    const etiqueta = document.createElement("span");
    etiqueta.className = "r-franja__texto";
    etiqueta.textContent =
      franja.lugares_libres === 1
        ? `${franja.lugares_libres} lugar`
        : franja.lugares_libres > 0
          ? `${franja.lugares_libres} lugares`
          : "Sin lugar";

    boton.addEventListener("click", () => {
      document.querySelectorAll(".r-franja").forEach((b) => {
        b.setAttribute("aria-pressed", "false");
      });
      boton.setAttribute("aria-pressed", "true");
      porId("reserva-horario").value = franja.hora.slice(0, 5);
      cargarDatosReserva();
      porId("datos-reserva-titulo").scrollIntoView();
    });

    meta.append(punto, etiqueta);
    boton.append(hora, meta);

    return boton;
  }

  function limpiarInputOculto() {
    // El valor de este input es lo que se manda a la DB con el formulario.
    porId("reserva-horario").value = "";
  }

  function cargarDatosReserva() {
    porId("horario").textContent = porId("reserva-horario").value + " hs";
    porId("fecha").textContent = porId("reserva-fecha").value;
    porId("personas").textContent = porId("reserva-personas").value;
  }

  function limpiarFranjas() {
    document.querySelector(".r-franjas").replaceChildren();
  }

  /* ------------------------------------------------------ confirmación --- */
  function waLink(numero, mensaje) {
    return "https://wa.me/" + numero + "?text=" + encodeURIComponent(mensaje);
  }

  function msg_reservaCreada(reserva, data) {
    const fechaFormateada = reserva.fecha.split("-").reverse().join("/");
    const mensaje_wsp = `Hola, te envío el comprobante de mi reserva.
    Código: ${data.codigo}
    Nombre: ${reserva.nombre}
    Cantidad de personas: ${reserva.personas}
    Fecha: ${fechaFormateada}
    Hora: ${reserva.horario} hs`;

    const filaAlias = porId("confirmacion-reserva-alias").closest(
      ".r-confirmacion__dato",
    );
    const filaTitular = porId("confirmacion-reserva-titular").closest(
      ".r-confirmacion__dato",
    );
    const mensaje = porId("confirmacion-reserva-mensaje");

    porId("confirmacion-reserva-wa").setAttribute(
      "href",
      waLink(
        datosPago?.whatsapp_numero || NUMERO_RESPALDO,
        mensaje_wsp,
      ),
    );

    if (datosPago) {
      filaAlias.hidden = false;
      filaTitular.hidden = false;
      porId("confirmacion-reserva-alias").textContent = datosPago.alias_pago;
      porId("confirmacion-reserva-titular").textContent =
        datosPago.titular_cuenta;
      mensaje.textContent =
        "Para confirmar tu reserva, transferí la seña al alias indicado y enviá el comprobante por WhatsApp con tu código antes del vencimiento. Si no, el lugar se libera.";
    } else {
      filaAlias.hidden = true;
      filaTitular.hidden = true;
      mensaje.textContent =
        "No pudimos mostrarte los datos de transferencia. Escribinos por WhatsApp con tu código de reserva y te los enviamos.";
    }

    const montoFormateado = new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
    }).format(data.sena_monto);

    porId("confirmacion-reserva-nombre").textContent = reserva.nombre;
    porId("confirmacion-reserva-fecha").textContent = fechaFormateada;
    porId("confirmacion-reserva-horario").textContent = reserva.horario + " hs";
    porId("confirmacion-reserva-personas").textContent = reserva.personas;
    porId("confirmacion-reserva-codigo").textContent = data.codigo;
    porId("confirmacion-reserva-sena").textContent = montoFormateado;
    porId("confirmacion-reserva-vencimiento").textContent = new Date(
      data.vence_en,
    ).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const card = porId("confirmacion-reserva");
    card.hidden = false;
    card.focus();
  }

  function msg_error() {
    const card = porId("error-reserva");
    card.hidden = false;
    card.focus();
  }

  function setBotonEnviando(enviando) {
    const submitBtn = porId("btn-confirmar-reserva");
    submitBtn.disabled = enviando;
    submitBtn.textContent = enviando ? "Enviando..." : "Reservar";
  }

  /* --------------------------------------------------------- eventos ----- */
  porId("btn-ver-horarios").addEventListener("click", () => {
    cargarHorarios();
    limpiarInputOculto();
  });

  porId("reserva-personas").addEventListener("change", () => {
    limpiarFranjas();
    limpiarInputOculto();
  });

  porId("reserva-fecha").addEventListener("change", () => {
    limpiarFranjas();
    limpiarInputOculto();
  });

  const form = porId("reservar");
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); // evita que la página se recargue
    const datos = new FormData(form);
    const reserva = Object.fromEntries(datos.entries());

    try {
      setBotonEnviando(true);
      const data = await DB.crearReserva(reserva);
      if (!datosPago) await cargarDatosPago();
      msg_reservaCreada(reserva, data);
    } catch (error) {
      // errores de red o errores inesperados
      console.error(error);
      msg_error();
    } finally {
      setBotonEnviando(false);
    }
  });
})();
