/* =========================================================
   REFERENCIAS DEL HTML
========================================================= */

const $ = (selector, scope = document) => scope.querySelector(selector);

const refs = {
  body: document.body,

  inicio: $("#pantallaInicio"),
  bienvenida: $("#pantallaBienvenida"),
  pantallaTitulo: $("#pantallaTitulo"),
  historia: $("#historiaCompleta"),

  huella: $("#huella"),
  estadoHuella: $("#estadoHuella"),
  scannerAudio: $("#scannerAudio"),
  musica: $("#musica"),
  progresoCircular: $("#progresoCircular"),

  matrixCanvas: $("#matrixCanvas"),
  fondoSistema: $("#fondoSistemaAnim"),
  lineasSistema: $("#lineasSistemaAnim"),
  destelloRenacer: $("#destelloRenacer"),

  panelActo2: $("#panelActo2"),
  panelActo3: $("#panelActo3"),
  panelActo5: $("#panelActo5"),

  barraProgreso: $("#progresoSistema"),
  porcentaje: $("#porcentajeSistema"),
  estado: $("#estadoAcceso"),
  contenedorDetalle: $("#contenedorDetalleOculto"),
  tituloDetalle: $("#tituloDetalleOculto"),
  valorDetalle: $("#valorDetalleOculto"),

  nombreMecanografico: $("#nombreMecanografico"),
  cursorBlink: $("#cursorBlink"),
  selloIdentidad: $("#selloIdentidad"),

  dato1: $("#dato1"),
  dato2: $("#dato2"),
  dato3: $("#dato3"),
  dato4: $("#dato4"),

  bienvenidaTitulo: $(".bienvenida-titulo"),
  bienvenidaSub: $(".bienvenida-sub"),
  bienvenidaFirma: $(".bienvenida-firma"),

  semillaEstelar: $(".semilla-estelar"),
  anilloUno: $(".anillo-nacimiento-uno"),
  anilloDos: $(".anillo-nacimiento-dos"),

  tituloHistoria: $("#tituloHistoria"),
  subtituloHistoria: $("#subtituloHistoria"),

  dias: $("#dias"),
  horas: $("#horas"),
  minutos: $("#minutos"),
  segundos: $("#segundos"),

  controles: $("#controlesExperiencia"),
  musicToggle: $("#musicToggle"),
  pausaToggle: $("#pausaToggle"),
  avisoSistema: $("#avisoSistema")
};

/* =========================================================
   ESTADO GENERAL
========================================================= */

const CIRCUNFERENCIA_HUELLA = 691.15;
const DURACION_ESCANEO = 4200;

const state = {
  desbloqueado: false,
  escaneando: false,
  progresoHuella: 0,

  frameEscaneo: null,
  intervaloOndas: null,

  matrixActivo: false,
  frameMatrix: null,
  eventoResizeMatrix: null,

  intervaloParticulas: null,
  intervaloContador: null,

  secuenciaPausada: false,
  musicaActiva: false,
  musicaPreparada: false,

  timeoutAviso: null
};

/* =========================================================
   UTILIDADES GENERALES
========================================================= */

function esperar(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/* Esta pausa se congela cuando usas el botón de pausa */
function pausa(ms) {
  return new Promise((resolve) => {
    let restante = ms;
    let ultimoTiempo = performance.now();

    const revisar = () => {
      const ahora = performance.now();

      if (state.secuenciaPausada) {
        ultimoTiempo = ahora;
        setTimeout(revisar, 80);
        return;
      }

      restante -= ahora - ultimoTiempo;
      ultimoTiempo = ahora;

      if (restante <= 0) {
        resolve();
        return;
      }

      setTimeout(revisar, Math.min(restante, 80));
    };

    revisar();
  });
}

function vibrar(patron) {
  if ("vibrate" in navigator) {
    navigator.vibrate(patron);
  }
}

function mostrar(elemento, display = "block") {
  if (!elemento) return;

  elemento.hidden = false;
  elemento.style.display = display;

  requestAnimationFrame(() => {
    elemento.classList.add("is-visible");
  });
}

function ocultar(elemento) {
  if (!elemento) return;

  elemento.classList.remove("is-visible");
  elemento.hidden = true;
}

async function ocultarConFundido(elemento, duracion = 600) {
  if (!elemento) return;

  elemento.classList.remove("is-visible");
  await pausa(duracion);
  elemento.hidden = true;
}

function mostrarAviso(texto) {
  if (!refs.avisoSistema) return;

  clearTimeout(state.timeoutAviso);

  refs.avisoSistema.textContent = texto;
  refs.avisoSistema.classList.add("visible");

  state.timeoutAviso = setTimeout(() => {
    refs.avisoSistema.classList.remove("visible");
  }, 1300);
}

function actualizarControlMusica() {
  const icono = $(".control-icono", refs.musicToggle);
  const texto = $(".control-texto", refs.musicToggle);

  refs.musicToggle.setAttribute(
    "aria-pressed",
    String(state.musicaActiva)
  );

  if (state.musicaActiva) {
    icono.textContent = "♫";
    texto.textContent = "Nuestra canción está sonando";
  } else {
    icono.textContent = "♪";
    texto.textContent = "Activar nuestra canción";
  }
}

/* =========================================================
   SONIDOS SUAVES GENERADOS POR EL NAVEGADOR
========================================================= */

function crearSonido(tipo = "confirmacion") {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    const contexto = new AudioContextClass();
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();

    oscilador.connect(ganancia);
    ganancia.connect(contexto.destination);

    let frecuencia = 440;
    let duracion = 0.14;
    let volumen = 0.035;

    if (tipo === "confirmacion") {
      frecuencia = 740;
      duracion = 0.16;
      volumen = 0.045;
    }

    if (tipo === "pulso") {
      frecuencia = 180;
      duracion = 0.24;
      volumen = 0.055;
    }

    if (tipo === "glitch") {
      frecuencia = 95;
      duracion = 0.08;
      volumen = 0.04;
    }

    if (tipo === "impacto") {
      frecuencia = 55;
      duracion = 0.38;
      volumen = 0.08;
    }

    if (tipo === "renacer") {
      frecuencia = 520;
      duracion = 0.65;
      volumen = 0.045;
    }

    oscilador.type = tipo === "glitch" ? "square" : "sine";
    oscilador.frequency.setValueAtTime(
      frecuencia,
      contexto.currentTime
    );

    if (tipo === "renacer") {
      oscilador.frequency.exponentialRampToValueAtTime(
        990,
        contexto.currentTime + duracion
      );
    }

    ganancia.gain.setValueAtTime(
      0.0001,
      contexto.currentTime
    );

    ganancia.gain.exponentialRampToValueAtTime(
      volumen,
      contexto.currentTime + 0.02
    );

    ganancia.gain.exponentialRampToValueAtTime(
      0.0001,
      contexto.currentTime + duracion
    );

    oscilador.start();
    oscilador.stop(contexto.currentTime + duracion + 0.03);

    setTimeout(() => contexto.close(), 900);
  } catch (error) {
    /* Si el navegador bloquea el sonido, la experiencia continúa normal */
  }
}

/* =========================================================
   MÚSICA PRINCIPAL
========================================================= */

async function prepararMusica() {
  if (!refs.musica || state.musicaPreparada) return;

  try {
    refs.musica.muted = true;
    refs.musica.volume = 0.45;

    await refs.musica.play();

    refs.musica.pause();
    refs.musica.currentTime = 0;
    refs.musica.muted = false;

    state.musicaPreparada = true;
  } catch (error) {
    /* Algunos navegadores no permiten prepararla todavía */
  }
}

async function reproducirMusicaPrincipal() {
  if (!refs.musica) return false;

  try {
    refs.musica.volume = 0;
    refs.musica.muted = false;

    await refs.musica.play();

    state.musicaActiva = true;
    actualizarControlMusica();

    const volumenFinal = 0.45;
    const pasos = 18;

    for (let paso = 1; paso <= pasos; paso += 1) {
      refs.musica.volume = (volumenFinal / pasos) * paso;
      await esperar(55);
    }

    return true;
  } catch (error) {
    state.musicaActiva = false;
    actualizarControlMusica();
    return false;
  }
}

function pausarMusicaPrincipal() {
  if (!refs.musica) return;

  refs.musica.pause();
  state.musicaActiva = false;
  actualizarControlMusica();
}

async function alternarMusica() {
  if (!refs.musica) return;

  const estaSonando =
    !refs.musica.paused &&
    !refs.musica.ended &&
    refs.musica.currentTime > 0;

  if (estaSonando) {
    refs.musica.pause();

    state.musicaActiva = false;

    actualizarControlMusica();

    mostrarAviso("Nuestra canción quedó en pausa");

    return;
  }

  refs.musica.muted = false;

  state.musicaActiva = true;

  actualizarControlMusica();

  mostrarAviso("Nuestra canción está sonando");

  try {
    await refs.musica.play();
  } catch (error) {
    state.musicaActiva = false;

    actualizarControlMusica();

    mostrarAviso("Toca de nuevo para activar la música");
  }
}

/* =========================================================
   HUELLAS, ESCANEO Y ACCESO INICIAL
========================================================= */

function crearOndaChoque() {
  const onda = document.createElement("div");

  onda.className = "onda-choque";
  refs.inicio.appendChild(onda);

  setTimeout(() => {
    onda.remove();
  }, 3100);
}

function detenerEscaneo(reiniciar = true) {
  if (!state.escaneando) return;

  state.escaneando = false;

  if (state.frameEscaneo) {
    cancelAnimationFrame(state.frameEscaneo);
    state.frameEscaneo = null;
  }

  clearInterval(state.intervaloOndas);
  state.intervaloOndas = null;

  refs.huella.classList.remove("is-active");
  refs.huella.setAttribute("aria-pressed", "false");

  if (refs.scannerAudio) {
    refs.scannerAudio.pause();
    refs.scannerAudio.currentTime = 0;
  }

  if (reiniciar && !state.desbloqueado) {
    state.progresoHuella = 0;
    refs.progresoCircular.style.strokeDashoffset =
      CIRCUNFERENCIA_HUELLA;

    refs.estadoHuella.textContent =
      "Mantén presionada tu huella";
  }
}

function completarEscaneo() {
  if (state.desbloqueado) return;

  state.desbloqueado = true;
  state.escaneando = false;

  if (state.frameEscaneo) {
    cancelAnimationFrame(state.frameEscaneo);
    state.frameEscaneo = null;
  }

  clearInterval(state.intervaloOndas);
  state.intervaloOndas = null;

  refs.huella.classList.remove("is-active");
  refs.huella.disabled = true;
  refs.huella.setAttribute("aria-pressed", "true");

  refs.progresoCircular.style.strokeDashoffset = "0";

  refs.estadoHuella.textContent =
    "Identidad biométrica confirmada";

  if (refs.scannerAudio) {
    refs.scannerAudio.pause();
    refs.scannerAudio.currentTime = 0;
  }

  crearSonido("confirmacion");
  vibrar([60, 45, 90]);

  setTimeout(() => {
    mostrarSecuencia();
  }, 760);
}

function iniciarEscaneo(evento) {
  if (state.desbloqueado || state.escaneando) return;

  evento?.preventDefault();

  prepararMusica();

  state.escaneando = true;
  state.progresoHuella = 0;

  refs.huella.classList.add("is-active");
  refs.huella.setAttribute("aria-pressed", "true");

  refs.estadoHuella.textContent =
    "Escaneando identidad...";

  if (refs.scannerAudio) {
    refs.scannerAudio.currentTime = 0;
    refs.scannerAudio.volume = 0.48;
    refs.scannerAudio.play().catch(() => {});
  }

  crearOndaChoque();

  clearInterval(state.intervaloOndas);

  state.intervaloOndas = setInterval(() => {
    if (!state.escaneando) return;
    crearOndaChoque();
  }, 900);

  const inicio = performance.now();

  function actualizarEscaneo(ahora) {
    if (!state.escaneando || state.desbloqueado) return;

    const transcurrido = ahora - inicio;

    state.progresoHuella = Math.min(
      transcurrido / DURACION_ESCANEO,
      1
    );

    const desplazamiento =
      CIRCUNFERENCIA_HUELLA *
      (1 - state.progresoHuella);

    refs.progresoCircular.style.strokeDashoffset =
      desplazamiento;

    if (state.progresoHuella >= 1) {
      completarEscaneo();
      return;
    }

    state.frameEscaneo =
      requestAnimationFrame(actualizarEscaneo);
  }

  state.frameEscaneo =
    requestAnimationFrame(actualizarEscaneo);
}

function configurarHuella() {
  refs.huella.addEventListener("pointerdown", (evento) => {
    refs.huella.setPointerCapture?.(evento.pointerId);
    iniciarEscaneo(evento);
  });

  refs.huella.addEventListener("pointerup", () => {
    if (!state.desbloqueado) {
      detenerEscaneo(true);
    }
  });

  refs.huella.addEventListener("pointercancel", () => {
    if (!state.desbloqueado) {
      detenerEscaneo(true);
    }
  });

  refs.huella.addEventListener("pointerleave", () => {
    if (!state.desbloqueado && state.escaneando) {
      detenerEscaneo(true);
    }
  });

  refs.huella.addEventListener("keydown", (evento) => {
    if (
      evento.key === "Enter" ||
      evento.key === " "
    ) {
      iniciarEscaneo(evento);
    }
  });

  refs.huella.addEventListener("keyup", (evento) => {
    if (
      evento.key === "Enter" ||
      evento.key === " "
    ) {
      if (!state.desbloqueado) {
        detenerEscaneo(true);
      }
    }
  });
}

/* =========================================================
   FONDO MATRIX DEL SISTEMA
========================================================= */

let contextoMatrix = null;
let columnasMatrix = 0;
let gotasMatrix = [];

function ajustarMatrix() {
  const canvas = refs.matrixCanvas;

  if (!canvas) return;

  const densidad = Math.min(
    window.devicePixelRatio || 1,
    2
  );

  canvas.width = Math.floor(
    window.innerWidth * densidad
  );

  canvas.height = Math.floor(
    window.innerHeight * densidad
  );

  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;

  contextoMatrix = canvas.getContext("2d");

  contextoMatrix.setTransform(
    densidad,
    0,
    0,
    densidad,
    0,
    0
  );

  const tamanoFuente = Math.max(
    13,
    Math.min(18, window.innerWidth / 65)
  );

  columnasMatrix = Math.ceil(
    window.innerWidth / tamanoFuente
  );

  gotasMatrix = Array.from(
    { length: columnasMatrix },
    () => Math.random() * -45
  );
}

function dibujarMatrix() {
  if (!state.matrixActivo || !contextoMatrix) return;

  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  const tamanoFuente = Math.max(
    13,
    Math.min(18, window.innerWidth / 65)
  );

  contextoMatrix.fillStyle =
    "rgba(0, 0, 0, 0.09)";

  contextoMatrix.fillRect(0, 0, ancho, alto);

  contextoMatrix.font =
    `${tamanoFuente}px "Share Tech Mono", monospace`;

  contextoMatrix.fillStyle =
    "rgba(85, 229, 255, 0.72)";

  const caracteres =
    "01<>[]{}#%$&*+-=ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  gotasMatrix.forEach((gota, indice) => {
    const letra =
      caracteres[
        Math.floor(
          Math.random() * caracteres.length
        )
      ];

    const x = indice * tamanoFuente;
    const y = gota * tamanoFuente;

    contextoMatrix.fillText(letra, x, y);

    if (
      y > alto &&
      Math.random() > 0.976
    ) {
      gotasMatrix[indice] = 0;
    }

    gotasMatrix[indice] += 0.7;
  });

  state.frameMatrix =
    requestAnimationFrame(dibujarMatrix);
}

function iniciarMatrix() {
  if (state.matrixActivo) return;

  state.matrixActivo = true;

  ajustarMatrix();

  state.eventoResizeMatrix = () => {
    ajustarMatrix();
  };

  window.addEventListener(
    "resize",
    state.eventoResizeMatrix
  );

  refs.lineasSistema.style.animationPlayState =
    "running";

  refs.fondoSistema.style.opacity = "1";

  dibujarMatrix();
}

function detenerMatrix() {
  state.matrixActivo = false;

  if (state.frameMatrix) {
    cancelAnimationFrame(state.frameMatrix);
    state.frameMatrix = null;
  }

  if (state.eventoResizeMatrix) {
    window.removeEventListener(
      "resize",
      state.eventoResizeMatrix
    );

    state.eventoResizeMatrix = null;
  }

  refs.lineasSistema.style.animationPlayState =
    "paused";

  refs.fondoSistema.style.opacity = "0";
}

/* =========================================================
   SISTEMA DE IDENTIFICACIÓN
========================================================= */

function actualizarSistema(
  porcentaje,
  mensaje,
  detalleTitulo = "",
  detalleValor = ""
) {
  const valorSeguro = Math.max(
    0,
    Math.min(100, Number(porcentaje) || 0)
  );

  refs.barraProgreso.style.width = `${valorSeguro}%`;
  refs.porcentaje.textContent = `${valorSeguro}%`;
  refs.estado.textContent = mensaje;

  const hayDetalle =
    detalleTitulo.trim() !== "" ||
    detalleValor.trim() !== "";

  if (hayDetalle) {
    refs.contenedorDetalle.style.display = "block";
    refs.tituloDetalle.textContent = detalleTitulo;
    refs.valorDetalle.textContent = detalleValor;
  } else {
    refs.contenedorDetalle.style.display = "none";
    refs.tituloDetalle.textContent = "";
    refs.valorDetalle.textContent = "";
  }
}

async function mecanografiar(texto, velocidad = 55) {
  refs.nombreMecanografico.textContent = "";

  for (const letra of texto) {
    refs.nombreMecanografico.textContent += letra;
    await pausa(velocidad);
  }
}

async function revelarDato(elemento, espera = 700) {
  elemento.classList.add("visible");
  crearSonido("confirmacion");
  await pausa(espera);
}

function reiniciarPanelesSistema() {
  refs.panelActo2.hidden = false;
  refs.panelActo2.style.display = "block";
  refs.panelActo2.classList.remove(
    "caja-fase-fractura-1",
    "caja-fase-fractura-2",
    "caja-fase-fractura-3",
    "caja-explotada"
  );

  refs.panelActo3.hidden = true;
  refs.panelActo3.classList.remove("is-visible");

  refs.panelActo5.hidden = true;
  refs.panelActo5.classList.remove("is-visible");

  refs.nombreMecanografico.textContent = "";

  refs.selloIdentidad.hidden = true;
  refs.selloIdentidad.classList.remove("mostrar-sello");

  [
    refs.dato1,
    refs.dato2,
    refs.dato3,
    refs.dato4
  ].forEach((dato) => {
    dato.classList.remove("visible");
  });

  refs.contenedorDetalle.style.display = "none";

  refs.barraProgreso.classList.remove("barra-infectada");
  refs.porcentaje.classList.remove("porcentaje-infectado");
  refs.estado.classList.remove("estado-infectado");

  refs.bienvenida.classList.remove(
    "tema-rosa",
    "sistema-infectado"
  );

  refs.bienvenidaTitulo.classList.remove("aparecer");
  refs.bienvenidaSub.classList.remove("aparecer");
  refs.bienvenidaFirma.classList.remove("aparecer");
}

/* =========================================================
   SECUENCIA DE ACCESO Y ANÁLISIS
========================================================= */

async function mostrarSecuencia() {
  refs.inicio.hidden = true;

  refs.bienvenida.hidden = false;
  refs.bienvenida.style.display = "flex";

  refs.controles.hidden = false;
  refs.musicToggle.hidden = true;
  refs.pausaToggle.hidden = false;

  actualizarControlPausa();

  mostrar(refs.panelActo2, "block");
  iniciarMatrix();

  await pausa(700);

  actualizarSistema(
    8,
    "Conectando con el sistema...",
    "Estado de conexión",
    "Canal seguro establecido"
  );

  await pausa(1300);

  actualizarSistema(
    23,
    "Verificando señal biométrica...",
    "Coincidencia inicial",
    "Patrón único detectado"
  );

  await pausa(1500);

  actualizarSistema(
    41,
    "Analizando patrones emocionales...",
    "Resultado preliminar",
    "Nivel de ternura: extraordinario"
  );

  await pausa(1550);

  actualizarSistema(
    58,
    "Buscando recuerdos compartidos...",
    "Memorias encontradas",
    "Fiesta de fin de año · Primer beso · Primer viaje"
  );

  await pausa(1650);

  actualizarSistema(
    76,
    "Localizando conexión irrepetible...",
    "Vínculo detectado",
    "Compatible con una historia infinita"
  );

  await pausa(1600);

  actualizarSistema(
    92,
    "Identidad localizada...",
    "Resultado",
    "La persona que convirtió todo en algo más bonito"
  );

  await pausa(1450);

  actualizarSistema(
    100,
    "Acceso emocional concedido",
    "Registro encontrado",
    "Preparando información especial"
  );

  crearSonido("confirmacion");
  vibrar([45, 40, 70]);

  await pausa(1300);

  await ocultarConFundido(refs.panelActo2, 600);

  mostrar(refs.panelActo3, "block");

  await pausa(650);

  await mecanografiar(
    "Laura Jimena López Rodríguez",
    58
  );

  crearSonido("pulso");
  vibrar(45);

  await pausa(600);

  refs.selloIdentidad.hidden = false;

  requestAnimationFrame(() => {
    refs.selloIdentidad.classList.add(
      "mostrar-sello"
    );
  });

  await pausa(1000);

  await revelarDato(refs.dato1, 950);
  await revelarDato(refs.dato2, 950);
  await revelarDato(refs.dato3, 950);
  await revelarDato(refs.dato4, 1350);

  await pausa(1000);

  await ejecutarSobrecarga();
}

/* =========================================================
   SOBRECARGA EMOCIONAL Y COLAPSO DEL SISTEMA
========================================================= */

function crearNubeHumoRosa() {
  const humo = document.createElement("div");

  humo.className = "nube-humo-rosa";

  const centroX = window.innerWidth / 2;
  const centroY = window.innerHeight / 2;

  const desplazamientoX =
    (Math.random() - 0.5) * window.innerWidth * 1.1;

  const desplazamientoY =
    (Math.random() - 0.5) * window.innerHeight * 0.9;

  const tamano =
    Math.max(window.innerWidth, window.innerHeight) *
    (0.28 + Math.random() * 0.28);

  humo.style.left = `${centroX}px`;
  humo.style.top = `${centroY}px`;
  humo.style.width = `${tamano}px`;
  humo.style.height = `${tamano}px`;

  humo.style.setProperty(
    "--dest-x",
    `${desplazamientoX}px`
  );

  humo.style.setProperty(
    "--dest-y",
    `${desplazamientoY}px`
  );

  humo.style.setProperty(
    "--escala-final",
    String(1.6 + Math.random() * 2.4)
  );

  refs.bienvenida.appendChild(humo);

  setTimeout(() => {
    humo.remove();
  }, 2700);
}

function crearHumoRosa(cantidad = 12) {
  for (let indice = 0; indice < cantidad; indice += 1) {
    setTimeout(() => {
      crearNubeHumoRosa();
    }, indice * 90);
  }
}

async function mostrarMensajeCentral(
  texto,
  claseTexto,
  duracion = 1600
) {
  const contenedor = document.createElement("div");
  const mensaje = document.createElement("p");

  contenedor.className =
    "contenedor-mensajes-centro";

  mensaje.className = claseTexto;
  mensaje.textContent = texto;

  contenedor.appendChild(mensaje);
  refs.bienvenida.appendChild(contenedor);

  requestAnimationFrame(() => {
    contenedor.style.opacity = "1";
  });

  await pausa(duracion);

  contenedor.style.opacity = "0";

  await pausa(420);

  contenedor.remove();
}

function actualizarSobrecarga(
  porcentaje,
  mensaje,
  fase = 1
) {
  refs.barraProgreso.style.width = "100%";
  refs.porcentaje.textContent = `${porcentaje}%`;
  refs.estado.textContent = mensaje;

  refs.barraProgreso.classList.add("barra-infectada");
  refs.porcentaje.classList.add("porcentaje-infectado");
  refs.estado.classList.add("estado-infectado");

  refs.panelActo2.classList.remove(
    "caja-fase-fractura-1",
    "caja-fase-fractura-2",
    "caja-fase-fractura-3"
  );

  refs.panelActo2.classList.add(
    `caja-fase-fractura-${fase}`
  );
}

async function ejecutarSobrecarga() {
  await ocultarConFundido(refs.panelActo3, 500);

  refs.panelActo2.hidden = false;
  refs.panelActo2.style.display = "block";

  refs.panelActo2.classList.add("is-visible");

  refs.bienvenida.classList.add("sistema-infectado");

  actualizarSobrecarga(
    101,
    "Calculando nivel de amor...",
    1
  );

  await pausa(820);

  const registrosSobrecarga = [
    {
      porcentaje: 128,
      mensaje: "Resultado fuera de rango...",
      fase: 1
    },
    {
      porcentaje: 176,
      mensaje: "Intentando aumentar capacidad emocional...",
      fase: 1
    },
    {
      porcentaje: 239,
      mensaje: "La memoria no puede contener tantos recuerdos...",
      fase: 2
    },
    {
      porcentaje: 318,
      mensaje: "Fiesta de fin de año detectada...",
      fase: 2
    },
    {
      porcentaje: 407,
      mensaje: "Primer beso detectado...",
      fase: 2
    },
    {
      porcentaje: 516,
      mensaje: "Primer viaje detectado...",
      fase: 2
    },
    {
      porcentaje: 648,
      mensaje: "Conexión emocional creciendo sin límite...",
      fase: 3
    },
    {
      porcentaje: 777,
      mensaje: "ERROR: sentimiento imposible de medir...",
      fase: 3
    },
    {
      porcentaje: 888,
      mensaje: "ADVERTENCIA: demasiada felicidad acumulada...",
      fase: 3
    },
    {
      porcentaje: 999,
      mensaje: "SISTEMA SUPERADO POR EXCESO DE AMOR",
      fase: 3
    }
  ];

  for (const registro of registrosSobrecarga) {
    actualizarSobrecarga(
      registro.porcentaje,
      registro.mensaje,
      registro.fase
    );

    crearSonido("glitch");

    if (registro.porcentaje >= 648) {
      vibrar(20);
    }

    await pausa(
      registro.porcentaje >= 777 ? 1040 : 900
    );
  }

  crearSonido("impacto");
  vibrar([90, 45, 150]);

  refs.destelloRenacer.classList.add(
    "activar-destello"
  );

  refs.panelActo2.classList.add("caja-explotada");

  crearHumoRosa(15);

  await pausa(840);

  refs.panelActo2.hidden = true;

  refs.destelloRenacer.classList.remove(
    "activar-destello"
  );

  await pausa(500);

  await mostrarMensajeCentral(
    "SISTEMA COLAPSADO",
    "texto-centro-alerta intermitencia-critica",
    1450
  );

  await mostrarMensajeCentral(
    "Lo siento... el exceso de amor hizo explotar la base de datos.",
    "texto-centro-tech",
    2150
  );

  await mostrarMensajeCentral(
    "Iniciando plan de respaldo...",
    "texto-centro-tech",
    1500
  );

  await mostrarMensajeCentral(
    "3",
    "texto-centro-contador",
    700
  );

  await mostrarMensajeCentral(
    "2",
    "texto-centro-contador",
    700
  );

  await mostrarMensajeCentral(
    "1",
    "texto-centro-contador",
    850
  );

  await ejecutarRecuperacion();
}

/* =========================================================
   RECUPERACIÓN DE LA HISTORIA
========================================================= */

async function ejecutarRecuperacion() {
  await mostrarMensajeCentral(
    "Intentando recuperar lo imposible...",
    "texto-centro-tech",
    1700
  );

  crearSonido("renacer");

  await mostrarMensajeCentral(
    "Memoria recuperada.",
    "texto-centro-romantico",
    1300
  );

  await mostrarMensajeCentral(
    "Sentimientos recuperados.",
    "texto-centro-romantico",
    1300
  );

  await mostrarMensajeCentral(
    "Historia recuperada.",
    "texto-centro-romantico",
    1300
  );

  await mostrarMensajeCentral(
    "Resultado: el amor sigue intacto.",
    "texto-centro-romantico",
    1800
  );

  await mostrarBienvenidaRomantica();
}

/* =========================================================
   BIENVENIDA ROMÁNTICA
========================================================= */

function crearParticulaMagica() {
  const particula = document.createElement("span");

  particula.className = "particula-magica";

  const tamano = 3 + Math.random() * 6;

  particula.style.width = `${tamano}px`;
  particula.style.height = `${tamano}px`;
  particula.style.left = `${Math.random() * 100}%`;
  particula.style.animationDuration =
    `${4 + Math.random() * 5}s`;

  refs.bienvenida.appendChild(particula);

  setTimeout(() => {
    particula.remove();
  }, 9500);
}

function iniciarParticulasMagicas() {
  clearInterval(state.intervaloParticulas);

  for (let indice = 0; indice < 18; indice += 1) {
    setTimeout(() => {
      crearParticulaMagica();
    }, indice * 110);
  }

  state.intervaloParticulas = setInterval(() => {
    crearParticulaMagica();
  }, 680);
}

function detenerParticulasMagicas() {
  clearInterval(state.intervaloParticulas);
  state.intervaloParticulas = null;

  document
    .querySelectorAll(".particula-magica")
    .forEach((particula) => {
      particula.remove();
    });
}

async function mostrarBienvenidaRomantica() {
  refs.bienvenida.classList.remove("sistema-infectado");
  refs.bienvenida.classList.add("tema-rosa");

  detenerMatrix();

  refs.panelActo5.hidden = false;
  refs.panelActo5.style.display = "block";

  requestAnimationFrame(() => {
    refs.panelActo5.classList.add("is-visible");
  });

  iniciarParticulasMagicas();

  await pausa(550);

  refs.bienvenidaTitulo.classList.add("aparecer");

  await pausa(1050);

  refs.bienvenidaSub.classList.add("aparecer");

  await pausa(1150);

  refs.bienvenidaFirma.classList.add("aparecer");

  crearSonido("renacer");

  await pausa(4200);

  await continuarHistoria();
}

/* =========================================================
   NACIMIENTO DEL UNIVERSO Y TRANSICIÓN AL TÍTULO
========================================================= */

function activarNacimientoUniverso() {
  refs.semillaEstelar.classList.add("nacer");
  refs.anilloUno.classList.add("nacer");
  refs.anilloDos.classList.add("nacer");
}

async function continuarHistoria() {
  detenerParticulasMagicas();
  refs.pausaToggle.hidden = true;

  await ocultarConFundido(refs.panelActo5, 850);

  refs.bienvenida.hidden = true;
  refs.bienvenida.style.display = "none";

  refs.pantallaTitulo.hidden = false;
  refs.pantallaTitulo.style.display = "flex";

  requestAnimationFrame(() => {
    activarNacimientoUniverso();
  });

  await pausa(1100);

  refs.tituloHistoria.classList.add("mostrar-titulo");

  crearSonido("renacer");

  await pausa(1300);

  refs.subtituloHistoria.classList.add("mostrar-titulo");

  /* La canción inicia aquí, pero el botón solo aparece
     cuando ya se revela el contador. */
  reproducirMusicaPrincipal();

  await pausa(4200);

  refs.pantallaTitulo.classList.add("saliendo");

  await pausa(1300);

  refs.pantallaTitulo.hidden = true;
  refs.pantallaTitulo.style.display = "none";

  refs.historia.hidden = false;
  refs.body.classList.add("scroll-libre");

  prepararRevelados();
  iniciarContador();

  await revelarContadorPasoAPaso();
}

/* =========================================================
   ENTRADA DEL CONTADOR
========================================================= */

async function revelarContadorPasoAPaso() {
  const fecha = $(".fechaEspecial");
  const titulo = $(".tituloContador");
  const contador = $("#contador");
  const frase = $(".fraseHistoria");
  const flecha = $(".flechaScroll");

  await pausa(550);

  fecha.classList.add("mostrar-contador");

  await pausa(900);

  titulo.classList.add("mostrar-contador");

  await pausa(1000);

  contador.classList.add("mostrar-contador");

  await pausa(950);

  frase.classList.add("mostrar-contador");

  await pausa(850);

  flecha.classList.add("mostrar-contador");

  await pausa(700);

  refs.musicToggle.hidden = false;

  requestAnimationFrame(() => {
    refs.musicToggle.classList.add("mostrar-contador");
  });
}

/* =========================================================
   CONTADOR DESDE EL 03 DE MARZO DE 2026
========================================================= */

function completarDosDigitos(numero) {
  return String(numero).padStart(2, "0");
}

function actualizarContador() {
  const inicioHistoria = new Date(
    "2026-03-03T00:00:00-05:00"
  );

  const ahora = new Date();

  let diferencia =
    ahora.getTime() - inicioHistoria.getTime();

  if (diferencia < 0) {
    diferencia = 0;
  }

  const totalSegundos = Math.floor(
    diferencia / 1000
  );

  const dias = Math.floor(
    totalSegundos / 86400
  );

  const horas = Math.floor(
    (totalSegundos % 86400) / 3600
  );

  const minutos = Math.floor(
    (totalSegundos % 3600) / 60
  );

  const segundos = totalSegundos % 60;

  refs.dias.textContent = dias;
  refs.horas.textContent = completarDosDigitos(horas);
  refs.minutos.textContent = completarDosDigitos(minutos);
  refs.segundos.textContent = completarDosDigitos(segundos);
}

function iniciarContador() {
  clearInterval(state.intervaloContador);

  actualizarContador();

  state.intervaloContador = setInterval(() => {
    actualizarContador();
  }, 1000);
}

/* =========================================================
   REVELADO SUAVE DE CAPÍTULOS Y ESCENAS
========================================================= */

function prepararRevelados() {
  const elementos = document.querySelectorAll(".revelar");

  if (!("IntersectionObserver" in window)) {
    elementos.forEach((elemento) => {
      elemento.classList.add("revelado");
    });

    return;
  }

  const observador = new IntersectionObserver(
    (entradas, observer) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;

        entrada.target.classList.add("revelado");
        observer.unobserve(entrada.target);
      });
    },
    {
      threshold: 0.16
    }
  );

  elementos.forEach((elemento) => {
    observador.observe(elemento);
  });
}

/* =========================================================
   CONTROLES FINALES
========================================================= */

function actualizarControlPausa() {
  const icono = $(".control-icono", refs.pausaToggle);
  const texto = $(".control-texto", refs.pausaToggle);

  refs.pausaToggle.setAttribute(
    "aria-pressed",
    String(state.secuenciaPausada)
  );

  if (state.secuenciaPausada) {
    icono.textContent = "▶";
    texto.textContent = "Reanudar secuencia";
  } else {
    icono.textContent = "Ⅱ";
    texto.textContent = "Pausar secuencia";
  }
}

function alternarPausa() {
  state.secuenciaPausada = !state.secuenciaPausada;

  refs.bienvenida.classList.toggle(
    "secuencia-pausada",
    state.secuenciaPausada
  );

  actualizarControlPausa();

  if (state.secuenciaPausada) {
    mostrarAviso("Secuencia pausada");
  } else {
    mostrarAviso("Secuencia reanudada");
  }
}

function configurarControles() {
  refs.musicToggle.addEventListener("click", () => {
    alternarMusica();
  });

  refs.pausaToggle.addEventListener("click", () => {
    alternarPausa();
  });

  /*
    El botón de pausa queda oculto.
    Existe internamente solo como herramienta de prueba.
  */
  refs.pausaToggle.hidden = true;

  actualizarControlMusica();
  actualizarControlPausa();
}

/* =========================================================
   LIMPIEZA DE LA EXPERIENCIA
========================================================= */

function limpiarExperiencia() {
  detenerEscaneo(false);
  detenerMatrix();
  detenerParticulasMagicas();

  clearInterval(state.intervaloContador);
  clearTimeout(state.timeoutAviso);
}

window.addEventListener("beforeunload", () => {
  limpiarExperiencia();
});

/* =========================================================
   INICIO GENERAL
========================================================= */

function iniciarExperiencia() {
  refs.progresoCircular.style.strokeDashoffset =
    CIRCUNFERENCIA_HUELLA;

  refs.controles.hidden = true;

  refs.musicToggle.hidden = true;
  refs.pausaToggle.hidden = true;

  refs.pantallaTitulo.hidden = true;
  refs.historia.hidden = true;
  refs.bienvenida.hidden = true;

  configurarHuella();
  configurarControles();

  refs.musica.addEventListener("ended", () => {
    state.musicaActiva = false;
    actualizarControlMusica();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  iniciarExperiencia();
});


