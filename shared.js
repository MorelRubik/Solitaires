(() => {
  const APP_VERSION = "1.18.2";

  const SUIT_META = {
    spades:   { symbol: "♠", color: "black" },
    hearts:   { symbol: "♥", color: "red" },
    diamonds: { symbol: "♦", color: "red" },
    clubs:    { symbol: "♣", color: "black" },
  };

  const RANK_LABELS = {
    1: "A", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7",
    8: "8", 9: "9", 10: "10", 11: "J", 12: "Q", 13: "K"
  };

  let audioCtx = null;
  let toastTimer = null;
  let confettiFrame = null;
  let confettiParticles = [];

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function createSfx(isEnabled) {
    function ensureAudio() {
      if (!isEnabled()) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playTone(freq, duration, type = "triangle", gainVal = 0.06, delay = 0) {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(gainVal, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    return {
      move() { playTone(310, 0.06, "triangle", 0.05); },
      deal() {
        for (let i = 0; i < 4; i++) {
          playTone(220 + i * 28, 0.04, "sine", 0.035, i * 0.04);
        }
      },
      error() { playTone(150, 0.11, "sawtooth", 0.035); },
      complete() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          playTone(f, 0.24, "triangle", 0.065, i * 0.075);
        });
      },
      win() {
        [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, i) => {
          playTone(f, 0.3, "triangle", 0.07, i * 0.095);
        });
      },
    };
  }

  function createCardElement(card, opts = {}) {
    const div = document.createElement("div");
    div.className = "card";
    if (!card.faceUp) {
      div.classList.add("face-down");
      return div;
    }

    const meta = SUIT_META[card.suit];
    const label = RANK_LABELS[card.rank];
    const isRoyal = card.rank >= 11;
    div.classList.add("face-up", meta.color);
    if (opts.movable) div.classList.add("movable");
    else if (opts.locked) div.classList.add("locked");

    div.innerHTML = `
      <div class="card-corner">
        <span>${label}</span>
        <span class="suit-sm">${meta.symbol}</span>
      </div>
      <div class="card-center ${isRoyal ? "royal" : ""}">
        ${isRoyal ? `<span class="royal-letter">${label}</span>` : ""}
        <span class="suit-lg">${meta.symbol}</span>
      </div>
      <div class="card-corner bottom">
        <span>${label}</span>
        <span class="suit-sm">${meta.symbol}</span>
      </div>
    `;
    return div;
  }

  function showToast(el, msg, ms = 2000) {
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), ms);
  }

  function updateLayoutSizes(cols = 10, maxW = 1220) {
    const w = Math.min(window.innerWidth - 36, maxW);
    const gap = w < 700 ? 5 : 10;
    const cardW = Math.max(46, Math.min(110, Math.floor((w - gap * (cols - 1)) / cols)));
    const cardH = Math.round(cardW * 1.38);
    document.documentElement.style.setProperty("--gap", `${gap}px`);
    document.documentElement.style.setProperty("--card-w", `${cardW}px`);
    document.documentElement.style.setProperty("--card-h", `${cardH}px`);
  }

  function startConfetti(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#e8c36b", "#51cf66", "#ff6b6b", "#4dabf7", "#fff3bf", "#f783ac"];
    confettiParticles = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      r: 4 + Math.random() * 6,
      vx: -2 + Math.random() * 4,
      vy: 2.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vrot: -0.1 + Math.random() * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of confettiParticles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        ctx.restore();
      }
      confettiFrame = requestAnimationFrame(tick);
    }
    tick();
  }

  function stopConfetti(canvas) {
    if (confettiFrame) cancelAnimationFrame(confettiFrame);
    confettiFrame = null;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function resizeConfetti(canvas) {
    if (confettiFrame && canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  }

  // Global Zoom Control (shared across menu and all games)
  const ZOOM_KEY = "giochi_global_zoom_v1";
  const ZOOM_MIN = 70;
  const ZOOM_MAX = 140;
  const ZOOM_STEP = 5;

  function clampZoom(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 100;
    return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(n / ZOOM_STEP) * ZOOM_STEP));
  }

  function applyGlobalZoom(percent) {
    const p = clampZoom(percent);
    const scale = p / 100;
    const menu = document.querySelector(".menu-page");
    const boardWrap = document.querySelector(".table-wrap .board-wrap");
    const spiderBoard = document.querySelector(".table-wrap .board");
    const app = document.querySelector(".app");

    // Reset any legacy zoom on .app
    if (app) {
      app.style.zoom = "";
      app.style.width = "";
      app.style.height = "";
    }

    if (boardWrap) {
      boardWrap.style.transform = scale === 1 ? "" : `scale(${scale})`;
      boardWrap.style.transformOrigin = "center center";
    } else if (spiderBoard) {
      spiderBoard.style.transform = scale === 1 ? "" : `scale(${scale})`;
      spiderBoard.style.transformOrigin = "top center";
    } else if (menu) {
      menu.style.zoom = scale === 1 ? "" : String(scale);
    }

    const slider = document.getElementById("globalZoomSlider");
    const valBtn = document.getElementById("globalZoomVal");
    if (slider) slider.value = String(p);
    if (valBtn) valBtn.textContent = `${p}%`;
    return p;
  }

  function initGlobalZoom() {
    if (document.getElementById("globalZoomControl")) return;
    const initial = clampZoom(loadJson(ZOOM_KEY, 100));

    const wrap = document.createElement("div");
    wrap.id = "globalZoomControl";
    wrap.className = "global-zoom";
    wrap.title = "Zoom globale (clicca la percentuale per reset a 100%)";
    wrap.innerHTML = `
      <span class="global-zoom-icon" aria-hidden="true">🔍</span>
      <input id="globalZoomSlider" type="range" min="${ZOOM_MIN}" max="${ZOOM_MAX}" step="${ZOOM_STEP}" value="${initial}" aria-label="Zoom globale" />
      <button id="globalZoomVal" type="button" class="global-zoom-val" title="Reset zoom 100%">${initial}%</button>
    `;
    document.body.appendChild(wrap);

    const slider = wrap.querySelector("#globalZoomSlider");
    const valBtn = wrap.querySelector("#globalZoomVal");

    slider.addEventListener("input", () => {
      const p = applyGlobalZoom(slider.value);
      saveJson(ZOOM_KEY, p);
    });

    valBtn.addEventListener("click", () => {
      const p = applyGlobalZoom(100);
      saveJson(ZOOM_KEY, p);
    });

    window.addEventListener("storage", (e) => {
      if (e.key === ZOOM_KEY) {
        applyGlobalZoom(loadJson(ZOOM_KEY, 100));
      }
    });

    applyGlobalZoom(initial);
  }

  // Shared Game Instructions Modal
  const GAME_HELP = {
    spider: {
      icon: "♠",
      title: "Spider",
      goal: "Componi 8 sequenze complete dello stesso seme da K ad A per svuotare tutte le 10 colonne.",
      rules: [
        "Si gioca con 2 mazzi (104 carte) in modalità 1, 2 o 4 semi.",
        "Puoi appoggiare una carta su un'altra di valore immediatamente superiore (anche di seme diverso).",
        "Puoi trascinare insieme un gruppo di carte solo se è in scala decrescente e dello stesso seme.",
        "Una sequenza completa K → A dello stesso seme viene rimossa automaticamente.",
        "Il mazzo in basso distribuisce 1 carta su ogni colonna (servono tutte le colonne occupate).",
      ],
      controls: [
        "Trascina una carta o una sequenza valida su un'altra colonna.",
        "Tocca una carta scoperta per spostarla automaticamente se c'è una mossa valida.",
        "Tastiera: <kbd>Z</kbd> annulla, <kbd>H</kbd> aiuto, <kbd>N</kbd> nuova partita.",
      ],
    },
    klondike: {
      icon: "♥",
      title: "Klondike",
      goal: "Porta tutte le 52 carte nelle 4 basi per seme in ordine crescente, dall'Asso (A) al Re (K).",
      rules: [
        "Sulle 7 colonne impila in ordine decrescente alternando colore (rosso su nero, nero su rosso).",
        "Nelle colonne vuote puoi mettere solo un Re (K) o una sequenza che inizia con un Re.",
        "Nelle 4 basi impila carte dello stesso seme partendo dall'Asso.",
        "Puoi pescare 1 o 3 carte dal mazzo in base alla modalità scelta in alto.",
      ],
      controls: [
        "Trascina carte o sequenze tra colonne, mazzo e basi.",
        "Tocca una carta per inviarla rapidamente in una mossa valida.",
        "Quando tutte le carte sono scoperte puoi usare <strong>Completa</strong>.",
        "Tastiera: <kbd>Z</kbd> annulla, <kbd>H</kbd> aiuto, <kbd>N</kbd> nuova partita.",
      ],
    },
    freecell: {
      icon: "♦",
      title: "FreeCell",
      goal: "Sposta tutte le 52 carte (tutte scoperte fin dall'inizio) nelle 4 basi per seme da A a K.",
      rules: [
        "Hai 4 celle libere in alto a sinistra: ognuna può contenere al massimo 1 carta temporanea.",
        "Sulle 8 colonne impila in ordine decrescente alternando colore (rosso/nero).",
        "In una colonna vuota puoi mettere qualsiasi carta o sequenza consentita dalla capacità.",
        "La <strong>Cap.</strong> indicata in alto mostra quante carte in sequenza puoi spostare insieme.",
      ],
      controls: [
        "Trascina una carta o una sequenza valida verso colonne, celle libere o basi.",
        "Tocca una carta scoperta per spostarla automaticamente.",
        "Tastiera: <kbd>Z</kbd> annulla, <kbd>H</kbd> aiuto, <kbd>N</kbd> nuova partita.",
      ],
    },
    pyramid: {
      icon: "▲",
      title: "Pyramid",
      goal: "Elimina tutte le 28 carte della piramide formando coppie la cui somma fa 13.",
      rules: [
        "Valori: A = 1, 2–10 = valore numerico, J = 11, Q = 12, K = 13.",
        "Il Re (K) vale 13 da solo: basta toccarlo per rimuoverlo.",
        "Puoi abbinare solo carte libere (non coperte da altre carte della piramide) o la carta in cima agli scarti.",
        "Scegli quanti giri del mazzo consentire: 1 giro, 3 giri o infiniti (∞).",
      ],
      controls: [
        "Tocca una carta per selezionarla e poi tocca la carta che somma 13 (o tocca direttamente un K).",
        "Tocca il mazzo per girare una nuova carta negli scarti.",
        "Tastiera: <kbd>Z</kbd> annulla, <kbd>H</kbd> aiuto, <kbd>N</kbd> nuova partita.",
      ],
    },
    hearts: {
      icon: "♥",
      title: "Hearts",
      goal: "Evita di raccogliere carte di Cuori e la Regina di Picche (Q♠). Vince chi ha meno punti quando qualcuno raggiunge 100.",
      rules: [
        "Ogni Cuore (♥) vale 1 punto penalità; la Regina di Picche (Q♠) vale 13 punti.",
        "A inizio mano (tranne ogni quarta mano) passi 3 carte a un avversario nella direzione indicata.",
        "La prima presa inizia sempre con il 2 di Fiori (2♣); devi rispondere al seme se ce l'hai.",
        "Non puoi aprire con i Cuori finché qualcuno non ne ha già giocati (cuori rotti).",
        "<strong>Cappotto</strong>: chi prende tutti i 13 Cuori e la Q♠ fa 0 punti e assegna 26 punti a ciascun altro giocatore.",
      ],
      controls: [
        "Fase di passaggio: tocca 3 carte e conferma il passaggio.",
        "Fase di gioco: tocca una carta evidenziata per giocarla nella presa.",
        "Usa <strong>Punti</strong> in alto per vedere il punteggio delle mani.",
      ],
    },
    "prato-fiorito": {
      icon: "🌸",
      title: "Prato Fiorito",
      goal: "Scopri tutte le caselle libere senza toccare i fiori nascosti.",
      rules: [
        "Ogni numero indica quanti fiori ci sono nelle 8 caselle adiacenti.",
        "Il primo tocco è sempre sicuro.",
        "Segna le caselle sospette con una bandiera (🚩) per non aprirle per sbaglio.",
        "Scegli tra difficoltà Facile, Medio e Difficile.",
      ],
      controls: [
        "Tocca una casella per scoprirla.",
        "Su touch/iPad attiva <strong>Bandiera</strong> in alto per mettere o togliere bandiere.",
        "Su mouse puoi usare tasto destro per la bandiera.",
        "Tastiera: <kbd>F</kbd> modalità bandiera, <kbd>N</kbd> nuova partita.",
      ],
    },
    2048: {
      icon: "2048",
      title: "2048",
      goal: "Scorri le tessere per unire quelle uguali e raggiungere la tessera 2048 (o continuare oltre per il record).",
      rules: [
        "Ad ogni mossa tutte le tessere scivolano fino al bordo nella direzione scelta.",
        "Due tessere con lo stesso numero che si toccano si fondono nella loro somma (es. 2+2 = 4).",
        "Dopo ogni mossa compare una nuova tessera (2 o 4) in una cella vuota.",
        "La partita termina quando non ci sono più mosse valide.",
      ],
      controls: [
        "Su touch/iPad: fai swipe su, giù, sinistra o destra sulla griglia.",
        "Tastiera: <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> o <kbd>WASD</kbd>, <kbd>Z</kbd> annulla, <kbd>N</kbd> nuova partita.",
      ],
    },
    sudoku: {
      icon: "9×9",
      title: "Sudoku",
      goal: "Riempi la griglia 9×9 con le cifre da 1 a 9 senza ripetizioni.",
      rules: [
        "Ogni riga deve contenere i numeri da 1 a 9 senza duplicati.",
        "Ogni colonna deve contenere i numeri da 1 a 9 senza duplicati.",
        "Ogni riquadro 3×3 deve contenere i numeri da 1 a 9 senza duplicati.",
        "Le cifre fisse iniziali non possono essere modificate.",
      ],
      controls: [
        "Tocca una cella e poi scegli un numero dal tastierino.",
        "Attiva le <strong>Note</strong> per appuntare i candidati possibili nella cella.",
        "Tastiera: cifre <kbd>1–9</kbd>, <kbd>Canc</kbd> cancella, <kbd>Z</kbd> annulla, <kbd>H</kbd> aiuto, <kbd>N</kbd> nuova partita.",
      ],
    },
    memory: {
      icon: "★",
      title: "Memory",
      goal: "Trova tutte le coppie uguali nel minor numero di mosse e tempo possibile.",
      rules: [
        "Ad ogni turno gira 2 tessere coperte.",
        "Se sono uguali restano scoperte; altrimenti si rigirano coperte.",
        "Scegli tra Facile, Medio e Difficile per cambiare il numero di coppie.",
      ],
      controls: [
        "Tocca le tessere coperte per girarle.",
        "Tastiera: <kbd>N</kbd> nuova partita.",
      ],
    },
    blocchi: {
      icon: "◆",
      title: "Blocchi",
      goal: "Ruota e incastra i blocchi per completare righe orizzontali piene e fare più punti possibile.",
      rules: [
        "Ogni riga piena viene eliminata; più righe insieme (fino a 4 = Quadrupla) danno molti più punti.",
        "Ogni 10 righe il livello aumenta e i blocchi scendono più velocemente.",
        "Puoi mettere un blocco in <strong>Riserva</strong> una volta per turno.",
        "Modalità iniziali: <strong>Facile</strong> (L1), <strong>Medio</strong> (L5), <strong>Difficile</strong> (L9).",
      ],
      controls: [
        "Touch/iPad: usa i pulsanti in basso oppure fai swipe per muovere, tap per ruotare e swipe rapido giù per la caduta.",
        "Tocca il riquadro <strong>Riserva</strong> per scambiare il blocco attivo.",
        "Tastiera: <kbd>←</kbd> <kbd>→</kbd> <kbd>↓</kbd> o <kbd>WASD</kbd>, <kbd>↑</kbd>/<kbd>X</kbd> ruota, <kbd>Z</kbd> ruota opposto, <kbd>Spazio</kbd> caduta rapida, <kbd>C</kbd> riserva, <kbd>P</kbd> pausa, <kbd>N</kbd> nuova partita.",
      ],
    },
    gemme: {
      icon: "◆",
      title: "Gemme",
      goal: "Allinea 3 o più gemme uguali per fare il punteggio più alto.",
      rules: [
        "Scambia 2 gemme vicine per creare una fila orizzontale o verticale di 3+ gemme uguali.",
        "Le gemme eliminate spariscono, quelle sopra scendono per gravità e nuove gemme compaiono in alto.",
        "Combinazioni da 4+ gemme e reazioni a catena (cascade) assegnano molti più punti.",
        "Dopo 5 secondi senza mosse, due gemme da scambiare vengono evidenziate con un'animazione.",
        "Se non ci sono mosse possibili, la griglia viene rimescolata automaticamente.",
        "Modalità: <strong>Tempo</strong> (default, 2:00 dalla prima mossa) e <strong>30 Mosse</strong>. Ogni modalità ha il suo record.",
      ],
      controls: [
        "Tocca una gemma e poi una vicina, oppure trascina nella direzione desiderata.",
        "Scegli in alto tra <strong>Tempo</strong> e <strong>30 Mosse</strong>.",
        "Tastiera: <kbd>H</kbd> suggerimento, <kbd>N</kbd> nuova partita.",
      ],
    },
    dama: {
      icon: "◎",
      title: "Dama Italiana",
      goal: "Cattura o blocca tutte le pedine avversarie per vincere la partita.",
      rules: [
        "Si gioca sulle 32 caselle scure della damiera 8×8; muovono per primi i Bianchi.",
        "La pedina muove e mangia solo in avanti in diagonale e non può mangiare una dama.",
        "La dama (ottenuta sull'ultima riga) muove e mangia in tutte le 4 direzioni.",
        "Vige la presa obbligatoria e la regola della maggioranza: devi scegliere la presa con più pezzi (a parità, con la dama e poi con più dame catturate).",
        "Se una pedina arriva in fondo durante una presa, diventa dama e il turno termina.",
      ],
      controls: [
        "Tocca una pedina e poi la casella evidenziata, oppure trascinala.",
        "Modalità disponibili: <strong>Facile</strong>, <strong>Medio</strong>, <strong>Difficile</strong> (vs CPU) e <strong>2G</strong> locale.",
        "Tastiera: <kbd>Z</kbd> annulla, <kbd>H</kbd> aiuto, <kbd>N</kbd> nuova partita.",
      ],
    },
    scacchi: {
      icon: "♞",
      title: "Scacchi",
      goal: "Dai scacco matto al Re avversario.",
      rules: [
        "Regole complete: arrocco, presa en passant, promozione del pedone, scacco, matto, stallo, patta (50 mosse / tripla ripetizione / materiale insufficiente).",
        "Modalità AI: <strong>Facile</strong>, <strong>Medio</strong>, <strong>Difficile</strong>, <strong>Esperto</strong> (giochi con il Bianco).",
        "Modalità <strong>2G</strong>: partita locale in due sullo stesso dispositivo.",
      ],
      controls: [
        "Tocca un pezzo per vedere le mosse legali e poi tocca la casella di arrivo, oppure trascina il pezzo.",
        "Usa <strong>↺</strong> per annullare e <strong>⇅</strong> per girare la scacchiera.",
        "Tastiera: <kbd>Z</kbd> annulla, <kbd>F</kbd> gira scacchiera, <kbd>N</kbd> nuova partita.",
      ],
    },
  };

  function getCurrentGameKey() {
    const match = window.location.pathname.match(/\/giochi\/([^/]+)\.html$/i);
    return match ? match[1].toLowerCase() : null;
  }

  let helpBackdrop = null;
  let helpKeyListenerBound = false;

  function ensureHelpModal() {
    if (helpBackdrop) return helpBackdrop;
    const backdrop = document.createElement("div");
    backdrop.id = "helpModal";
    backdrop.className = "help-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "helpModalTitle");
    backdrop.innerHTML = `
      <div class="help-modal">
        <div class="help-header">
          <h2 class="help-title" id="helpModalTitle">
            <span class="help-title-text"></span>
          </h2>
          <button type="button" class="help-close" aria-label="Chiudi">×</button>
        </div>
        <div class="help-body">
          <h3>Obiettivo</h3>
          <p class="help-goal"></p>
          <h3>Regole</h3>
          <ul class="help-rules"></ul>
          <h3>Controlli</h3>
          <ul class="help-controls"></ul>
        </div>
        <div class="help-footer">
          <button type="button" class="help-ok">Ho capito</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const close = () => backdrop.classList.remove("open");
    backdrop.querySelector(".help-close").addEventListener("click", close);
    backdrop.querySelector(".help-ok").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    if (!helpKeyListenerBound) {
      helpKeyListenerBound = true;
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && backdrop.classList.contains("open")) {
          e.preventDefault();
          close();
        }
      });
    }
    helpBackdrop = backdrop;
    return backdrop;
  }

  function openHelp(key) {
    const info = key ? GAME_HELP[String(key).toLowerCase()] : null;
    if (!info) return;
    const backdrop = ensureHelpModal();
    backdrop.querySelector(".help-title-text").textContent = `Come si gioca: ${info.title}`;
    backdrop.querySelector(".help-goal").textContent = info.goal;
    backdrop.querySelector(".help-rules").innerHTML = info.rules.map((r) => `<li>${r}</li>`).join("");
    backdrop.querySelector(".help-controls").innerHTML = info.controls.map((c) => `<li>${c}</li>`).join("");
    backdrop.classList.add("open");
  }

  function initGameHelp() {
    const key = getCurrentGameKey();
    const info = key ? GAME_HELP[key] : null;
    if (!info) return;

    const hudRight = document.querySelector(".hud .hud-right");
    if (!hudRight || document.getElementById("helpBtn")) return;

    const helpBtn = document.createElement("button");
    helpBtn.id = "helpBtn";
    helpBtn.type = "button";
    helpBtn.className = "btn btn-icon help-btn";
    helpBtn.title = "Istruzioni";
    helpBtn.setAttribute("aria-label", "Apri istruzioni");
    helpBtn.textContent = "?";

    const soundBtn = hudRight.querySelector("#soundBtn");
    if (soundBtn) hudRight.insertBefore(helpBtn, soundBtn);
    else hudRight.appendChild(helpBtn);

    helpBtn.addEventListener("click", () => openHelp(key));
  }

  function initSharedUi() {
    initGlobalZoom();
    initGameHelp();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSharedUi);
  } else {
    initSharedUi();
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const isSecure =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecure) return;
    const inSubdir = window.location.pathname.includes("/giochi/");
    const swPath = inSubdir ? "../sw.js" : "./sw.js";
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(swPath).catch(() => {});
    });
  }
  registerServiceWorker();

  window.Solitari = {
    VERSION: APP_VERSION,
    SUIT_META,
    RANK_LABELS,
    shuffle,
    formatTime,
    loadJson,
    saveJson,
    createSfx,
    createCardElement,
    showToast,
    updateLayoutSizes,
    startConfetti,
    stopConfetti,
    resizeConfetti,
    applyGlobalZoom,
    openHelp,
  };
})();
