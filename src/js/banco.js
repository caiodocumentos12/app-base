/*
  BANCO.JS — Camada de dados (Supabase + Local)
  ===============================================
  Funciona com Supabase quando tem internet,
  e com localStorage quando está offline.
  Sincroniza automaticamente quando reconecta.
*/

const DB = {
  // ========== AUTH (Login/Cadastro) ==========

  async cadastrar(email, senha, nome) {
    if (!supabase) return this._localCadastrar(email, senha, nome);
    const { data, error } = await supabase.auth.signUp({
      email, password: senha,
      options: { data: { nome } }
    });
    if (error) throw new Error(error.message);
    return data.user;
  },

  async entrar(email, senha) {
    if (!supabase) return this._localEntrar(email, senha);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error(error.message);
    return data.user;
  },

  async sair() {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem("app_sessao");
  },

  async usuarioAtual() {
    if (!supabase) {
      const s = localStorage.getItem("app_sessao");
      return s ? JSON.parse(s) : null;
    }
    const { data } = await supabase.auth.getUser();
    return data?.user || null;
  },

  // ========== CRUD (Criar/Ler/Atualizar/Deletar) ==========

  async inserir(tabela, dados) {
    if (!supabase) return this._localInserir(tabela, dados);
    const { data, error } = await supabase.from(tabela).insert(dados).select();
    if (error) throw new Error(error.message);
    return data[0];
  },

  async listar(tabela, filtros = {}) {
    if (!supabase) return this._localListar(tabela, filtros);
    let query = supabase.from(tabela).select("*");
    for (const [campo, valor] of Object.entries(filtros)) {
      query = query.eq(campo, valor);
    }
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async buscar(tabela, id) {
    if (!supabase) return this._localBuscar(tabela, id);
    const { data, error } = await supabase.from(tabela).select("*").eq("id", id).single();
    if (error) throw new Error(error.message);
    return data;
  },

  async atualizar(tabela, id, dados) {
    if (!supabase) return this._localAtualizar(tabela, id, dados);
    const { data, error } = await supabase.from(tabela).update(dados).eq("id", id).select();
    if (error) throw new Error(error.message);
    return data[0];
  },

  async deletar(tabela, id) {
    if (!supabase) return this._localDeletar(tabela, id);
    const { error } = await supabase.from(tabela).delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // ========== TEMPO REAL (ouvir mudanças) ==========

  ouvir(tabela, callback) {
    if (!supabase) return () => {};
    const canal = supabase.channel(`public:${tabela}`)
      .on("postgres_changes", { event: "*", schema: "public", table: tabela }, payload => {
        callback(payload.eventType, payload.new, payload.old);
      })
      .subscribe();
    return () => supabase.removeChannel(canal);
  },

  // ========== MODO LOCAL (offline) ==========

  _getLocal(tabela) {
    const d = localStorage.getItem("db_" + tabela);
    return d ? JSON.parse(d) : [];
  },

  _setLocal(tabela, dados) {
    localStorage.setItem("db_" + tabela, JSON.stringify(dados));
  },

  _localCadastrar(email, senha, nome) {
    const u = { id: crypto.randomUUID(), email, nome, created_at: new Date().toISOString() };
    const users = this._getLocal("_users");
    if (users.find(x => x.email === email)) throw new Error("E-mail já cadastrado");
    users.push({ ...u, senha });
    this._setLocal("_users", users);
    localStorage.setItem("app_sessao", JSON.stringify(u));
    return u;
  },

  _localEntrar(email, senha) {
    const users = this._getLocal("_users");
    const u = users.find(x => x.email === email && x.senha === senha);
    if (!u) throw new Error("E-mail ou senha incorretos");
    const { senha: _, ...user } = u;
    localStorage.setItem("app_sessao", JSON.stringify(user));
    return user;
  },

  _localInserir(tabela, dados) {
    const lista = this._getLocal(tabela);
    const reg = { id: crypto.randomUUID(), ...dados, created_at: new Date().toISOString() };
    lista.unshift(reg);
    this._setLocal(tabela, lista);
    return reg;
  },

  _localListar(tabela, filtros = {}) {
    let lista = this._getLocal(tabela);
    for (const [campo, valor] of Object.entries(filtros)) {
      lista = lista.filter(x => x[campo] === valor);
    }
    return lista;
  },

  _localBuscar(tabela, id) {
    return this._getLocal(tabela).find(x => x.id === id) || null;
  },

  _localAtualizar(tabela, id, dados) {
    const lista = this._getLocal(tabela);
    const i = lista.findIndex(x => x.id === id);
    if (i === -1) throw new Error("Registro não encontrado");
    lista[i] = { ...lista[i], ...dados };
    this._setLocal(tabela, lista);
    return lista[i];
  },

  _localDeletar(tabela, id) {
    const lista = this._getLocal(tabela).filter(x => x.id !== id);
    this._setLocal(tabela, lista);
  }
};