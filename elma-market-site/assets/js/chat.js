(() => {
  "use strict";
  const ENDPOINT = "/api/chat";
  const GREETING = "Merhaba! 🍎 Ben Elma Asistan. Şubelerimiz, çalışma saatlerimiz, Elma Kart veya iş başvurusu hakkında sorularınızı yanıtlayabilirim.";
  const SUGGESTIONS = ["Kaçta açıksınız?", "Şubeleriniz nerede?", "İş başvurusu nasıl yapılır?", "Elma Kart nedir?"];
  const history = [];
  let busy = false;

  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "chat-launcher";
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.innerHTML = icon('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12z"/>') + "<span>Soru sor</span>";

  const panel = document.createElement("section");
  panel.className = "chat-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Elma Asistan");
  panel.innerHTML = `
    <header class="chat-head">
      <span class="chat-head__avatar"><img src="assets/img/brand/logo-mark.webp" alt=""></span>
      <span class="chat-head__title"><strong>Elma Asistan</strong><span>Sorularınızı yanıtlıyoruz</span></span>
      <button class="chat-close" type="button" aria-label="Kapat">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button>
    </header>
    <div class="chat-log" aria-live="polite"></div>
    <form class="chat-form">
      <input type="text" name="q" maxlength="500" autocomplete="off" placeholder="Sorunuzu yazın…" aria-label="Sorunuz" required>
      <button type="submit" aria-label="Gönder">${icon('<path d="M4 12l16-8-6 16-2.5-6.5z"/>')}</button>
    </form>
    <p class="chat-note">Otomatik asistandır, hata yapabilir. Kişisel bilgilerinizi paylaşmayın. <a href="gizlilik-politikasi.html">Gizlilik</a></p>`;

  const log = panel.querySelector(".chat-log");
  const form = panel.querySelector(".chat-form");
  const input = form.querySelector("input");
  const sendBtn = form.querySelector("button");

  const linkify = (el, text) => {
    const re = /(0\d{3} \d{3} \d{2} \d{2}|elma-market\.com\/yorum|[\w.+-]+@[\w-]+\.[\w.]+)/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      el.append(text.slice(last, m.index));
      const a = document.createElement("a");
      const v = m[0];
      a.textContent = v;
      a.href = /^0\d/.test(v) ? "tel:+9" + v.replace(/\s/g, "") : v.includes("@") ? "mailto:" + v : "/yorum";
      el.append(a);
      last = m.index + v.length;
    }
    el.append(text.slice(last));
  };

  const add = (text, kind) => {
    const div = document.createElement("div");
    div.className = "chat-msg chat-msg--" + kind;
    if (kind === "user") div.textContent = text; else linkify(div, text);
    log.append(div);
    log.scrollTop = log.scrollHeight;
    return div;
  };

  const showSuggestions = () => {
    const wrap = document.createElement("div");
    wrap.className = "chat-chips";
    SUGGESTIONS.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chat-chip";
      b.textContent = s;
      b.addEventListener("click", () => { wrap.remove(); ask(s); });
      wrap.append(b);
    });
    log.append(wrap);
  };

  const ask = async (text) => {
    if (busy || !text) return;
    busy = true;
    sendBtn.disabled = true;
    log.querySelector(".chat-chips")?.remove();
    add(text, "user");
    history.push({ role: "user", text });
    const typing = add("", "bot");
    typing.innerHTML = '<span class="chat-typing" aria-label="Yazıyor"><i></i><i></i><i></i></span>';
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-10) }),
      });
      const data = await res.json().catch(() => ({}));
      typing.remove();
      if (res.ok && data.reply) {
        add(data.reply, "bot");
        history.push({ role: "assistant", text: data.reply });
      } else {
        history.pop();
        add(data.error || "Bir sorun oluştu. Lütfen 0501 540 25 31 numarasından bize ulaşın.", "error");
      }
    } catch {
      typing.remove();
      history.pop();
      add("Bağlantı kurulamadı. Lütfen tekrar deneyin.", "error");
    } finally {
      busy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  };

  const open = () => {
    panel.hidden = false;
    launcher.hidden = true;
    if (!log.childElementCount) { add(GREETING, "bot"); showSuggestions(); }
    input.focus();
  };
  const close = () => { panel.hidden = true; launcher.hidden = false; launcher.focus(); };

  launcher.addEventListener("click", open);
  panel.querySelector(".chat-close").addEventListener("click", close);
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    input.value = "";
    ask(text);
  });

  document.body.append(launcher, panel);
})();
