/* Safe storage + Supabase wrapper. Every storage and network call fails soft. */
(function () {
  const store = {
    get(key, fallback) {
      try {
        const v = JSON.parse(localStorage.getItem("ap." + key));
        if (v === null) return fallback;
        // ignore corrupted values of the wrong shape
        if (
          fallback !== null &&
          (typeof v !== typeof fallback ||
            Array.isArray(v) !== Array.isArray(fallback))
        )
          return fallback;
        return v;
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem("ap." + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem("ap." + key);
      } catch (e) {
        /* ignore */
      }
    },
  };

  const cfg = window.AURA_CONFIG || {};
  const key = cfg.SUPABASE_ANON_KEY || "";
  let secret = /^sb_secret_/.test(key);
  try {
    secret =
      secret ||
      JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))
        .role === "service_role";
  } catch (e) {
    /* not a JWT */
  }
  const configured = !!(cfg.SUPABASE_URL && key) && !secret;
  const baseUrl = () => location.origin + location.pathname;
  const isNativeApp = () =>
    !!(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform()
    );
  const authRedirectUrl = (suffix) =>
    isNativeApp()
      ? "io.github.webxforyou.auraprep://auth/callback"
      : baseUrl() + (suffix || "");
  let client = null,
    loading = null,
    onAuth = () => {};
  let user = configured ? store.get("lastUser", null) : null; // keeps students logged in while offline

  function loadSdk() {
    if (window.supabase) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = cfg.SUPABASE_SDK;
      s.onload = resolve;
      s.onerror = () => {
        s.remove();
        reject(new Error("offline"));
      };
      document.head.appendChild(s);
    });
  }
  function setUser(session) {
    const u = session && session.user;
    user = u
      ? {
          id: u.id,
          email: u.email,
          name:
            (u.user_metadata &&
              (u.user_metadata.display_name ||
                u.user_metadata.full_name ||
                u.user_metadata.name)) ||
            "Student",
        }
      : null;
    if (user) store.set("lastUser", user);
    else store.remove("lastUser");
  }
  function connect() {
    if (!configured) return Promise.resolve(null);
    if (client) return Promise.resolve(client);
    if (!loading)
      loading = loadSdk()
        .then(() => {
          client = window.supabase.createClient(cfg.SUPABASE_URL, key, {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
              flowType: "pkce",
            },
          });
          client.auth.onAuthStateChange((event, session) => {
            // no session at startup can just mean "offline": keep the cached identity then
            if (
              session ||
              event === "SIGNED_OUT" ||
              (event === "INITIAL_SESSION" && navigator.onLine)
            )
              setUser(session);
            setTimeout(() => onAuth(event), 0); // never call Supabase inside this callback
          });
          return client;
        })
        .catch(() => {
          loading = null;
          return null;
        });
    return loading;
  }
  async function need() {
    const c = await connect();
    if (!c) throw new Error(configured ? "offline" : "demo");
    return c;
  }
  const unwrap = (res) => {
    if (res.error) throw res.error;
    return res.data;
  };

  window.AuraStore = store;
  window.AuraCloud = {
    configured,
    secret,
    connect,
    get user() {
      return user;
    },
    onAuth(fn) {
      onAuth = fn;
    },
    async signUp(email, password, name) {
      const c = await need();
      return !!unwrap(
        await c.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name },
            emailRedirectTo: authRedirectUrl(),
          },
        }),
      ).session;
    },
    async signIn(email, password) {
      unwrap(await (await need()).auth.signInWithPassword({ email, password }));
    },
    async signInWithGoogle() {
      const c = await need();
      unwrap(
        await c.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: authRedirectUrl("#/account") },
        }),
      );
    },
    async signOut() {
      const c = await connect();
      if (c) {
        try {
          await c.auth.signOut({ scope: "local" });
        } catch (e) {
          /* clear locally anyway */
        }
      }
      setUser(null);
    },
    async resetPassword(email) {
      unwrap(
        await (
          await need()
        ).auth.resetPasswordForEmail(email, {
          redirectTo: isNativeApp()
            ? authRedirectUrl()
            : baseUrl() + "?recovery=1",
        }),
      );
    },
    async updatePassword(password) {
      unwrap(await (await need()).auth.updateUser({ password }));
    },
    async saveScore(r) {
      // a database trigger ignores scores that are not better
      unwrap(
        await (await need()).from("quiz_scores").upsert(
          {
            user_id: r.userId,
            item_id: r.itemId,
            item_type: r.itemType,
            points: r.points,
            max_points: r.max,
          },
          { onConflict: "user_id,item_id" },
        ),
      );
    },
    async leaderboard() {
      return unwrap(
        await (await need())
          .from("leaderboard")
          .select("*")
          .order("total_points", { ascending: false })
          .order("last_scored", { ascending: true })
          .limit(50),
      );
    },
    async announcements() {
      return unwrap(
        await (await need())
          .from("announcements")
          .select("id,title,body")
          .order("created_at", { ascending: false })
          .limit(20),
      );
    },
    async reads() {
      return unwrap(
        await (await need()).from("activity_reads").select("activity_key"),
      ).map((r) => r.activity_key);
    },
    async markRead(keys) {
      if (!user || !keys.length) return;
      unwrap(
        await (await need()).from("activity_reads").upsert(
          keys.map((k) => ({ user_id: user.id, activity_key: k })),
          { onConflict: "user_id,activity_key", ignoreDuplicates: true },
        ),
      );
    },
  };
})();
