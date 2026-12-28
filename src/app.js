// Abastece Hoje web: lo poco que necesita JavaScript. Sin él, todo se lee igual.
(function () {
  'use strict';

  var dataPromise = null;
  function loadData() {
    if (!dataPromise) dataPromise = fetch('/dados/postos.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); });
    return dataPromise;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function km(a, b) {
    var dx = (a.lon - b.lon) * 111.32 * Math.cos(a.lat * Math.PI / 180), dy = (a.lat - b.lat) * 110.57;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function fmtKm(k) { return (k < 10 ? k.toFixed(1) : Math.round(k).toString()).replace('.', ',') + ' km'; }
  // Eventos de Google Analytics: solo se envían si gtag existe, es decir, si el visitante aceptó
  // las cookies (o con AdSense, según su elección en el aviso de Google). Sin GA no hacen nada.
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {}
  }
  var FUEL_NAMES = { 3201: 'gasolina_95', 3205: 'gasolina_95_especial', 3400: 'gasolina_98', 2101: 'gasoleo', 2105: 'gasoleo_especial', 1120: 'gpl' };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href === '/app/') track('ver_app', { origem: location.pathname });
    else if (a.target === '_blank' && /nofollow/.test(a.rel || '')) track('abrir_noticia', { origem: location.pathname });
    else if (a.hasAttribute('data-streetview')) track('street_view', { origem: location.pathname });
    else if (a.classList.contains('row') && a.closest('[data-picker]')) track('abrir_posto_lista', { origem: location.pathname });
  }, true);

  // ¿Está abierto ahora? Hora de Lisboa; h = [días útiles, sábado, domingo, festivos], cada uno
  // [abre, cierra] en minutos (cierra > 1440 = de madrugada), 0 = cerrado, null = no se sabe.
  function lisbon() {
    var o = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (p) { o[p.type] = +p.value; });
    return { day: Date.UTC(o.year, o.month - 1, o.day) / 864e5, min: o.hour * 60 + o.minute };
  }
  function holiday(day) {
    var d = new Date(day * 864e5), y = d.getUTCFullYear(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if ([101, 425, 501, 610, 815, 1005, 1101, 1201, 1208, 1225].indexOf(md) >= 0) return true;
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, e = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - e - c % 4) % 7, m = Math.floor((a + 11 * e + 22 * l) / 451), n = e + l - 7 * m + 114;
    var easter = Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1) / 864e5;
    return day === easter || day === easter - 2 || day === easter + 60;
  }
  function hoursOf(h, day) {
    if (holiday(day) && h[3] !== null && h[3] !== undefined) return h[3];
    var w = new Date(day * 864e5).getUTCDay();
    return w === 0 ? h[2] : w === 6 ? h[1] : h[0];
  }
  function hm(m) { m %= 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  /** { on: abierto, t: texto } o null si no se sabe. */
  function openNow(h) {
    if (!h) return null;
    if (h === 1) return { on: true, t: 'Aberto 24 horas' };
    var now = lisbon(), t = hoursOf(h, now.day), y = hoursOf(h, now.day - 1);
    if (y && y[1] > 1440 && now.min < y[1] - 1440) return { on: true, t: 'Aberto até às ' + hm(y[1]) };
    if (t === null || t === undefined) return null;
    if (t === 0) return { on: false, t: 'Fechado hoje' };
    if (t[0] === 0 && t[1] === 1440) return { on: true, t: 'Aberto agora' };
    if (now.min < t[0]) return { on: false, t: 'Fechado · abre às ' + hm(t[0]) };
    return now.min < t[1] ? { on: true, t: 'Aberto até às ' + hm(t[1]) } : { on: false, t: 'Fechado agora' };
  }
  function paint(el, st) { if (!el || !st) return; el.textContent = st.t; el.className = 'op ' + (st.on ? 'on' : 'off'); }
  document.querySelectorAll('[data-hours]').forEach(function (d) { paint(d.querySelector('[data-open]'), openNow(JSON.parse(d.getAttribute('data-hours')))); });

  // Lista de postos del concelho: ordenar por combustible y filtrar por horario y servicios.
  document.querySelectorAll('[data-stations]').forEach(function (box) {
    var ul = box.querySelector('.sts'), status = box.querySelector('.status'), on = {}, by = null;
    var items = [].map.call(ul.children, function (li) {
      var h = li.getAttribute('data-h'), st = openNow(h ? JSON.parse(h) : null);
      paint(li.querySelector('[data-open]'), st);
      return { li: li, p: JSON.parse(li.getAttribute('data-p')), s: li.getAttribute('data-s').split(' '), open: !!(st && st.on) };
    });
    function apply() {
      var n = 0;
      if (by) items.slice().sort(function (a, b) { return (a.p[by] || 9) - (b.p[by] || 9); }).forEach(function (x) { ul.appendChild(x.li); });
      items.forEach(function (x) {
        var ok = (!by || x.p[by]) && Object.keys(on).every(function (k) { return !on[k] || (k === 'aberto' ? x.open : x.s.indexOf(k) >= 0); });
        x.li.hidden = !ok; if (ok) n++;
        x.li.querySelectorAll('[data-f]').forEach(function (f) { f.classList.toggle('cur', f.getAttribute('data-f') === by); });
      });
      if (status) status.textContent = n === items.length ? '' : n ? n + ' de ' + items.length + ' postos' : 'Nenhum posto com estes filtros. Tira um para veres mais.';
      ul.hidden = !n;
    }
    box.querySelectorAll('[data-js]').forEach(function (b) { b.hidden = false; });
    var byBtns = box.querySelectorAll('[data-by] button');
    byBtns.forEach(function (b) { b.addEventListener('click', function () {
      by = b.getAttribute('data-f'); byBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      track('escolher_combustivel', { combustivel: FUEL_NAMES[by] }); apply(); }); });
    box.querySelectorAll('[data-filters] button').forEach(function (b) { b.addEventListener('click', function () {
      var k = b.getAttribute('data-k'); on[k] = !on[k]; b.setAttribute('aria-pressed', on[k] ? 'true' : 'false');
      if (on[k]) track('filtrar_postos', { filtro: k }); apply(); }); });
  });

  // Tablas que se ordenan tocando la cabecera.
  document.querySelectorAll('table[data-sortable]').forEach(function (t) {
    var ths = t.querySelectorAll('thead th'), body = t.tBodies[0];
    function val(tr, i) {
      var x = tr.cells[i], a = i === 0 ? (x.querySelector('a') || x).textContent : x.textContent;
      if (i === 0) return a;
      var v = parseFloat(a.replace(/\s|\./g, '').replace('−', '-').replace(',', '.')); return isNaN(v) ? null : v;
    }
    ths.forEach(function (th, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'thb';
      while (th.firstChild) b.appendChild(th.firstChild);
      th.appendChild(b);
      b.addEventListener('click', function () {
        var asc = th.getAttribute('aria-sort') !== 'ascending';
        ths.forEach(function (o) { o.removeAttribute('aria-sort'); }); th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
        [].slice.call(body.rows).map(function (r) { return [val(r, i), r]; }).sort(function (p, q) {
          if (p[0] === null || q[0] === null) return (p[0] === null) - (q[0] === null);
          return (i === 0 ? p[0].localeCompare(q[0], 'pt') : p[0] - q[0]) * (asc ? 1 : -1);
        }).forEach(function (r) { body.appendChild(r[1]); });
      });
    });
  });

  // Buscador: concelhos, distritos y marcas primero; después, postos.
  document.querySelectorAll('[data-find]').forEach(function (form) {
    var input = form.querySelector('input'), ul = form.querySelector('ul'), say = form.querySelector('.find-s'), cur = -1, places = null, ready = null;
    function plain(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
    function load() {
      if (!ready) ready = Promise.all([fetch('/dados/locais.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); }), loadData()]).then(function (d) {
        places = d[0].map(function (x, i) { return { t: x[0], s: x[1], u: x[2], k: plain(x[0]), r: 0 }; })
          .concat(d[1].map(function (s) { return { t: s.n, s: 'Posto · ' + s.l + (s.l.indexOf(s.m) < 0 ? ' · ' + s.m : ''), u: s.u, k: plain(s.n + ' ' + s.l + ' ' + s.m), r: 1 }; }));
      }).catch(function () { ready = null; say.textContent = 'Não foi possível carregar a lista. Tenta de novo.'; });
      return ready;
    }
    function close() { ul.hidden = true; cur = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function show() {
      var q = plain(input.value);
      if (q.length < 2 || !places) { close(); say.textContent = ''; return; }
      var ws = q.split(' ');
      var hits = places.filter(function (x) { return ws.every(function (w) { return (' ' + x.k).indexOf(' ' + w) >= 0; }); })
        .map(function (x) { return [x.r * 4 + (x.k === q ? 0 : x.k.indexOf(q) === 0 ? 1 : 2), x]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 7);
      cur = -1; input.removeAttribute('aria-activedescendant');
      ul.innerHTML = hits.map(function (h, i) { return '<li role="option" id="' + ul.id + i + '" aria-selected="false"><a tabindex="-1" href="' + h[1].u + '"><b>' + esc(h[1].t) + '</b><span>' + esc(h[1].s) + '</span></a></li>'; }).join('');
      ul.hidden = !hits.length; input.setAttribute('aria-expanded', hits.length ? 'true' : 'false');
      say.textContent = hits.length ? '' : 'Sem resultados para «' + input.value.trim() + '».';
    }
    function move(d) {
      var li = ul.children; if (ul.hidden || !li.length) return;
      cur = (cur + d + li.length) % li.length;
      [].forEach.call(li, function (x, i) { x.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
      input.setAttribute('aria-activedescendant', li[cur].id);
    }
    form.hidden = false;
    input.addEventListener('focus', load);
    input.addEventListener('input', function () { load().then(show); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Escape') close();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      load().then(function () { if (ul.hidden) show(); var li = ul.children[cur < 0 ? 0 : cur]; if (!ul.hidden && li) { track('pesquisa', { origem: location.pathname }); location.href = li.querySelector('a').href; } });
    });
    ul.addEventListener('click', function () { track('pesquisa', { origem: location.pathname }); });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
  });

  // Selector de postos: combustible, distrito y «perto de ti» (aproximado por la conexión o exacto con el GPS).
  document.querySelectorAll('[data-picker]').forEach(function (box) {
    var sel = box.querySelector('select');
    var fuelBtns = box.querySelectorAll('[data-fuels] button');
    var sortBox = box.querySelector('[data-sort]');
    var sortBtns = sortBox ? sortBox.querySelectorAll('button') : [];
    var staticLists = box.querySelectorAll('.list[data-d]');
    var dyn = box.querySelector('[data-dyn-list]');
    var status = box.querySelector('.status');
    var more = box.querySelector('[data-more]');
    var tpl = box.querySelector('template').innerHTML;
    var staticFuel = box.getAttribute('data-fuel');
    var state = { fuel: staticFuel, district: '', origin: null, sort: 'price', now: false };
    var nowBtn = box.querySelector('[data-now]');

    function row(s, i, dist) {
      var tile = s.g
        ? '<span class="tile logo" aria-hidden="true"><img src="/assets/logos/' + s.g + '.webp" alt="" width="36" height="36"></span>'
        : '<span class="tile" aria-hidden="true">' + esc(s.t) + '</span>';
      return tpl.replace('{url}', s.u).replace('{tile}', tile)
        .replace('{name}', esc(s.n) + (i ? '' : '<span class="best">' + (state.origin && state.sort === 'dist' ? 'Mais perto' : 'Mais barato') + '</span>'))
        .replace('{addr}', (function (o) { return esc(s.l) + (o ? ' · <span class="op ' + (o.on ? 'on' : 'off') + '">' + o.t + '</span>' : ''); })(openNow(s.h))).replace('{km}', dist != null ? fmtKm(dist) : esc(s.m))
        .replace('{seg}', window.ahSeg(s.p[state.fuel], state.fuel));
    }
    function showStatic() {
      var found = false;
      staticLists.forEach(function (l) {
        var on = l.getAttribute('data-d') === state.district && l.getAttribute('data-f') === state.fuel;
        l.hidden = !on; if (on) found = true;
      });
      return found;
    }
    function setMore() {
      if (!more || !sel) return;
      var o = sel.options[sel.selectedIndex];
      more.href = o.getAttribute('data-url'); more.textContent = o.getAttribute('data-more');
    }
    function setStatus(html) { status.innerHTML = html || ''; bindExact(); }

    function render() {
      setMore();
      if (sortBox) sortBox.hidden = !state.origin;
      if (!state.origin && !state.now && state.fuel === staticFuel && showStatic()) { dyn.hidden = true; return; }
      loadData().then(function (data) {
        var f = state.fuel, list;
        if (state.now) data = data.filter(function (s) { var o = openNow(s.h); return o && o.on; });
        staticLists.forEach(function (l) { l.hidden = true; });
        if (state.origin) {
          var o = state.origin, radius = 10;
          var withKm = data.filter(function (s) { return s.p[f]; }).map(function (s) { return { s: s, k: km(o, s) }; });
          var near = withKm.filter(function (r) { return r.k <= radius; });
          if (near.length < 3) { radius = 25; near = withKm.filter(function (r) { return r.k <= radius; }); }
          near.sort(state.sort === 'dist' ? function (a, b) { return a.k - b.k; } : function (a, b) { return a.s.p[f] - b.s.p[f] || a.k - b.k; });
          list = near.slice(0, 8);
          if (!list.length) { dyn.hidden = true; setStatus('Não há postos ' + (state.now ? 'abertos agora ' : '') + 'com este combustível a menos de 25 km de ' + esc(o.label) + '.'); return; }
          dyn.innerHTML = list.map(function (r, i) { return row(r.s, i, r.k); }).join('');
          setStatus((o.approx ? 'Postos a menos de ' + radius + ' km de <b>' + esc(o.label) + '</b>, a tua zona aproximada. <button type="button" class="linkish" data-exact>Usar a localização exata</button>'
            : 'Postos a menos de ' + radius + ' km de ti.'));
        } else {
          list = data.filter(function (s) { return s.p[f] && (!state.district || s.d === state.district); })
            .sort(function (a, b) { return a.p[f] - b.p[f]; }).slice(0, 8);
          dyn.innerHTML = list.map(function (s, i) { return row(s, i, null); }).join('');
          setStatus(list.length ? '' : 'Não há postos ' + (state.now ? 'abertos agora ' : '') + 'com este combustível neste distrito.');
        }
        dyn.hidden = !list.length;
      }).catch(function () { setStatus('Não foi possível carregar os postos. Tenta de novo.'); });
    }

    function exact() {
      if (!navigator.geolocation) { setStatus('O teu browser não deixa saber a localização. Escolhe o distrito.'); return; }
      setStatus('A pedir a tua localização…');
      navigator.geolocation.getCurrentPosition(function (pos) {
        state.origin = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'ti', approx: false };
        state.district = ''; if (sel) sel.value = '';
        render();
      }, function () { setStatus('Sem acesso à localização. Escolhe o distrito na lista.'); }, { timeout: 10000, maximumAge: 300000 });
    }
    function bindExact() { var b = status.querySelector('[data-exact]'); if (b) b.addEventListener('click', exact); }

    fuelBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.fuel = b.getAttribute('data-f');
        fuelBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        track('escolher_combustivel', { combustivel: FUEL_NAMES[state.fuel] || state.fuel });
        render();
      });
    });
    sortBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.sort = b.getAttribute('data-s');
        sortBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        render();
      });
    });
    if (nowBtn) { nowBtn.hidden = false; nowBtn.addEventListener('click', function () {
      state.now = !state.now; nowBtn.setAttribute('aria-pressed', state.now ? 'true' : 'false'); if (state.now) track('filtrar_postos', { filtro: 'aberto' }); setStatus(''); render(); }); }
    if (sel) sel.addEventListener('change', function () { state.district = sel.value; state.origin = null; track('escolher_distrito', { distrito: sel.value || 'portugal' }); render(); });
    var nearBtn = box.querySelector('[data-near]');
    if (nearBtn) nearBtn.addEventListener('click', function () { track('perto_de_mim', { origem: location.pathname }); exact(); });

    // Zona aproximada al entrar: Cloudflare la deduce de la conexión; no se pide permiso ni se guarda nada.
    if (box.hasAttribute('data-auto-locate')) {
      fetch('/api/onde', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (z) {
        if (!z || z.country !== 'PT' || typeof z.lat !== 'number' || state.origin || state.district) return;
        state.origin = { lat: z.lat, lon: z.lon, label: z.city || 'ti', approx: true };
        render();
      }).catch(function () {});
    }
  });

  // Menú del móvil: se cierra al elegir, con Escape o tocando fuera; bloquea el scroll de detrás.
  document.querySelectorAll('[data-menu]').forEach(function (menu) {
    var summary = menu.querySelector('summary');
    function close() { menu.open = false; }
    menu.addEventListener('toggle', function () {
      document.body.classList.toggle('menu-open', menu.open);
      summary.setAttribute('aria-expanded', menu.open ? 'true' : 'false');
    });
    summary.setAttribute('aria-expanded', 'false');
    menu.querySelectorAll('.panel a').forEach(function (a) { a.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { close(); summary.focus(); } });
    document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) close(); });
    window.matchMedia('(min-width: 921px)').addEventListener('change', function (m) { if (m.matches) close(); });
  });

  // «Como chegar»: en Android, un enlace geo: hace que el sistema muestre «Abrir con» con las apps
  // instaladas (Maps, Waze, Uber…). En iPhone y en el ordenador no hay nada parecido, así que
  // se ofrece una hoja propia. Sin JavaScript el enlace sigue abriendo Google Maps.
  var ua = navigator.userAgent;
  var isAndroid = /Android/i.test(ua);
  var isApple = /iPhone|iPad|iPod|Macintosh/i.test(ua);
  var touch = window.matchMedia('(pointer: coarse)').matches;
  var routeDialog = null;
  function routeApps(lat, lon, name) {
    var ll = lat + ',' + lon;
    var apps = [
      { t: 'Google Maps', d: 'Rota no Google Maps', bg: '#1A73E8', u: 'https://www.google.com/maps/dir/?api=1&destination=' + ll + '&travelmode=driving',
        i: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>' },
      { t: 'Waze', d: 'Navegar com o Waze', bg: '#33CCFF', u: 'https://waze.com/ul?ll=' + ll + '&navigate=yes',
        i: '<path d="M5 15a7 7 0 1 1 13.5-2.6c.4 1.3 1.5 1.9 1.5 3.1 0 1.5-1.6 2.5-3 2.5H9c-2.2 0-4-1.3-4-3z"/><circle cx="10" cy="11" r=".6" fill="currentColor"/><circle cx="14.5" cy="11" r=".6" fill="currentColor"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="16" cy="19.5" r="1.4"/>' }
    ];
    if (isApple) apps.push({ t: 'Apple Mapas', d: 'Rota nos Mapas da Apple', bg: '#34C759', u: 'https://maps.apple.com/?daddr=' + ll + '&dirflg=d',
      i: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>' });
    return apps;
  }
  function openRoute(link) {
    var lat = link.getAttribute('data-lat'), lon = link.getAttribute('data-lon'), name = link.getAttribute('data-name') || '';
    if (!routeDialog) {
      routeDialog = document.createElement('dialog');
      routeDialog.className = 'route';
      routeDialog.setAttribute('aria-labelledby', 'route-t');
      document.body.appendChild(routeDialog);
      routeDialog.addEventListener('click', function (e) {
        var chosen = e.target.closest('ul a');
        if (chosen) track('rota_app', { app: (chosen.querySelector('span:last-child') || chosen).firstChild.textContent.trim() });
        if (e.target === routeDialog || e.target.closest('[data-close]') || e.target.closest('ul a')) routeDialog.close();
      });
    }
    routeDialog.innerHTML = '<div class="sheet"><div class="grab" aria-hidden="true"></div><h2 id="route-t">Como chegar</h2><p class="to">' + esc(name) + '</p><ul>' +
      routeApps(lat, lon, name).map(function (a) {
        return '<li><a href="' + esc(a.u) + '"' + (touch ? '' : ' target="_blank"') + ' rel="noopener"><span class="ico" style="background:' + a.bg + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + a.i + '</svg></span><span>' + a.t + '<small>' + a.d + '</small></span></a></li>';
      }).join('') + '</ul><button type="button" class="btn btn-line close" data-close>Cancelar</button></div>';
    routeDialog.showModal();
  }
  document.querySelectorAll('[data-route]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      track('como_chegar', { posto: link.getAttribute('data-name') || '', origem: location.pathname });
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      var ll = link.getAttribute('data-lat') + ',' + link.getAttribute('data-lon');
      if (isAndroid) {
        e.preventDefault();
        window.location.href = 'geo:' + ll + '?q=' + ll + '(' + encodeURIComponent(link.getAttribute('data-name') || '') + ')';
      } else if (typeof HTMLDialogElement === 'function') {
        e.preventDefault();
        openRoute(link);
      }
    });
  });

  // Periodo de los gráficos (cada periodo ya viene dibujado).
  document.querySelectorAll('[data-periods]').forEach(function (box) {
    var btns = box.querySelectorAll('.chips button');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-p');
        btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        box.querySelectorAll('[data-period]').forEach(function (c) { c.hidden = c.getAttribute('data-period') !== p; });
      });
    });
  });

  // Cookies de Google Analytics: sin «Aceitar» no se descarga nada de Google.
  // La elección se guarda en localStorage («ah-consent» = «granted|fecha» o «denied|fecha») y
  // caduca: se vuelve a preguntar a los 13 meses si aceptó y a los 6 meses si rechazó.
  var GA = document.body.getAttribute('data-ga');
  var banner = document.querySelector('[data-consent]');
  if (GA && banner) {
    var KEY = 'ah-consent';
    var DAY = 864e5;
    var MAX_AGE = { granted: 395 * DAY, denied: 182 * DAY };
    var gaLoaded = false;
    var readChoice = function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) {}
      var m = /^(granted|denied)\|(\d+)$/.exec(raw || '');
      if (!m || Date.now() - +m[2] > MAX_AGE[m[1]]) return null;
      return m[1];
    };
    var saveChoice = function (v) { try { localStorage.setItem(KEY, v + '|' + Date.now()); } catch (e) {} };
    var loadGA = function () {
      if (gaLoaded) return;
      gaLoaded = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
      window.gtag('js', new Date());
      window.gtag('config', GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA);
      document.head.appendChild(s);
    };
    var clearGA = function () {
      var host = location.hostname;
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        if (!/^_ga/.test(name)) return;
        [host, '.' + host, ''].forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      });
    };
    var choose = function (v) {
      saveChoice(v);
      banner.hidden = true;
      if (v === 'granted') { loadGA(); return; }
      if (gaLoaded) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      clearGA();
    };
    banner.querySelectorAll('[data-consent-choice]').forEach(function (b) {
      b.addEventListener('click', function () { choose(b.getAttribute('data-consent-choice')); });
    });
    document.querySelectorAll('[data-consent-open]').forEach(function (b) {
      b.addEventListener('click', function () { banner.hidden = false; banner.querySelector('button').focus(); });
    });
    var choice = readChoice();
    if (choice === 'granted') loadGA();
    else if (choice !== 'denied') banner.hidden = false;
  }

  // Con AdSense, el aviso de consentimiento es el de Google: «Preferências de cookies» lo vuelve a abrir.
  if (document.body.hasAttribute('data-ads')) {
    try { localStorage.removeItem('ah-consent'); } catch (e) {}
    document.querySelectorAll('[data-consent-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        window.googlefc = window.googlefc || {};
        window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
        window.googlefc.callbackQueue.push(function () { window.googlefc.showRevocationMessage(); });
      });
    });
  }
})();
