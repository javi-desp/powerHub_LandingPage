/* PowerHub · Interacción del sitio (prototipo, sin servidor) */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  // Formato español con separador de miles también en cifras de 4 dígitos
  var num = { format: function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); } };
  var eur = { format: function (n) { return num.format(n) + " €"; } };

  /* ---------- Header ---------- */
  var header = $(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Mobile nav ---------- */
  var toggle = $(".nav-toggle");
  var nav = $(".main-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      if (open) nav.style.top = header.getBoundingClientRect().bottom + "px";
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector(".sr-only").textContent = open ? "Cerrar menú" : "Abrir menú";
      document.body.style.overflow = open ? "hidden" : "";
    };
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1060) setOpen(false); });
  }

  /* ---------- Cookie banner ---------- */
  var cookie = $("#cookie");
  if (cookie && !store.get("ph-cookies")) {
    cookie.hidden = false;
    $$("[data-cookie]", cookie).forEach(function (b) {
      b.addEventListener("click", function () { store.set("ph-cookies", b.dataset.cookie); cookie.hidden = true; });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -60px 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Range fill helper ---------- */
  function paintRange(r) {
    var p = ((r.value - r.min) / (r.max - r.min)) * 100;
    r.style.setProperty("--fill", p + "%");
  }

  /* ---------- Calculadora particulares ---------- */
  var calc = $("#calc-particulares");
  if (calc) {
    var viv = $("#c-viv"), fac = $("#c-fac"), part = $("#c-part");
    var update = function () {
      [viv, fac, part].forEach(paintRange);
      var n = Math.max(1, Math.round(viv.value * part.value / 100));
      var porViv = fac.value * 12 * 0.25;
      var comunes = viv.value * 18; // zonas comunes: supuesto orientativo
      var total = n * porViv + comunes;
      $("#o-viv").textContent = viv.value + " viviendas";
      $("#o-fac").textContent = fac.value + " €/mes";
      $("#o-part").textContent = part.value + " %";
      $("#r-total").textContent = num.format(total);
      $("#r-viv").textContent = eur.format(porViv) + " / año";
      $("#r-n").textContent = n + " de " + viv.value;
      $("#r-comunes").textContent = eur.format(comunes) + " / año";
    };
    [viv, fac, part].forEach(function (r) { r.addEventListener("input", update); });
    update();
  }

  /* ---------- Simulador cartera administradores ---------- */
  var sim = $("#calc-admin");
  if (sim) {
    var com = $("#a-com"), vm = $("#a-viv"), int = $("#a-int");
    var upd = function () {
      [com, vm, int].forEach(paintRange);
      var c = Math.round(com.value * int.value / 100);
      var hogares = c * vm.value * 0.6;
      var ahorro = hogares * 65 * 12 * 0.25;
      $("#ao-com").textContent = com.value + " comunidades";
      $("#ao-viv").textContent = vm.value + " viviendas";
      $("#ao-int").textContent = int.value + " %";
      $("#ar-ahorro").textContent = num.format(ahorro);
      $("#ar-com").textContent = c;
      $("#ar-hog").textContent = num.format(hogares);
      $("#ar-horas").textContent = "0 h";
    };
    [com, vm, int].forEach(function (r) { r.addEventListener("input", upd); });
    upd();
  }

  /* ---------- Proyectos: filtros + ficha ---------- */
  var grid = $("#project-grid");
  if (grid) {
    var cards = $$("[data-phase]", grid);
    var count = $("#filter-count");
    $$(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$(".filter-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        var f = btn.dataset.filter, shown = 0;
        cards.forEach(function (c) {
          var show = f === "all" || c.dataset.phase === f;
          c.hidden = !show; if (show) shown++;
        });
        count.textContent = "Mostrando " + shown + (shown === 1 ? " proyecto" : " proyectos");
      });
    });

    var dlg = $("#project-dialog");
    var data = JSON.parse($("#project-data").textContent);
    var lastTrigger = null;
    $$(".card-link", grid).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = data[btn.closest("[data-id]").dataset.id];
        lastTrigger = btn;
        $("#pd-img").src = p.img; $("#pd-img").alt = p.alt;
        $("#pd-title").textContent = p.name;
        $("#pd-loc").textContent = p.loc;
        $("#pd-desc").textContent = p.desc;
        $("#pd-k1").textContent = p.k[0]; $("#pd-k2").textContent = p.k[1]; $("#pd-k3").textContent = p.k[2];
        $("#pd-l1").textContent = p.l[0]; $("#pd-l2").textContent = p.l[1]; $("#pd-l3").textContent = p.l[2];
        var steps = ["Estudio de viabilidad", "Aprobación en junta", "Constitución", "Elección de instalador", "Trámites e instalación", "Comunidad operativa"];
        $("#pd-timeline").innerHTML = steps.map(function (s, i) {
          var cls = i < p.stage ? "done" : (i === p.stage ? "current" : "");
          var st = i < p.stage ? "Completado" : (i === p.stage ? "En curso" : "Pendiente");
          return '<li class="' + cls + '"><div><strong>' + s + "</strong><small>" + st + "</small></div></li>";
        }).join("");
        if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
      });
    });
    var close = function () { dlg.close ? dlg.close() : dlg.removeAttribute("open"); };
    $("#pd-close").addEventListener("click", close);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener("close", function () { if (lastTrigger) lastTrigger.focus(); });
  }

  /* ---------- Formulario por pasos ---------- */
  var form = $("#lead-form");
  if (form) {
    var steps = $$(".form-step", form);
    var markers = $$(".stepper li");
    var current = 0;

    // Perfil desde la URL: contacto.html?perfil=administrador
    var params = new URLSearchParams(location.search);
    var perfil = params.get("perfil");
    if (perfil) {
      var r = form.querySelector('input[name="perfil"][value="' + perfil + '"]');
      if (r) r.checked = true;
    }

    var syncPerfil = function () {
      var isAdmin = (form.querySelector('input[name="perfil"]:checked') || {}).value === "administrador";
      $$("[data-for='admin']", form).forEach(function (el) { el.hidden = !isAdmin; });
      $$("[data-for='vecino']", form).forEach(function (el) { el.hidden = isAdmin; });
    };
    $$('input[name="perfil"]', form).forEach(function (r) { r.addEventListener("change", syncPerfil); });
    syncPerfil();

    var show = function (i, focus) {
      steps.forEach(function (s, k) { s.hidden = k !== i; });
      markers.forEach(function (m, k) {
        m.classList.toggle("is-active", k === i);
        m.classList.toggle("is-done", k < i);
        if (k === i) m.setAttribute("aria-current", "step"); else m.removeAttribute("aria-current");
      });
      current = i;
      if (focus) { var h = steps[i].querySelector("h2"); h.setAttribute("tabindex", "-1"); h.focus(); }
    };

    var setError = function (input, msg) {
      var err = document.getElementById(input.id + "-error");
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) err.textContent = msg || "";
      return !msg;
    };

    var validators = {
      nombre: function (v) { return v.trim().length > 1 ? "" : "Indica tu nombre y apellidos."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Introduce un correo válido, por ejemplo nombre@correo.es."; },
      telefono: function (v) { return !v.trim() || /^[+0-9\s]{9,15}$/.test(v.trim()) ? "" : "El teléfono debe tener al menos 9 cifras."; },
      cp: function (v) { return /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(v.trim()) ? "" : "Introduce un código postal español de 5 cifras."; },
      viviendas: function (v, el) { return el.closest("[hidden]") || (+v >= 2 && +v <= 999) ? "" : "Indica un número de viviendas entre 2 y 999."; },
      comunidades: function (v, el) { return el.closest("[hidden]") || (+v >= 1) ? "" : "Indica cuántas comunidades gestionas."; },
      privacidad: function (v, el) { return el.checked ? "" : "Debes aceptar la política de privacidad para continuar."; }
    };

    var validateStep = function (i) {
      var ok = true, first = null;
      $$("input, select, textarea", steps[i]).forEach(function (el) {
        var fn = validators[el.name];
        if (!fn) return;
        var msg = fn(el.value, el);
        if (!setError(el, msg)) { ok = false; if (!first) first = el; }
      });
      if (first) first.focus();
      return ok;
    };

    $$("input", form).forEach(function (el) {
      el.addEventListener("blur", function () {
        if (el.getAttribute("aria-invalid") === "true" && validators[el.name]) setError(el, validators[el.name](el.value, el));
      });
    });

    $$("[data-next]", form).forEach(function (b) { b.addEventListener("click", function () { if (validateStep(current)) show(current + 1, true); }); });
    $$("[data-prev]", form).forEach(function (b) { b.addEventListener("click", function () { show(current - 1, true); }); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateStep(current)) return;
      var fd = new FormData(form);
      var isAdmin = fd.get("perfil") === "administrador";
      var labels = { presidente: "Presidente/a de comunidad", vecino: "Vecino/a", administrador: "Administrador/a de fincas" };
      $("#s-nombre").textContent = fd.get("nombre");
      $("#s-perfil").textContent = labels[fd.get("perfil")];
      $("#s-edificio").textContent = isAdmin ? fd.get("comunidades") + " comunidades" : fd.get("viviendas") + " viviendas · CP " + fd.get("cp");
      $("#s-email").textContent = fd.get("email");
      form.hidden = true;
      $(".stepper").hidden = true;
      var ok = $("#form-success");
      ok.hidden = false;
      ok.querySelector("h2").focus();
    });

    show(0, false);
  }

  /* ---------- Newsletter (decorativo) ---------- */
  $$(".newsletter").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = f.parentNode.querySelector(".newsletter-msg");
      var input = f.querySelector("input");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) { msg.textContent = "Introduce un correo válido."; input.focus(); return; }
      msg.textContent = "¡Gracias! Te hemos suscrito (simulación).";
      f.reset();
    });
  });
})();
