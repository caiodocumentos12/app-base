/*
  APP.JS — Lógica principal
  ==========================
  Controla navegação, login, páginas e interações.
  Este é o arquivo que você mais vai editar.
*/

// ========== ESTADO ==========
const APP = {
  usuario: null,
  pagina: "inicio",
  dados: [],
};

// ========== INICIALIZAR ==========
document.addEventListener("supabase-pronto", async () => {
  try {
    APP.usuario = await DB.usuarioAtual();
    if (APP.usuario) {
      await carregarApp();
    }
  } catch (e) {
    console.log("Sem sessão anterior");
  }
});

// ========== LOGIN ==========
document.getElementById("btnEntrar").onclick = async () => {
  const email = document.getElementById("loginEmail").value.trim();
  const senha = document.getElementById("loginSenha").value;
  const erro = document.getElementById("loginErro");
  if (!email || !senha) { erro.textContent = "Preencha todos os campos"; return; }
  try {
    erro.textContent = "";
    APP.usuario = await DB.entrar(email, senha);
    await carregarApp();
  } catch (e) {
    erro.textContent = e.message;
  }
};

document.getElementById("btnCadastrar").onclick = async () => {
  const email = document.getElementById("loginEmail").value.trim();
  const senha = document.getElementById("loginSenha").value;
  const erro = document.getElementById("loginErro");
  if (!email || !senha) { erro.textContent = "Preencha todos os campos"; return; }
  if (senha.length < 6) { erro.textContent = "Senha deve ter pelo menos 6 caracteres"; return; }
  try {
    erro.textContent = "";
    APP.usuario = await DB.cadastrar(email, senha, email.split("@")[0]);
    toast("Conta criada com sucesso!");
    await carregarApp();
  } catch (e) {
    erro.textContent = e.message;
  }
};

// ========== CARREGAR APP ==========
async function carregarApp() {
  document.getElementById("telaLogin").classList.remove("ativa");
  document.getElementById("telaApp").classList.add("ativa");

  const nome = APP.usuario.user_metadata?.nome || APP.usuario.nome || APP.usuario.email.split("@")[0];
  document.getElementById("menuNome").textContent = nome;
  document.getElementById("menuEmail").textContent = APP.usuario.email;

  // Carregar dados iniciais
  try {
    APP.dados = await DB.listar("registros", { user_id: APP.usuario.id });
  } catch (e) {
    APP.dados = [];
  }

  renderPagina();
}

// ========== NAVEGAÇÃO ==========
function navegar(pagina) {
  APP.pagina = pagina;
  document.getElementById("tituloTela").textContent =
    pagina === "inicio" ? "Início" :
    pagina === "dados" ? "Meus Dados" :
    pagina === "config" ? "Configurações" : pagina;

  // Atualizar tabs e menu
  document.querySelectorAll(".tab, .menu-lateral li[data-pagina]").forEach(el => {
    el.classList.toggle("ativo", el.dataset.pagina === pagina);
  });

  fecharMenu();
  renderPagina();
}

// ========== RENDERIZAR PÁGINAS ==========
function renderPagina() {
  const el = document.getElementById("conteudo");

  switch (APP.pagina) {
    case "inicio":
      el.innerHTML = paginaInicio();
      break;
    case "dados":
      el.innerHTML = paginaDados();
      break;
    case "config":
      el.innerHTML = paginaConfig();
      break;
    default:
      el.innerHTML = `<div class="vazio"><span>🔍</span><p>Página não encontrada</p></div>`;
  }

  el.classList.remove("fade-in");
  void el.offsetWidth;
  el.classList.add("fade-in");
}

// ========== PÁGINA: INÍCIO ==========
function paginaInicio() {
  const nome = APP.usuario.user_metadata?.nome || APP.usuario.nome || "Usuário";
  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";

  return `
    <div class="card">
      <h3>${saudacao}, ${nome}! 👋</h3>
      <p>Bem-vindo ao seu app. Use o menu para navegar.</p>
    </div>

    <div class="card">
      <h3>📊 Resumo</h3>
      <div class="card-row">
        <div class="card-icon">📋</div>
        <div class="card-info">
          <strong>Total de registros</strong>
          <small>Seus dados salvos</small>
        </div>
        <div class="card-valor">${APP.dados.length}</div>
      </div>
    </div>

    <button class="btn primario" onclick="novoRegistro()">+ Novo Registro</button>

    ${APP.dados.length === 0 ? `
      <div class="vazio">
        <span>📝</span>
        <p>Nenhum registro ainda.<br>Toque no botão acima para começar!</p>
      </div>
    ` : `
      <div style="margin-top:1em">
        ${APP.dados.slice(0, 10).map(r => `
          <div class="card">
            <div class="card-row">
              <div class="card-info">
                <strong>${esc(r.titulo || "Sem título")}</strong>
                <small>${r.created_at ? new Date(r.created_at).toLocaleDateString("pt-BR") : ""} · ${esc(r.descricao || "")}</small>
              </div>
              <button class="btn-peq" style="background:var(--erro);color:#fff" onclick="deletarRegistro('${r.id}')">🗑</button>
            </div>
          </div>
        `).join("")}
      </div>
    `}
  `;
}

// ========== PÁGINA: MEUS DADOS ==========
function paginaDados() {
  if (APP.dados.length === 0) {
    return `<div class="vazio"><span>📋</span><p>Nenhum dado ainda</p></div>`;
  }

  return `
    <div class="tabela-scroll">
      <table>
        <thead><tr><th>Data</th><th>Título</th><th>Descrição</th><th></th></tr></thead>
        <tbody>
          ${APP.dados.map(r => `
            <tr>
              <td>${r.created_at ? new Date(r.created_at).toLocaleDateString("pt-BR") : "—"}</td>
              <td><b>${esc(r.titulo || "—")}</b></td>
              <td>${esc(r.descricao || "—")}</td>
              <td><button class="btn-peq" style="background:var(--erro);color:#fff" onclick="deletarRegistro('${r.id}')">🗑</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

// ========== PÁGINA: CONFIGURAÇÕES ==========
function paginaConfig() {
  return `
    <div class="card">
      <h3>👤 Minha Conta</h3>
      <div class="card-row">
        <div class="card-info">
          <strong>E-mail</strong>
          <small>${esc(APP.usuario.email)}</small>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>📱 Sobre o App</h3>
      <div class="card-row">
        <div class="card-info">
          <strong>Versão</strong>
          <small>1.0.0</small>
        </div>
      </div>
      <div class="card-row">
        <div class="card-info">
          <strong>Modo</strong>
          <small>${supabase ? "Online (Supabase)" : "Offline (Local)"}</small>
        </div>
      </div>
    </div>

    <button class="btn secundario" onclick="fazerLogout()" style="margin-top:1em;border-color:var(--erro);color:var(--erro)">🚪 Sair da conta</button>
  `;
}

// ========== AÇÕES ==========
async function novoRegistro() {
  const titulo = prompt("Título do registro:");
  if (!titulo) return;
  const descricao = prompt("Descrição (opcional):") || "";

  try {
    const reg = await DB.inserir("registros", {
      titulo, descricao,
      user_id: APP.usuario.id
    });
    APP.dados.unshift(reg);
    toast("Registro salvo!");
    renderPagina();
  } catch (e) {
    toast("Erro: " + e.message);
  }
}

async function deletarRegistro(id) {
  if (!confirm("Excluir este registro?")) return;
  try {
    await DB.deletar("registros", id);
    APP.dados = APP.dados.filter(x => x.id !== id);
    toast("Excluído!");
    renderPagina();
  } catch (e) {
    toast("Erro: " + e.message);
  }
}

async function fazerLogout() {
  await DB.sair();
  APP.usuario = null;
  APP.dados = [];
  document.getElementById("telaApp").classList.remove("ativa");
  document.getElementById("telaLogin").classList.add("ativa");
  document.getElementById("loginEmail").value = "";
  document.getElementById("loginSenha").value = "";
}

// ========== MENU LATERAL ==========
function abrirMenu() {
  document.getElementById("menuLateral").classList.add("aberto");
  document.getElementById("menuOverlay").classList.add("vis");
}

function fecharMenu() {
  document.getElementById("menuLateral").classList.remove("aberto");
  document.getElementById("menuOverlay").classList.remove("vis");
}

document.getElementById("btnMenu").onclick = abrirMenu;
document.getElementById("menuOverlay").onclick = fecharMenu;
document.getElementById("btnSair").onclick = fazerLogout;

document.querySelectorAll("[data-pagina]").forEach(el => {
  el.onclick = () => navegar(el.dataset.pagina);
});

// ========== UTILIDADES ==========
function esc(s) { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

function toast(msg, ms = 2500) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("vis");
  clearTimeout(t._tid);
  t._tid = setTimeout(() => t.classList.remove("vis"), ms);
}

// PWA — Service Worker
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}