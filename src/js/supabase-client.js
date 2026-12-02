/*
  SUPABASE CLIENT
  ===============
  Conexão com o Supabase (substituto do Firebase).

  COMO CONFIGURAR:
  1. Crie uma conta grátis em https://supabase.com
  2. Crie um novo projeto
  3. Vá em Settings > API
  4. Copie a URL e a chave anon (pública)
  5. Cole abaixo
*/

const SUPABASE_URL = "https://SEU-PROJETO.supabase.co";
const SUPABASE_KEY = "SUA-CHAVE-ANON-PUBLICA";

// CDN do Supabase (carrega automaticamente)
const _sbScript = document.createElement("script");
_sbScript.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
document.head.appendChild(_sbScript);

let supabase = null;

_sbScript.onload = () => {
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  console.log("Supabase conectado!");
  document.dispatchEvent(new Event("supabase-pronto"));
};

_sbScript.onerror = () => {
  console.warn("Supabase offline — rodando em modo local");
  document.dispatchEvent(new Event("supabase-pronto"));
};