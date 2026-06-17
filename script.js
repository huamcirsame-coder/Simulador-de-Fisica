// =====================================
// CAPTURA DE COMPONENTES DEL DOM
// =====================================
const masa = document.getElementById("masa");
const masaRange = document.getElementById("masaRange");
const mu = document.getElementById("mu");
const muRange = document.getElementById("muRange");
const angulo = document.getElementById("angulo");
const anguloRange = document.getElementById("anguloRange");

const planeta = document.getElementById("planeta");
const superficie = document.getElementById("superficie");
const objeto = document.getElementById("objeto");
const plano = document.getElementById("plano");
const objetoVisual = document.getElementById("objetoVisual");
const aguja = document.getElementById("aguja");
const anguloDisplay = document.getElementById("anguloDisplay");

const estadoTexto = document.getElementById("estadoTexto");
const indicadorColor = document.getElementById("indicadorColor");
const nivelRiesgo = document.getElementById("nivelRiesgo");

const pesoTxt = document.getElementById("peso");
const normalTxt = document.getElementById("normal");
const friccionTxt = document.getElementById("friccion");
const paralelaTxt = document.getElementById("paralela");
const anguloCriticoTxt = document.getElementById("anguloCritico");

const iniciar = document.getElementById("iniciar");
const pausar = document.getElementById("pausar");
const reiniciar = document.getElementById("reiniciar");

const btnSol = document.getElementById("btnSol");
const btnLluvia = document.getElementById("btnLluvia");
const btnNieve = document.getElementById("btnNieve");
const escenario = document.querySelector(".escenario");

const reiniciarDeslizamiento = document.getElementById("reiniciarDeslizamiento");

const cronometroTxt = document.getElementById("cronometro");

// =====================================
// VARIABLES GLOBALES Y CONFIGURACIÓN
// =====================================
let g = 9.81;
let m = 50;
let uStatic = 0.45;
let deg = 0;

let velocidad = 0;
let tiempoFisico = 0;
let simulando = false;
let animacion = null;

const DT = 0.03; 
let despX = 340; 
let idiomaActual = "es";

// Diccionarios de activos (Imágenes y texturas)
const imagenesObjetos = {
    caja: "assets/caja.png",
    persona: "assets/persona.png",
    barril: "assets/barril.png",
    bicicleta: "assets/bicicleta.png",
    auto: "assets/auto.png",
    incognita: "assets/incognita.png"
};

const texturasSuperficies = {
    "0.45": "assets/asfalto.jpg",
    "0.60": "assets/cesped.jpg", 
    "0.70": "assets/arena.jpg",
    "0.10": "assets/hielo.jpg",
    "0.50": "assets/madera.jpg"
};

const masasPorDefecto = {
    caja: 50,
    persona: 70,
    barril: 80,
    bicicleta: 15,
    auto: 1200,
    incognita: 0 
};

// Modificador dinámico de fricción según el clima para mayor realismo
let factorClima = 1.0; 
let tipoClimaActual = "sol"; 

// =====================================
// INICIALIZACIÓN DEL GRÁFICO (CHART.JS)
// =====================================
const ctx = document.getElementById('grafico').getContext('2d');
let graficoFriccion = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Fricción (N)',
            data: [],
            borderColor: '#00e676',
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        }, {
            label: 'Ángulo Actual',
            data: [],
            borderColor: '#ffb300',
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false,
            pointRadius: 4
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#fff' } },
            y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#fff' } }
        }
    }
});

// =====================================
// MOTOR DE AUDIO SINTETIZADO AVANZADO
// =====================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let sonidoRoceOsc = null;
let sonidoRoceGain = null;

function playSound(tipo) {
    const chk = document.getElementById("chkEfectos");
    if (chk && !chk.checked) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (tipo === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    } 
    else if (tipo === 'alarma') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
    }
    else if (tipo === 'reinicio') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    }
    else if (tipo === 'stopCronometro') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.06);
    }
}

function iniciarSonidoRoce() {
    const chk = document.getElementById("chkEfectos");
    if (chk && !chk.checked) return;
    if (sonidoRoceOsc) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    sonidoRoceOsc = audioCtx.createOscillator();
    sonidoRoceGain = audioCtx.createGain();

    if (tipoClimaActual === "sol") {
        sonidoRoceOsc.type = 'triangle';
        sonidoRoceOsc.frequency.setValueAtTime(95, audioCtx.currentTime); 
        sonidoRoceGain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    } else if (tipoClimaActual === "lluvia") {
        sonidoRoceOsc.type = 'sine';
        sonidoRoceOsc.frequency.setValueAtTime(150, audioCtx.currentTime); 
        sonidoRoceGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    } else if (tipoClimaActual === "nieve") {
        sonidoRoceOsc.type = 'sawtooth';
        sonidoRoceOsc.frequency.setValueAtTime(60, audioCtx.currentTime); 
        sonidoRoceGain.gain.setValueAtTime(0.03, audioCtx.currentTime);
    }

    sonidoRoceOsc.connect(sonidoRoceGain);
    sonidoRoceGain.connect(audioCtx.destination);
    sonidoRoceOsc.start();
}

function detenerSonidoRoce(emitirFreno = false) {
    if (sonidoRoceOsc) {
        try { sonidoRoceOsc.stop(); } catch(e){}
        sonidoRoceOsc = null;
    }
    sonidoRoceGain = null;
    if (emitirFreno) {
        playSound('stopCronometro');
    }
}

// =====================================
// DICCIONARIO DE TRADUCCIÓN COMPLETA
// =====================================
const traducciones = {
    es: {
        titulo: "LABORATORIO VIRTUAL DE FRICCIÓN",
        subtitulo: "Coeficiente de Fricción y Ángulo Crítico de Deslizamiento en Planos Inclinados",
        peso: "PESO (W)", normal: "NORMAL (N)", friccion: "FRICCIÓN (Ff)", 
        paralela: "PARALELA (Fp)", critico: "ÁNGULO CRÍTICO", crono: "TIEMPO", estado: "ESTADO:",
        cardObjeto: "OBJETO SELECTOR", cardEntorno: "ENTORNO EXPERIMENTAL", cardControl: "CONTROLES",
        cardGrafico: "GRÁFICO DE COMPORTAMIENTO", cardValores: "VALORES EN TIEMPO REAL",
        lblMasa: "Masa del Objeto (m):", lblMu: "Coef. Fricción Estática (μ):", lblAngulo: "Ángulo de Inclinación (θ):",
        lblPlaneta: "Planeta (Gravedad):", lblSuperficie: "Superficie de Rampa:", lblClima: "Condición Climática:",
        btnIniciar: "Iniciar Simulación", btnPausar: "Pausar", btnReiniciarTrayecto: "Reiniciar Trayecto", btnReset: "Resetear Todo",
        optCaja: "📦 Caja", optPersona: "👤 Persona", optBarril: "🛢️ Barril", optBici: "🚲 Bicicleta", optAuto: "🚗 Auto Eléctrico", optIncognita: "❓ Masa Incógnita",
        optAsfalto: "🛣️ Asfalto Duro", optCesped: "🌱 Césped Natural", optArena: "🏜️ Arena Desértica", optHielo: "❄️ Hielo Resbaladizo", optMadera: "🪵 Madera Pulida",
        loginTitulo: "Acceso al Laboratorio", loginSub: "Identifícate para registrar tus estadísticas", loginCorreo: "Correo Electrónico:", loginPass: "Contraseña / Código Escolar:", loginBtn: "Iniciar Sesión",
        infoTitulo: "Información Teórica e Instrucciones"
    },
    en: {
        titulo: "VIRTUAL FRICTION LABORATORY",
        subtitulo: "Friction Coefficient & Critical Sliding Angle on Inclined Planes",
        peso: "WEIGHT (W)", normal: "NORMAL (N)", friccion: "FRICTION (Ff)", 
        paralela: "PARALLEL (Fp)", critico: "CRITICAL ANGLE", crono: "TIME", estado: "STATUS:",
        cardObjeto: "OBJECT SELECTOR", cardEntorno: "EXPERIMENTAL ENVIRONMENT", cardControl: "CONTROLES",
        cardGrafico: "BEHAVIOR GRAPH", cardValores: "REAL-TIME EXPERIMENTAL DATA",
        lblMasa: "Object Mass (m):", lblMu: "Static Friction Coeff. (μ):", lblAngulo: "Inclination Angle (θ):",
        lblPlaneta: "Planet (Gravity):", lblSuperficie: "Ramp Surface:", lblClima: "Weather Condition:",
        btnIniciar: "Start Simulation", btnPausar: "Pause", btnReiniciarTrayecto: "Reset Path", btnReset: "Full Reset",
        optCaja: "📦 Wooden Box", optPersona: "👤 Person", optBarril: "🛢️ Fuel Barrel", optBici: "🚲 Bicycle", optAuto: "🚗 Electric Car", optIncognita: "❓ Mystery Mass",
        optAsfalto: "🛣️ Hard Asphalt", optCesped: "🌱 Natural Grass", optArena: "🏜️ Desert Sand", optHielo: "❄️ Slippery Ice", optMadera: "🪵 Polished Wood",
        loginTitulo: "Laboratory Access", loginSub: "Log in to track your experimental statistics", loginCorreo: "Email Address:", loginPass: "Password / School Code:", loginBtn: "Sign In",
        infoTitulo: "Theoretical Information & Instructions"
    }
};

function cambiarIdiomaInterfaz(lang) {
    idiomaActual = lang;
    const T = traducciones[lang];

    document.querySelector("header h1").innerText = T.titulo;
    document.querySelector("header h2").innerText = T.subtitulo;
    
    document.querySelector(".block-w span").innerText = T.peso;
    document.querySelector(".block-n span").innerText = T.normal;
    document.querySelector(".block-ff span").innerText = T.friccion;
    document.querySelector(".block-fp span").innerText = T.paralela;
    document.querySelector(".block-cr span").innerText = T.critico;
    document.querySelector(".dato:last-child span").innerText = T.crono;
    
    const lblEstado = document.getElementById("lblEstadoS");
    if(lblEstado) lblEstado.innerText = T.estado;

    const titulosCards = document.querySelectorAll(".card h3");
    if (titulosCards.length >= 5) {
        titulosCards[0].innerText = T.cardObjeto;
        titulosCards[1].innerText = T.cardEntorno;
        titulosCards[2].innerText = T.cardControl;
        titulosCards[3].innerText = T.cardGrafico;
        titulosCards[4].innerText = T.cardValores;
    }

    const labels = document.querySelectorAll(".card label");
    labels.forEach(lbl => {
        if(lbl.innerText.includes("Masa") || lbl.innerText.includes("Mass")) lbl.childNodes[0].textContent = T.lblMasa + " ";
        if(lbl.innerText.includes("Fricción") || lbl.innerText.includes("Friction")) lbl.childNodes[0].textContent = T.lblMu + " ";
        if(lbl.innerText.includes("Ángulo") || lbl.innerText.includes("Angle")) lbl.childNodes[0].textContent = T.lblAngulo + " ";
        if(lbl.innerText.includes("Planeta") || lbl.innerText.includes("Planet")) lbl.innerText = T.lblPlaneta;
        if(lbl.innerText.includes("Superficie") || lbl.innerText.includes("Surface")) lbl.innerText = T.lblSuperficie;
        if(lbl.innerText.includes("Climática") || lbl.innerText.includes("Weather")) lbl.innerText = T.lblClima;
    });

    if (iniciar) iniciar.innerText = T.btnIniciar;
    if (pausar) pausar.innerText = T.btnPausar;
    if (reiniciarDeslizamiento) reiniciarDeslizamiento.innerText = T.btnReiniciarTrayecto;
    if (reiniciar) reiniciar.innerText = T.btnReset;

    if (objeto) {
        objeto.options[0].text = `${T.optCaja} (${masasPorDefecto.caja} kg)`;
        objeto.options[1].text = `${T.optPersona} (${masasPorDefecto.persona} kg)`;
        objeto.options[2].text = `${T.optBarril} (${masasPorDefecto.barril} kg)`;
        objeto.options[3].text = `${T.optBici} (${masasPorDefecto.bicicleta} kg)`;
        objeto.options[4].text = `${T.optAuto} (${masasPorDefecto.auto} kg)`;
        objeto.options[5].text = T.optIncognita;
    }

    if (superficie) {
        superficie.options[0].text = T.optAsfalto;
        superficie.options[1].text = T.optCesped;
        superficie.options[2].text = T.optArena;
        superficie.options[3].text = T.optHielo;
        superficie.options[4].text = T.optMadera;
    }

    const loginTituloEl = document.getElementById("lblLoginTitulo");
    const loginSubEl = document.getElementById("lblLoginSub");
    const loginCorreoEl = document.getElementById("lblLoginCorreo");
    const loginPassEl = document.getElementById("lblLoginPass");
    const loginBtnEl = document.getElementById("btnIniciarSesion");

    if (loginTituloEl) loginTituloEl.innerText = T.loginTitulo;
    if (loginSubEl) loginSubEl.innerText = T.loginSub;
    if (loginCorreoEl) loginCorreoEl.innerText = T.loginCorreo;
    if (loginPassEl) loginPassEl.innerText = T.loginPass;
    if (loginBtnEl) loginBtnEl.innerText = T.loginBtn;

    const infoTituloEl = document.getElementById("lblInfoTitulo");
    if (infoTituloEl) infoTituloEl.innerText = T.infoTitulo;

    // Volver a procesar fórmulas con MathJax al cambiar idioma
    if (window.MathJax) {
        MathJax.typesetPromise();
    }

    actualizar();
}

// =====================================
// FUNCIONES NÚCLEO DE CÁLCULO
// =====================================
function resetObjetoPosicion() {
    despX = 340; 
}

function actualizar() {
    g = parseFloat(planeta.value);
    m = parseFloat(masa.value);
    deg = parseFloat(angulo.value);
    
    uStatic = parseFloat(mu.value) * factorClima;
    if (uStatic > 1) uStatic = 1; 
    if (uStatic < 0.01) uStatic = 0.01;

    let rad = deg * (Math.PI / 180);
    let W = m * g;
    let N = W * Math.cos(rad);
    let Fp = W * Math.sin(rad);
    
    let Ff_max = uStatic * N;
    let Ff = 0;
    let aceleracionReal = 0;
    let anguloCritico = Math.atan(uStatic) * (180 / Math.PI);

    if (Fp <= Ff_max) {
        Ff = Fp; 
        estadoTexto.innerText = (idiomaActual === "es") ? "ESTABLE" : "STABLE";
        indicadorColor.className = "estable";
        aceleracionReal = 0;
    } else {
        Ff = Ff_max; 
        estadoTexto.innerText = (idiomaActual === "es") ? "DESLIZANDO" : "SLIDING";
        indicadorColor.className = "desliza";
        aceleracionReal = (Fp - Ff_max) / m;
    }

    let ratioRiesgo = (deg / anguloCritico) * 100;
    if (ratioRiesgo > 100) ratioRiesgo = 100;
    nivelRiesgo.style.left = `${ratioRiesgo}%`;

    pesoTxt.innerText = `${W.toFixed(1)} N`;
    normalTxt.innerText = `${N.toFixed(1)} N`;
    friccionTxt.innerText = `${Ff_max.toFixed(1)} N`;
    paralelaTxt.innerText = `${Fp.toFixed(1)} N`;
    anguloCriticoTxt.innerText = `${anguloCritico.toFixed(2)}°`;

    plano.style.transform = `rotate(${-deg}deg)`;
    aguja.style.transform = `rotate(${deg - 45}deg)`;
    anguloDisplay.innerText = `${deg.toFixed(1)}°`;

    let maxFuerzaVisual = Math.max(W, 10);
    document.getElementById("vNormal").style.height = `${(N / maxFuerzaVisual) * 85 + 20}px`;
    document.getElementById("vFriccion").style.height = `${(Ff / maxFuerzaVisual) * 90 + 25}px`;
    document.getElementById("vParalela").style.height = `${(Fp / maxFuerzaVisual) * 90 + 25}px`;
    document.getElementById("vPeso").style.height = `${(W / maxFuerzaVisual) * 35 + 10}px`;
    document.getElementById("vPeso").style.transform = `rotate(${deg}deg)`;

    actualizarGrafico(W, uStatic, N, deg);

    return aceleracionReal;
}

function actualizarGrafico(W, mu, N, anguloActual) {
    let labels = [];
    let dataFriccion = [];
    let dataActual = [];

    for (let a = 0; a <= 90; a += 2) {
        labels.push(a + "°");
        let r = a * (Math.PI / 180);
        let fp = W * Math.sin(r);
        let n = W * Math.cos(r);
        let ff_max = mu * n;
        let ff = ff_max;
        dataFriccion.push(ff);
        dataActual.push(a === Math.round(anguloActual) ? ff : null);
    }

    graficoFriccion.data.labels = labels;
    graficoFriccion.data.datasets[0].data = dataFriccion;
    graficoFriccion.data.datasets[1].data = dataActual;
    graficoFriccion.update('none');
}

// =====================================
// EVENTOS DE ESCUCHA (LISTENERS)
// =====================================
function vincularControles(inputNum, inputRange) {
    inputNum.addEventListener("input", () => {
        inputRange.value = inputNum.value;
        actualizar();
    });
    inputRange.addEventListener("input", () => {
        inputNum.value = inputRange.value;
        actualizar();
    });
}
vincularControles(masa, masaRange);
vincularControles(mu, muRange);
vincularControles(angulo, anguloRange);

planeta.addEventListener("change", actualizar);

superficie.addEventListener("change", () => {
    let nuevoMu = parseFloat(superficie.value);
    mu.value = nuevoMu;
    muRange.value = nuevoMu;

    let valorSeleccionado = superficie.value;
    if (texturasSuperficies[valorSeleccionado]) {
        plano.style.backgroundImage = `url('${texturasSuperficies[valorSeleccionado]}')`;
        plano.style.backgroundSize = "cover";
        plano.style.backgroundPosition = "center";
    }
    deg = parseFloat(angulo.value);
    actualizar();
});

// ====================================================================
// CONTROLADOR DE OBJETOS REVISADO Y CORREGIDO COMPLETO
// ====================================================================
objeto.addEventListener("change", () => {
    // Convertimos a minúsculas y limpiamos espacios extremos
    let tipo = objeto.value.toLowerCase().trim();
    
    // DETECTOR ULTRA-DEFENSIVO: Busca palabras clave sin importar emojis o traducciones
    if (tipo.includes("incog") || tipo.includes("incógnita") || tipo.includes("❓") || tipo.includes("mystery") || tipo.includes("incognita")) {
        tipo = "incognita";
    } else if (tipo.includes("caja") || tipo.includes("box") || tipo.includes("📦")) {
        tipo = "caja";
    } else if (tipo.includes("persona") || tipo.includes("person") || tipo.includes("👤")) {
        tipo = "persona";
    } else if (tipo.includes("barril") || tipo.includes("barrel") || tipo.includes("🛢️")) {
        tipo = "barril";
    } else if (tipo.includes("bici") || tipo.includes("bicycle") || tipo.includes("🚲")) {
        tipo = "bicicleta";
    } else if (tipo.includes("auto") || tipo.includes("car") || tipo.includes("🚗")) {
        tipo = "auto";
    }

    // Depuración en consola (F12) para que puedas ver qué está detectando el simulador
    console.log("Objeto detectado internamente como:", tipo);

    // Asignación de imagen validando el diccionario
    if (imagenesObjetos[tipo]) {
        objetoVisual.src = imagenesObjetos[tipo];
    } else {
        // Si todo falla, usa la caja por defecto para que no se quede rota la imagen
        objetoVisual.src = "assets/caja.png"; 
        console.warn(`No se encontró la imagen para el tipo: ${tipo}. Usando caja como respaldo.`);
    }
    
    // Configuración de masas según el tipo detectado
    if (tipo === "incognita") {
        masa.value = 0; 
        masaRange.value = 0;
    } else {
        masa.value = masasPorDefecto[tipo] || 50;
        masaRange.value = masasPorDefecto[tipo] || 50;
    }
    
    masa.readOnly = false;
    masaRange.disabled = false;
    resetObjetoPosicion();
    
    // Actualiza la posición visual en la rampa
    const contenedor = document.getElementById("objetoContenedor");
    if (contenedor) {
        contenedor.style.transform = `translateX(${despX}px)`;
    }
    
    actualizar();
});

function cambiarClima(botonActivo, rutaFondo, modificadorFriccion, idClima) {
    [btnSol, btnLluvia, btnNieve].forEach(btn => btn.classList.remove("active"));
    botonActivo.classList.add("active");
    escenario.style.backgroundImage = `url('${rutaFondo}')`;
    factorClima = modificadorFriccion; 
    tipoClimaActual = idClima; 
    actualizar(); 
}

btnSol.onclick = () => cambiarClima(btnSol, 'assets/fondo-montañas.jpg', 1.0, "sol");       
btnLluvia.onclick = () => cambiarClima(btnLluvia, 'assets/fondo-lluvia.jpg', 0.7, "lluvia");    
btnNieve.onclick = () => cambiarClima(btnNieve, 'assets/fondo-nieve.jpg', 0.3, "nieve");      

// =====================================
// BOTONES DE ANIMACIÓN
// =====================================
iniciar.onclick = () => {
    let aceleracionReal = actualizar();
    if (aceleracionReal <= 0 || simulando) return;
    simulando = true;

    iniciarSonidoRoce();
    playSound('alarma');

    animacion = setInterval(() => {
        tiempoFisico += DT;
        cronometroTxt.innerText = `${tiempoFisico.toFixed(2)} s`;
        velocidad = aceleracionReal * tiempoFisico;
        let cambioPixeles = (velocidad * DT) * 12; 
        despX -= cambioPixeles; 

        if (despX <= 0) { 
            despX = 0;
            clearInterval(animacion);
            simulando = false;
            detenerSonidoRoce(true); 
        }
        document.getElementById("objetoContenedor").style.transform = `translateX(${despX}px)`;
    }, 30);
};

pausar.onclick = () => {
    clearInterval(animacion);
    simulando = false;
    detenerSonidoRoce(true); 
};

reiniciarDeslizamiento.onclick = () => {
    clearInterval(animacion);
    simulando = false;
    detenerSonidoRoce(false);
    playSound('reinicio');
    velocidad = 0;
    tiempoFisico = 0;
    cronometroTxt.innerText = "0.00 s";
    resetObjetoPosicion(); 
    document.getElementById("objetoContenedor").style.transform = `translateX(${despX}px)`;
    actualizar();
};

reiniciar.onclick = () => {
    clearInterval(animacion);
    simulando = false;
    detenerSonidoRoce(false);
    playSound('reinicio');
    velocidad = 0;
    tiempoFisico = 0;

    cronometroTxt.innerText = "0.00 s";
    
    deg = 0;
    factorClima = 1.0;
    tipoClimaActual = "sol";
    g = 9.81;
    m = 50;        
    uStatic = 0.45; 

    angulo.value = 0;
    anguloRange.value = 0;
    masa.value = 50;
    masaRange.value = 50;
    mu.value = 0.45;
    muRange.value = 0.45;

    planeta.value = "9.81";      
    superficie.value = "0.45";   
    objeto.value = "caja";       
    objetoVisual.src = imagenesObjetos[objeto.value];

    plano.style.backgroundImage = `url('${texturasSuperficies["0.45"]}')`;
    plano.style.backgroundSize = "cover";
    plano.style.backgroundPosition = "center";

    [btnSol, btnLluvia, btnNieve].forEach(btn => btn.classList.remove("active"));
    btnSol.classList.add("active");
    escenario.style.backgroundImage = "url('assets/fondo-montañas.jpg')";

    resetObjetoPosicion(); 
    document.getElementById("objetoContenedor").style.transform = `translateX(${despX}px)`;
    
    actualizar();
};

// ====================================================================
// LOGICA DE MODALES DE LA BARRA SUPERIOR
// ====================================================================
let puntos = 0;
let respuestaCorrectaReto = 0;
let tipoRetoActual = 0; 

document.addEventListener("DOMContentLoaded", () => {
    // CAPTURA DEL BOTÓN DE LA PERSONITA Y SU MODAL ASOCIADO (CORREGIDO)
    const btnUsuarioInt = document.getElementById("btnUsuario");
    const modalLoginInt = document.getElementById("modalLogin");

    if (btnUsuarioInt && modalLoginInt) {
        btnUsuarioInt.onclick = () => {
            playSound('click');
            modalLoginInt.style.display = "flex"; // Abre el modal de identidad al hacer clic en la personita
        };
    }

    const btnCopaInt = document.getElementById("btnCopa");
    const modalCopaInt = document.getElementById("modalCopa");
    const cerrarCopaInt = document.getElementById("cerrarCopa");
    const feedbackReto = document.getElementById("feedbackReto");

    if (btnCopaInt && modalCopaInt) {
        btnCopaInt.onclick = () => {
            playSound('click');
            modalCopaInt.style.display = "flex";
            generarNuevoReto(); 
        };
    }

    if (cerrarCopaInt && modalCopaInt) {
        cerrarCopaInt.onclick = () => { 
            modalCopaInt.style.display = "none"; 
            if (feedbackReto) feedbackReto.className = "feedback-oculto";
        };
    }

    const btnConfig = document.getElementById("btnConfig");
    const modalConfig = document.getElementById("modalConfig");
    const cerrarConfig = document.getElementById("cerrarConfig");
    const btnAplicarConfig = document.getElementById("btnAplicarConfig");
    const selectorIdioma = document.getElementById("selectorIdioma");

    if (btnConfig && modalConfig) {
        btnConfig.onclick = () => { 
            playSound('click'); 
            modalConfig.style.display = "flex"; 
        };
    }
    if (cerrarConfig) {
        cerrarConfig.onclick = () => { modalConfig.style.display = "none"; };
    }
    if (btnAplicarConfig) {
        btnAplicarConfig.onclick = () => {
            playSound('click');
            cambiarIdiomaInterfaz(selectorIdioma.value);
            modalConfig.style.display = "none";
        };
    }

// ====================================================================
// LOGICA DE INICIO DE SESIÓN CON CARRERA PERSONALIZADA
// ====================================================================
const btnIniciarSesion = document.getElementById("btnIniciarSesion");
const txtNombre = document.getElementById("txtCorreo");      // Mapeado al input de nombre
const selectCarrera = document.getElementById("txtPassword"); // Mapeado al select de carrera
const modalLogin = document.getElementById("modalLogin");
const headerSub = document.querySelector("header h2");        // Captura el subtítulo del header

if (btnIniciarSesion) {
    btnIniciarSesion.onclick = function() {
        const nombreEstudiante = txtNombre.value.trim();
        const siglaCarrera = selectCarrera.value; // Obtiene "ING", "ARQ", "LIC", etc.

        if (nombreEstudiante === "") {
            alert("Por favor, ingresa tu nombre para continuar.");
            return;
        }

        if (typeof playSound === "function") playSound('click');

        // Crea el saludo dinámico: "Hola, ING Sandy" o la carrera elegida
        if (headerSub) {
            headerSub.innerHTML = `<i class="fas fa-user-graduate" style="color: #00e676; margin-right: 5px;"></i> ¡Hola, ${siglaCarrera} ${nombreEstudiante}! Bienvenido al laboratorio.`;
        }

        // Animación de éxito y cierre del modal
        btnIniciarSesion.innerHTML = "<i class='fas fa-spinner fa-spin'></i> Cargando Entorno...";
        btnIniciarSesion.style.background = "#10a360";

        setTimeout(() => {
            modalLogin.style.display = "none";
            // Restablece el texto del botón original para cuando se vuelva a abrir desde la personita
            btnIniciarSesion.innerHTML = "Ingresar al Simulador";
            btnIniciarSesion.style.background = "#2196f3";
        }, 1200);
    };
}

    // ====================================================================
    // LOGICA DEL ICONO DE INFORMACIÓN EN LA CABECERA (CORREGIDO)
    // ====================================================================
    const btnInfo = document.getElementById("btnInfo"); // Vinculado al elemento original del header
    const modalInfo = document.getElementById("modalInfo");
    const cerrarInfo = document.getElementById("cerrarInfo");

    if (btnInfo && modalInfo) {
        btnInfo.onclick = () => {
            playSound('click');
            modalInfo.style.display = "flex";
            // Forzar renderizado matemático al abrir la info
            if (window.MathJax) {
                MathJax.typesetPromise();
            }
        };
    }

    if (cerrarInfo && modalInfo) {
        cerrarInfo.onclick = () => {
            modalInfo.style.display = "none";
        };
    }

    // Escucha de clicks externos general para todos los modales (Excepto modalLogin)
    window.addEventListener("click", (e) => {
        if (e.target == modalCopaInt) {
            modalCopaInt.style.display = "none";
            if (feedbackReto) feedbackReto.className = "feedback-oculto";
        }
        if (e.target == modalConfig) modalConfig.style.display = "none";
        if (e.target == modalInfo) modalInfo.style.display = "none";
    });
});

function generarNuevoReto() {
    const respuestaUsuario = document.getElementById("respuestaUsuario");
    const feedbackReto = document.getElementById("feedbackReto");
    const textoReto = document.getElementById("textoReto");
    const unidadReto = document.getElementById("unidadReto");

    if (respuestaUsuario) respuestaUsuario.value = "";
    if (feedbackReto) feedbackReto.className = "feedback-oculto";
    
    tipoRetoActual = Math.floor(Math.random() * 2);

    if (tipoRetoActual === 0) {
        let muAleatorio = (Math.random() * (0.65 - 0.15) + 0.15).toFixed(2);
        if (unidadReto) unidadReto.innerText = "°";
        if (textoReto) {
            textoReto.innerHTML = `Un objeto se encuentra sobre una superficie con un coeficiente de fricción estática <b>μ = ${muAleatorio}</b>.<br><br>¿A qué <b>Ángulo (°)</b> empezará a deslizarse el objeto exactamente? (Usa 2 decimales).`;
        }
        respuestaCorrectaReto = Math.atan(parseFloat(muAleatorio)) * (180 / Math.PI);
    } else {
        let masaAleatoria = Math.floor(Math.random() * (100 - 10) + 10); 
        let anguloAleatorio = Math.floor(Math.random() * (45 - 15) + 15); 
        if (unidadReto) unidadReto.innerText = "N";
        if (textoReto) {
            textoReto.innerHTML = `Un cuerpo de masa <b>m = ${masaAleatoria} kg</b> está en una rampa inclinada a <b>${anguloAleatorio}°</b> en la Tierra (g = 9.81 m/s²).<br><br>¿Cuánto vale la componente de la <b>Fuerza Paralela (Fp)</b> que empuja al objeto rampa abajo? (Usa 1 decimal).`;
        }
        let rad = anguloAleatorio * (Math.PI / 180);
        respuestaCorrectaReto = masaAleatoria * 9.81 * Math.sin(rad);
    }
}

// ====================================================================
// CONTROL DE RETOS (CORREGIDO Y DENTRO DE DOMCONTENTLOADED)
// ====================================================================
const btnVerificarReto = document.getElementById("btnVerificarReto");
if (btnVerificarReto) {
    btnVerificarReto.onclick = () => {
        const respuestaUsuario = document.getElementById("respuestaUsuario");
        const feedbackReto = document.getElementById("feedbackReto");
        const puntosActualesTxt = document.getElementById("puntosActuales");
        const unidadReto = document.getElementById("unidadReto");
        const historialRetos = document.getElementById("historialRetos"); 

        let valorUser = parseFloat(respuestaUsuario.value);
        if (!feedbackReto || !respuestaUsuario || !puntosActualesTxt || !unidadReto || !historialRetos) return;

        if (isNaN(valorUser)) {
            feedbackReto.innerText = "⚠️ Por favor, escribe un número antes de verificar.";
            feedbackReto.className = "incorrecto"; 
            return;
        }

        // Tolerancia corregida: 0.5 grados para el ángulo evita frustraciones por redondeo matemático
        let tolerancia = (tipoRetoActual === 0) ? 0.50 : 0.5; 
        let diferencia = Math.abs(valorUser - respuestaCorrectaReto);
        let nombreRetoCorto = (tipoRetoActual === 0) ? "Ángulo Crítico" : "Fuerza Paralela (Fp)";
        
        const vacio = historialRetos.querySelector(".historial-vacio");
        if (vacio) vacio.remove();

        const nuevoLog = document.createElement("div");

        if (diferencia <= tolerancia) {
            puntos += 10;
            puntosActualesTxt.innerText = puntos;
            feedbackReto.innerText = `🎉 ¡CORRECTO! La respuesta exacta era ${respuestaCorrectaReto.toFixed(tipoRetoActual === 0 ? 2 : 1)}${unidadReto.innerText}. ¡Sumas +10 puntos!`;
            feedbackReto.className = "correcto";
            
            nuevoLog.className = "item-historial log-correcto";
            nuevoLog.innerHTML = `🟢 ${nombreRetoCorto} <span>Tu valor: ${valorUser}${unidadReto.innerText} (¡Éxito!)</span>`;
            historialRetos.appendChild(nuevoLog);

            setTimeout(generarNuevoReto, 2500);
        } else {
            feedbackReto.innerText = `❌ Incorrecto. Vuelve a calcular. ¡Inténtalo de nuevo!`;
            feedbackReto.className = "incorrecto";

            nuevoLog.className = "item-historial log-incorrecto";
            nuevoLog.innerHTML = `🔴 ${nombreRetoCorto} <span>Tu valor: ${valorUser}${unidadReto.innerText} (Fallido)</span>`;
            historialRetos.appendChild(nuevoLog);
        }

        historialRetos.scrollTop = historialRetos.scrollHeight;
    };
}