  // Conexão com o Supabase. A chave "publishable" é pública por desenho: quem protege os dados
  // são as regras (RLS) de supabase/schema.sql. Nunca coloque aqui a chave "secret"/"service_role".
  const SUPABASE_URL = "https://tqjjrbwxekbdkhhcemdo.supabase.co";
  const SUPABASE_CHAVE = "sb_publishable_dcrG_66hxz75zVvmS3Ytgg_53bbldWQ";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE);

  const aviso = (texto, ok = false) => {
    const el = document.getElementById("aviso");
    if (!el) return;
    el.textContent = texto;
    el.classList.toggle("ok", ok);
    el.hidden = !texto;
  };
