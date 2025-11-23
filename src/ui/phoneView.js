import { state } from "../core/gameState.js";
import { getCurrentMessage, answerCurrentMessage } from "../core/engine.js";
import { renderFeedback } from "./feedbackView.js";
import { enableScanner } from "./scanner.js";

let $panelMain;
let $panelSide;
let keyboardBound = false;


export function renderPhone(panelMain, panelSide) {
  $panelMain = panelMain;
  $panelSide = panelSide;
  renderLayout();
  renderCurrentMessage();
  renderSideInfo();
}

function renderLayout() {
  $panelMain.innerHTML = `
    <div class="panel-title">Simulador de Vida Digital</div>
    <div class="panel-subtitle">Analise as notificações e diga se são golpes ou comunicações legítimas.</div>
    <div class="phone-shell">
      <div class="phone-notch"></div>
      <div class="phone-inner">
        <header class="phone-header">
          <div>
            <div class="phone-channel" id="phone-channel"></div>
            <div class="phone-sender" id="phone-sender"></div>
          </div>
          <div class="chip">
            <span id="phone-progress">0 / 0</span>
          </div>
        </header>
        <main class="phone-body">
          <div class="message-bubble">
            <p class="message-text" id="phone-message"></p>
          </div>
        </main>
        <footer class="phone-footer">
          <div class="phone-main-actions">
            <button id="btn-safe" class="btn btn-primary">Mensagem verdadeira</button>
            <button id="btn-fraud" class="btn btn-danger">É golpe</button>
          </div>
          <div class="phone-tools">
            <button id="btn-scanner" class="btn btn-ghost">Scanner de risco 🔎</button>
            <span class="text-muted">Use o scanner para destacar sinais suspeitos.</span>
          </div>
          <div id="feedback-area" aria-live="polite" aria-atomic="true"></div>
        </footer>
      </div>
    </div>
  `;

  $panelMain.querySelector("#btn-safe").onclick = () => handleAnswer(false);
$panelMain.querySelector("#btn-fraud").onclick = () => handleAnswer(true);

  $panelMain.querySelector("#btn-scanner").onclick = handleScanner;

  if (!keyboardBound) {
    document.addEventListener("keydown", handleKeydown);
    keyboardBound = true;
  }
}

function renderCurrentMessage() {
  const msg = getCurrentMessage();
  if (!msg) return;

  $panelMain.querySelector("#phone-channel").textContent =
    msg.channel.toUpperCase();
  $panelMain.querySelector("#phone-sender").textContent = msg.sender;
  const $msg = $panelMain.querySelector("#phone-message");
  $msg.textContent = msg.text;
  $msg.dataset.messageId = msg.id;

  const progress = `${state.currentIndex + 1} / ${state.deck.length}`;
  $panelMain.querySelector("#phone-progress").textContent = progress;

  // limpa feedback
  const $feedback = $panelMain.querySelector("#feedback-area");
  $feedback.innerHTML = "";
}

function renderSideInfo() {
  $panelSide.innerHTML = `
    <div class="panel-title">Telemetria em tempo real</div>
    <div class="panel-subtitle">Como está sua leitura de risco neste momento?</div>
    <div class="stats-row">
      <div class="stat-badge">
        <span>Score</span>
        <strong id="stat-score">${state.score}</strong>
      </div>
      <div class="stat-badge">
        <span>Combo</span>
        <strong id="stat-combo">${state.combo}x</strong>
      </div>
      <div class="stat-badge">
        <span>Mensagens</span>
        <strong>${state.deck.length}</strong>
      </div>
      <div class="stat-badge badge-phase">
        Fase: ${state.phase === "pretest" ? "Pré-teste" : "Campanha"}
      </div>
    </div>
    <p class="text-muted">
      Dica: não se deixe levar apenas pelo medo ou pela urgência da mensagem. Observe o domínio do link,
      o tipo de pedido e se faz sentido com a forma como seu banco se comunica com você.
    </p>
    <div id="side-extra"></div>
  `;
}

function handleKeydown(event) {
  // Controles de acessibilidade via teclado:
  // ← mensagem verdadeira | → é golpe | Espaço/Enter aciona o scanner
  if (event.key === "ArrowLeft") {
    handleAnswer(false);
  } else if (event.key === "ArrowRight") {
    handleAnswer(true);
  } else if (event.key === " " || event.key === "Enter") {
    const btnScan = $panelMain?.querySelector("#btn-scanner");
    if (btnScan) {
      event.preventDefault();
      btnScan.click();
    }
  }
}


function handleAnswer(userThinksIsFraud) {
  const result = answerCurrentMessage(userThinksIsFraud);
  if (!result) return;

  const $feedback = $panelMain.querySelector("#feedback-area");

  // ===== 1) Carrega efeitos sonoros =====
  const sfxSuccess = document.getElementById("sfx-success");
  const sfxError = document.getElementById("sfx-error");
  const sfxIa = document.getElementById("sfx-ia");

  // ===== 2) Feedback sonoro + vibração =====
  if (result.isCorrect) {
    sfxSuccess?.play();
    if (navigator.vibrate) navigator.vibrate([20, 20, 20]);
  } else {
    sfxError?.play();
    if (navigator.vibrate) navigator.vibrate([80, 120, 80]);
  }

  // ===== 3) Gera insight IA (local, sem API) =====
  const iaExplanation = generateIAInsight(result);

  const enhanced = {
    ...result,
    iaText: iaExplanation
  };

  // Renderiza feedback completo
  renderFeedback($feedback, enhanced);

  // Somzinho IA pulsante
  setTimeout(() => {
    sfxIa?.play();
  }, 350);

  // ===== 4) Atualiza stats laterais =====
  $panelSide.querySelector("#stat-score").textContent = state.score;
  $panelSide.querySelector("#stat-combo").textContent = `${state.combo}x`;

  // ===== 5) Delay estendido (3.5s) =====
  const msg = getCurrentMessage();
  if (msg) {
    setTimeout(() => {
      renderCurrentMessage();
    }, 3500);
  }
}


function handleScanner() {
  const msg = getCurrentMessage();
  if (!msg) return;
  enableScanner(msg);
}

function generateIAInsight(result) {
  const { msg, isCorrect } = result;

  let text = "";

  if (msg.isFraud) {
    text += "A IA detectou padrões típicos de engenharia social nesta mensagem. ";

    if (msg.tags.includes("fake_url"))
      text += "O link presente não segue o padrão oficial e indica redirecionamento suspeito. ";

    if (msg.tags.includes("urgency"))
      text += "A mensagem aplica gatilho psicológico de urgência para pressionar a ação. ";

    if (msg.tags.includes("data_request"))
      text += "Há solicitação de informação sensível, algo incomum em contatos legítimos. ";

    if (msg.tags.includes("reward"))
      text += "A promessa de recompensa é uma tática comum para gerar cliques impulsivos. ";
  } else {
    text +=
      "A IA identificou que o conteúdo e a estrutura seguem o padrão de comunicação institucional esperado. ";

    text +=
      "A redação não apresenta sinais de manipulação comportamental, e não solicita ações que violem protocolos de segurança. ";
  }

  text += isCorrect
    ? "Sua análise está alinhada com os indícios detectados pela IA."
    : "Sua análise diverge da IA; verifique os padrões identificados para melhorar sua leitura de risco.";

  return text;
}
