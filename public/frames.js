// Zeichnet den Beitrag je nach Modus wie auf der jeweiligen Webseite.
// Wird von der Handy-Seite (index.html) und vom Fernseher (tv.html) benutzt.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const COLORS = ["#e8457c", "#e0a100", "#1fa971", "#3b82f6", "#8b5cf6", "#ef7a2e", "#12a4a0", "#d9534f"];
  const fmt = (n) => n.toLocaleString("de-DE");

  function avatar(name) {
    const n = name || "?";
    return `<div class="fr-av" style="background:${COLORS[hash(n) % COLORS.length]}">${esc(n.trim().charAt(0).toUpperCase())}</div>`;
  }
  function head(name, sub) {
    return `<div class="fr-head">${avatar(name)}<div class="fr-who"><div class="fr-name">${esc(name)}</div>${sub ? `<div class="fr-sub">${esc(sub)}</div>` : ""}</div></div>`;
  }
  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

  function render(mode, v, opts) {
    opts = opts || {};
    const who = v.authorName || "Unbekannt";
    const seed = hash(who + v.original);
    const likes = 3 + (seed % 97);
    const twist = esc(v.twisted);
    const text = esc(v.original);
    let body = "";

    switch (mode.id) {
      case "checkin":
        body = `
          <div class="fr-card"><div class="fr-map"><span class="pin">📍</span></div>
            <div class="fr-pad"><span class="fr-tag">Eingecheckt bei</span><div class="fr-title">${twist}</div></div></div>
          <div class="fr-card fr-pad">${head(who, "war hier · gerade eben")}<div class="fr-text">${text}</div>
            <div class="fr-actions"><span>👍 Gefällt mir</span><span>💬 Kommentieren</span></div></div>`;
        break;

      case "crowdfunding": {
        const pct = 35 + (seed % 60);
        const goal = 5000 + (seed % 9) * 1000;
        const raised = Math.round((goal * pct) / 100);
        body = `
          <div class="fr-card"><div class="fr-fund-banner">🎗️ SPENDENAKTION</div>
            <div class="fr-pad"><div class="fr-title">${twist}</div>
              <div class="fr-bar"><i style="width:${pct}%"></i></div>
              <div class="fr-money"><span><b>${fmt(raised)} €</b> gesammelt</span><span>Ziel ${fmt(goal)} €</span></div></div></div>
          <div class="fr-card fr-pad"><span class="fr-tag">Kommentar eines Unterstützers</span>
            ${head(who, "hat " + (2 + (seed % 48)) + " € gespendet")}<div class="fr-text">${text}</div></div>`;
        break;
      }

      case "jobs":
        body = `
          <div class="fr-card"><div class="fr-job-cover"></div><div class="fr-job-av">👤</div>
            <div class="fr-pad" style="padding-top:.4em"><span class="fr-tag">Empfohlen</span><div class="fr-title">${twist}</div>
              <div class="fr-sub" style="margin-top:.3em">${2 + (seed % 40)} Empfehlungen · Verbindung 1. Grades</div></div></div>
          <div class="fr-card fr-pad"><span class="fr-badge">Empfehlung erhalten</span>
            <div style="height:.5em"></div>
            ${head(who, "schreibt eine Empfehlung")}
            <div class="fr-rec fr-text">${text}</div></div>`;
        break;

      case "news":
        body = `
          <div class="fr-card"><div class="fr-mast"><span>NETZ-TAGESBLATT</span><span>EILMELDUNG</span></div>
            <div class="fr-pad"><div class="fr-headline">${twist}</div>
              <div class="fr-sub" style="margin-top:.5em">Vor ${5 + (seed % 50)} Minuten · ${100 + (seed % 900)} Kommentare</div></div></div>
          <div class="fr-card fr-pad"><span class="fr-tag">Leserkommentare</span>
            ${head(who, "Leser · Top-Kommentar")}<div class="fr-comment fr-text">${text}</div>
            <div class="fr-actions"><span>👍 ${likes}</span><span>👎 ${seed % 11}</span><span>Antworten</span></div></div>`;
        break;

      case "social": {
        const handle = "@" + who.toLowerCase().replace(/[^a-z0-9äöüß]/g, "") ;
        body = `
          <div class="fr-card fr-pad">
            <div class="fr-head">${avatar(who)}<div class="fr-who"><div class="fr-name">${esc(who)}</div><div class="fr-sub">${esc(handle)} · gerade eben</div></div></div>
            <div class="fr-text">${text}</div>
            <div class="fr-hash">${twist}</div>
            <div class="fr-actions"><span>💬 ${seed % 40}</span><span>🔁 ${seed % 120}</span><span>❤️ ${fmt(likes * 7)}</span></div></div>`;
        break;
      }

      case "network":
        body = `
          <div class="fr-card fr-pad">${head(who, "hat ein Lebensereignis geteilt · gerade eben")}
            <div class="fr-text">${text}</div>
            <div class="fr-event"><span class="e">🎉</span><div><small>Neues Lebensereignis</small><b>${twist}</b></div></div>
            <div class="fr-actions"><span>👍 ${likes}</span><span>💬 ${seed % 30} Kommentare</span><span>↗ Teilen</span></div></div>`;
        break;

      case "store": {
        const price = (4 + (seed % 90)) + "," + String(seed % 100).padStart(2, "0");
        const rating = 1 + (seed % 5);
        body = `
          <div class="fr-card fr-pad"><div class="fr-prod"><div class="img">📦</div>
            <div><div class="fr-title" style="font-size:1.15em">${twist}</div>
              <div class="fr-stars" style="margin:.2em 0">★★★★☆ <span class="fr-sub">(${fmt(200 + (seed % 9000))})</span></div>
              <div class="fr-price">${price} €</div></div></div></div>
          <div class="fr-card fr-pad"><span class="fr-tag">Kundenbewertung</span>
            ${head(who, "Rezensent")}
            <div class="fr-stars">${stars(rating)}</div>
            <div class="fr-verified">✔ Verifizierter Kauf</div>
            <div class="fr-text" style="margin-top:.4em">${text}</div>
            <div class="fr-actions"><span>👍 ${likes} fanden das hilfreich</span></div></div>`;
        break;
      }

      case "video": {
        const mins = 1 + (seed % 14), secs = String(seed % 60).padStart(2, "0");
        body = `
          <div class="fr-card"><div class="fr-player"><div class="fr-play">▶</div><span class="fr-dur">${mins}:${secs}</span></div>
            <div class="fr-pad"><div class="fr-title" style="font-size:1.2em">${twist}</div>
              <div class="fr-sub" style="margin-top:.3em">${fmt(1000 + (seed % 900000))} Aufrufe · vor ${1 + (seed % 11)} Tagen</div></div></div>
          <div class="fr-card fr-pad"><span class="fr-tag">Kommentare</span>
            ${head(who, "vor 2 Stunden")}<div class="fr-text">${text}</div>
            <div class="fr-actions"><span>👍 ${likes}</span><span>👎</span><span>Antworten</span></div></div>`;
        break;
      }

      case "forum":
        body = `
          <div class="fr-card fr-thread fr-pad"><span class="fr-tag">Thema</span><div class="fr-title">${twist}</div>
            <div class="fr-sub" style="margin-top:.35em">gestellt von Anonym · ${1 + (seed % 60)} Antworten · ${fmt(100 + (seed % 9000))} Aufrufe</div></div>
          <div class="fr-card fr-best fr-pad"><span class="fr-bestbadge">✔ Beste Antwort</span>
            ${head(who, "Forum-Veteran · " + fmt(500 + (seed % 9000)) + " Beiträge")}
            <div class="fr-text">${text}</div>
            <div class="fr-actions"><span>👍 ${likes}</span><span>Zitieren</span></div></div>`;
        break;

      case "photo":
        body = `
          <div class="fr-card"><div class="fr-pad" style="padding-bottom:0">${head(who, "hat ein Foto geteilt")}</div>
            <img class="fr-img" src="${esc(v.original)}" alt="Foto" onerror="this.onerror=null;this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22600%22 height=%22400%22%3E%3Crect width=%22600%22 height=%22400%22 fill=%22%23333%22/%3E%3Ctext x=%22300%22 y=%22210%22 fill=%22%23aaa%22 font-family=%22sans-serif%22 font-size=%2228%22 text-anchor=%22middle%22%3EBild nicht geladen%3C/text%3E%3C/svg%3E'">
            <div class="fr-pad"><div class="fr-text"><b>${esc(who)}</b> ${twist}</div>
              <div class="fr-actions"><span>❤️ ${fmt(likes * 11)}</span><span>💬 ${seed % 60}</span><span>↗</span></div></div></div>`;
        break;

      default:
        body = `<div class="fr-card fr-pad"><div class="fr-title">${twist}</div><div class="fr-text">${text}</div></div>`;
    }
    return `<div class="fr ${opts.tv ? "tv" : ""}">${body}</div>`;
  }

  window.Frames = { render };
})();
