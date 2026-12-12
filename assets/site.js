// Praxis Haso – kleines Skript ohne externe Dienste, ohne Cookies.
(function () {
  var kopf = document.querySelector(".kopf");

  // Menü auf dem Handy
  var knopf = document.querySelector(".menu-knopf");
  var menue = document.getElementById("hauptmenue");
  if (knopf && menue) {
    knopf.addEventListener("click", function () {
      document.documentElement.style.setProperty("--kopfhoehe", Math.round(kopf.getBoundingClientRect().bottom) + "px");
      var auf = menue.classList.toggle("offen-menue");
      kopf.classList.toggle("menue-offen", auf);
      document.body.style.overflow = auf ? "hidden" : "";
      knopf.setAttribute("aria-expanded", auf ? "true" : "false");
      knopf.querySelector(".menu-text").textContent = auf ? "Schließen" : "Menü";
    });
  }

  // Startseite: Kopfzeile wird beim Scrollen hell
  if (kopf && kopf.classList.contains("kopf-transparent")) {
    // Am Handy bleibt die Kopfzeile durchsichtig, solange das Foto dahinter liegt
    var bild = document.querySelector(".seite-start .buehne img");
    var schmal = window.matchMedia("(max-width: 767px)");
    var pruefen = function () {
      kopf.classList.add("gescrollt");
      var oben = window.scrollY <= 40;
      if (schmal.matches && bild) {
        // Handy: kein harter Wechsel, die Kopfzeile wird beim Scrollen sanft beige
        var rest = bild.getBoundingClientRect().bottom - kopf.getBoundingClientRect().bottom;
        var deck = Math.min(1, Math.max(0, (140 - rest) / 120));
        kopf.style.setProperty("--deck", deck.toFixed(3));
        oben = true;
      }
      kopf.classList.toggle("oben", oben);
    };
    window.addEventListener("scroll", function () { pruefen(); requestAnimationFrame(pruefen); }, { passive: true });
    window.addEventListener("resize", pruefen);
    pruefen();
  }

  // Startseite Handy: Höhe der Kopfzeile, damit das Foto dahinter beginnt
  if (kopf && document.body.classList.contains("seite-start")) {
    var messen = function () { if (!kopf.classList.contains("ul-kompakt")) document.documentElement.style.setProperty("--kopf-start", kopf.offsetHeight + "px"); };
    messen(); requestAnimationFrame(messen);
    window.addEventListener("load", messen);
    window.addEventListener("resize", messen);
  }

  // Reguläre Sprechzeiten (0 = Sonntag). Feiertage und Urlaub sind hier nicht berücksichtigt.
  var ZEITEN = {
    1: [["08:00", "12:00"], ["15:00", "17:30"]],
    2: [["08:00", "12:00"], ["15:00", "17:30"]],
    3: [["08:00", "12:00"]],
    4: [["08:00", "12:00"], ["15:00", "17:30"]],
    5: [["08:00", "12:00"]]
  };
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

  function berlinJetzt() {
    var teile = new Intl.DateTimeFormat("de-DE", {
      timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(new Date());
    var w = { "So": 0, "Mo": 1, "Di": 2, "Mi": 3, "Do": 4, "Fr": 5, "Sa": 6 };
    var tag, h, m;
    teile.forEach(function (t) {
      if (t.type === "weekday") tag = w[t.value.replace(".", "")];
      if (t.type === "hour") h = parseInt(t.value, 10) % 24;
      if (t.type === "minute") m = parseInt(t.value, 10);
    });
    return { tag: tag, min: h * 60 + m };
  }
  function kurz(s) { return s; }
  function inMin(s) { var p = s.split(":"); return +p[0] * 60 + +p[1]; }

  var jetzt = berlinJetzt();

  // Heutige Zeile in Tabellen hervorheben
  var imUrlaub = (function () {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    return Array.prototype.some.call(document.querySelectorAll(".urlaubsleiste"), function (u) {
      return t >= new Date(u.dataset.von + "T00:00:00") && t <= new Date(u.dataset.bis + "T00:00:00");
    });
  })();
  document.querySelectorAll(".zeiten tr[data-tag]").forEach(function (tr) {
    var tage = tr.getAttribute("data-tag").split(" ").map(Number);
    if (tage.indexOf(jetzt.tag) < 0) return;
    tr.classList.add("heute");
    if (imUrlaub) { tr.classList.add("urlaub"); tr.querySelector("td").textContent = "Praxisurlaub"; }
  });

  // Status „jetzt geöffnet“
  var el = document.querySelector("[data-status]");
  if (!el) return;
  var text = el.querySelector(".text");
  function setze(a, b) {
    text.textContent = "";
    var s1 = document.createElement("span"); s1.textContent = a;
    var s2 = document.createElement("span"); s2.className = "status-trenner"; s2.textContent = " · ";
    var s3 = document.createElement("span"); s3.className = "status-zusatz"; s3.textContent = b;
    text.appendChild(s1); text.appendChild(s2); text.appendChild(s3);
  }
  // Während des Praxisurlaubs: Hinweis statt regulärer Zeiten
  var tagHeute = new Date(); tagHeute.setHours(0, 0, 0, 0);
  var urlaub = Array.prototype.some.call(document.querySelectorAll(".urlaubsleiste"), function (u) {
    return tagHeute >= new Date(u.dataset.von + "T00:00:00") && tagHeute <= new Date(u.dataset.bis + "T00:00:00");
  });
  if (urlaub) { el.setAttribute("data-zustand", "zu"); setze("Praxisurlaub", "Vertretung siehe oben"); return; }
  var heute = ZEITEN[jetzt.tag] || [];
  for (var i = 0; i < heute.length; i++) {
    var von = inMin(heute[i][0]), bis = inMin(heute[i][1]);
    if (jetzt.min >= von && jetzt.min < bis) {
      el.setAttribute("data-zustand", "offen");
      text.textContent = "Geöffnet bis " + kurz(heute[i][1]) + "\u00a0Uhr";
      return;
    }
    if (jetzt.min < von) {
      el.setAttribute("data-zustand", "zu");
      setze("Geschlossen", "heute\u00a0ab\u00a0" + kurz(heute[i][0]) + "\u00a0Uhr");
      return;
    }
  }
  for (var d = 1; d <= 7; d++) {
    var t = (jetzt.tag + d) % 7;
    if (ZEITEN[t]) {
      el.setAttribute("data-zustand", "zu");
      setze("Geschlossen", (d === 1 ? "morgen" : TAGE[t]) + "\u00a0ab\u00a0" + kurz(ZEITEN[t][0][0]) + "\u00a0Uhr");
      return;
    }
  }
})();

// Kontaktformular: Fehlermeldung anzeigen, wenn der Server zurückleitet
(function () {
  var m = /[?&]fehler=(\d)/.exec(location.search);
  if (!m) return;
  var box = document.querySelector(".fehler-box[data-fehler='" + m[1] + "']");
  if (box) box.classList.add("sichtbar");
})();

// Sprung auf ein Aufklapp-Thema (z. B. #video): automatisch öffnen
(function () {
  function oeffnen() {
    if (!location.hash) return;
    var el = document.getElementById(location.hash.slice(1));
    if (el && el.tagName === "DETAILS") { el.open = true; el.scrollIntoView({ block: "center" }); }
  }
  oeffnen();
  window.addEventListener("hashchange", oeffnen);

  // Karte erst nach Klick laden (keine Verbindung zu Google vorher)
  document.querySelectorAll(".karte-platzhalter").forEach(function (box) {
    var b = box.querySelector("button");
    if (!b) return;
    b.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = box.getAttribute("data-karte");
      f.title = "Karte: Praxis Haso, Hoffmannstraße 13, Bad Salzuflen";
      f.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
      box.replaceWith(f);
    });
  });

  /* Online-Rezeption (arzt-direkt-Widget) per Link öffnen, z. B. data-orz="Rezeptbestellung" */
  function orzOeffnen(aktion) {
    var core = document.querySelector("orz-widget-core");
    var sr = core && core.shadowRoot;
    var kopf = sr && sr.querySelector(".orz-widget-header");
    if (!kopf) return false;
    if (!/Schließen/.test(kopf.textContent)) kopf.click();
    if (aktion && aktion !== "menue") {
      setTimeout(function () {
        var ziel = Array.prototype.find.call(sr.querySelectorAll("a.orz-widget-action"), function (a) {
          return a.getAttribute("aria-label") === aktion;
        });
        if (ziel) ziel.click();
      }, 600);
    }
    return true;
  }
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("[data-orz]");
    if (!link) return;
    if (orzOeffnen(link.getAttribute("data-orz"))) {
      e.preventDefault();
    } else if (link.getAttribute("href") === "#") {
      e.preventDefault();
      alert("Die Online-Rezeption lädt noch. Bitte versuchen Sie es gleich noch einmal oder rufen Sie uns an: 05222 12889.");
    }
  });
})();

// Praxisurlaub: Hinweisleiste nur im Zeitraum (Vorlauf bis letzter Urlaubstag) zeigen
(function () {
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  document.querySelectorAll(".urlaubsleiste").forEach(function (el) {
    var von = new Date(el.dataset.von + "T00:00:00");
    var bis = new Date(el.dataset.bis + "T00:00:00");
    var ab = new Date(von); ab.setDate(ab.getDate() - parseInt(el.dataset.vorlauf || "14", 10));
    if (heute >= ab && heute <= bis) el.hidden = false;
  });
})();


// Urlaubsleiste bleibt oben; am Handy wird sie beim Scrollen kompakt
(function () {
  var kopf = document.querySelector(".kopf");
  var ul = kopf && kopf.querySelector(".urlaubsleiste");
  if (!ul || ul.hidden) return;
  // Damit nichts springt: Steht die Kopfzeile im Textfluss (sticky), wird der gesparte Platz
  // unten als Abstand ausgeglichen. Ein- und Ausschalten an verschiedenen Punkten verhindert Flackern.
  var kompakt = false, laeuft = false;
  var setzen = function () {
    laeuft = false;
    var y = window.scrollY;
    var soll = kompakt ? y > 40 : y > 140;
    if (soll === kompakt) return;
    var vorher = kopf.offsetHeight;
    kompakt = soll;
    kopf.classList.toggle("ul-kompakt", kompakt);
    if (getComputedStyle(kopf).position === "sticky") {
      kopf.style.marginBottom = kompakt ? Math.max(0, vorher - kopf.offsetHeight) + "px" : "";
    }
  };
  setzen();
  window.addEventListener("scroll", function () {
    if (!laeuft) { laeuft = true; requestAnimationFrame(setzen); }
  }, { passive: true });
})();
