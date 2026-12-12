(function(){
"use strict";
var theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
document.documentElement.dataset.theme = theme;
var themeBtn = document.getElementById("themeBtn");
function pintarTema(){ themeBtn.textContent = document.documentElement.dataset.theme === "light" ? "☾" : "☀"; }
pintarTema();
themeBtn.addEventListener("click", function(){
  document.documentElement.dataset.theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  pintarTema();
});

var MATCHES = (window.MATCHES || []).slice().sort(function(a,b){ return a.date < b.date ? -1 : 1; });
var PROXIMOS = [];
var filtro = { condicion: "todos", anio: "todos", torneo: "todos" };

function resultado(m){ return m.gf > m.ga ? "G" : (m.gf === m.ga ? "E" : "P"); }
function filtrar(list, cond){
  return list.filter(function(m){
    if (cond && m.homeAway !== cond) return false;
    if (filtro.anio !== "todos" && m.date.slice(0,4) !== filtro.anio) return false;
    if (filtro.torneo !== "todos" && m.league !== filtro.torneo) return false;
    return true;
  });
}
function stats(list){
  var pj = list.length, pg = 0, pe = 0, pp = 0, gf = 0, ga = 0, clean = 0, pts = 0, yell = 0, red = 0, cardData = 0;
  var best = 0, cur = 0;
  list.forEach(function(m){
    if (m.gf > m.ga) { pg++; pts += 3; } else if (m.gf === m.ga) { pe++; pts += 1; } else pp++;
    gf += m.gf; ga += m.ga;
    if (typeof m.yellow === "number") { cardData++; yell += m.yellow; red += (m.red || 0); }
    if (m.ga === 0) clean++;
    cur = m.gf >= m.ga ? cur + 1 : 0;
    if (cur > best) best = cur;
  });
  var actual = 0;
  for (var i = list.length - 1; i >= 0; i--){ if (list[i].gf >= list[i].ga) actual++; else break; }
  var goleadores = {};
  list.forEach(function(m){
    (m.scorers || []).forEach(function(s){ if (!s.ownGoal) goleadores[s.player] = (goleadores[s.player] || 0) + 1; });
  });
  var top = Object.keys(goleadores).map(function(k){ return [k, goleadores[k]]; }).sort(function(a,b){ return b[1]-a[1] || a[0].localeCompare(b[0]); })[0];
  return { pj:pj, pg:pg, pe:pe, pp:pp, pts:pts, yell:yell, red:red, cardData:cardData, inv:pg+pe, clean:clean, gf:gf, ga:ga, best:best, actual:actual, top:top || null };
}
function fmtFecha(iso){
  var p = iso.split("-");
  return p[2] + "/" + p[1] + "/" + p[0];
}
function tarjeta(n, l){ return '<div class="tarjeta"><div class="n">' + n + '</div><div class="l">' + l + '</div></div>'; }

function renderProximos(){
  var el = document.getElementById("proximos");
  if (!el) return;
  if (!PROXIMOS.length){ el.innerHTML = ""; return; }
  var html = "<h2>próximos partidos</h2><table><tbody>";
  PROXIMOS.forEach(function(m){
    html += "<tr><td>" + fmtFecha(m.date) + "</td><td>" + m.opponent + "</td><td>" +
      (m.homeAway === "home" ? "local" : "visitante") + "</td><td class='goleador'>" +
      (m.league === "arg.copa" ? "Copa Argentina" : m.league === "conmebol.libertadores" ? "Copa Libertadores" : m.league === "conmebol.sudamericana" ? "Copa Sudamericana" : "Liga Profesional") + (m.venue ? " · " + m.venue : "") +
      "</td></tr>";
  });
  html += "</tbody></table><p class='fuente'>Fixture en vivo de ESPN al abrir la app; estos partidos todavía no se jugaron.</p>";
  el.innerHTML = html;
}
function render(){
  renderProximos();
  var base = filtrar(MATCHES, null);
  var local = filtrar(MATCHES, "home");
  var visita = filtrar(MATCHES, "away");
  var sT = stats(base), sL = stats(local), sV = stats(visita);

  document.getElementById("resumen").innerHTML =
    '<div class="tarjetas">' +
    tarjeta(sT.pj, "partidos") + tarjeta(sT.pg + "-" + sT.pe + "-" + sT.pp, "ganados-empates-perdidos") +
    tarjeta(sT.gf + "-" + sT.ga, "goles a favor-en contra") +
    tarjeta(sT.clean, "sin recibir goles") +
    tarjeta(sT.pts, "puntos en total") +
    tarjeta(sL.pts, "puntos de local") +
    tarjeta(sV.pts, "puntos de visitante") +
    tarjeta(sT.inv, "invictos") +
    tarjeta(sT.best, "mejor racha invicta") +
    "</div>";

  function bloque(titulo, s){
    var topTxt = s.top ? (s.top[0] + " · " + s.top[1] + " goles") : "sin dato de goleadores en la fuente";
    return "<h2>" + titulo + "</h2><table><tbody>" +
      "<tr><td>jugados</td><td>" + s.pj + "</td></tr>" +
      "<tr><td>puntos (3 por victoria, 1 por empate)</td><td>" + s.pts + "</td></tr>" +
      "<tr><td>amonestaciones (amarillas / rojas)</td><td>" + (s.cardData ? (s.yell + " / " + s.red) : "sin dato en la fuente") + "</td></tr>" +
      "<tr><td>ganados / empatados / perdidos</td><td>" + s.pg + " / " + s.pe + " / " + s.pp + "</td></tr>" +
      "<tr><td>invictos</td><td>" + s.inv + " (mejor racha: " + s.best + " · racha actual: " + s.actual + ")</td></tr>" +
      "<tr><td>sin recibir goles</td><td>" + s.clean + "</td></tr>" +
      "<tr><td>goles a favor / en contra</td><td>" + s.gf + " / " + s.ga + "</td></tr>" +
      "<tr><td>máximo goleador</td><td>" + topTxt + "</td></tr>" +
      "</tbody></table>";
  }
  document.getElementById("stats").innerHTML =
    bloque("en total", sT) + bloque("de local", sL) + bloque("de visitante", sV);

  // lista cronológica descendente (últimos primero)
  var lista = base.slice().reverse();
  document.getElementById("listaTitulo").textContent = "partidos (" + lista.length + ")";
  document.getElementById("vacio").hidden = lista.length > 0;
  var html = '<table><thead><tr><th>fecha</th><th>rival</th><th>condición</th><th>resultado</th><th>goles de Argentinos</th><th>amonestaciones</th></tr></thead><tbody>';
  lista.forEach(function(m){
    var r = resultado(m);
    var cls = r === "G" ? "g" : (r === "E" ? "e" : "p");
    var scorers = (m.scorers || []).filter(function(s){ return !s.ownGoal; }).map(function(s){ return s.player + " " + s.minute; }).join(", ");
    var og = (m.scorers || []).filter(function(s){ return s.ownGoal; }).length;
    var detalle = scorers || (m.gf === 0 ? "" : "sin detalle de goleadores en la fuente");
    if (og) detalle += (detalle ? " · " : "") + og + " en contra";
    var cardsTxt = typeof m.yellow === "number" ? (m.yellow + " amarillas" + (m.red ? ", " + m.red + " rojas" : "") + ((m.cards && m.cards.length) ? " · " + m.cards.join(", ") : "")) : "sin dato en la fuente";
    html += "<tr><td>" + fmtFecha(m.date) + "</td><td>" + m.opponent + "</td><td>" + (m.homeAway === "home" ? "local" : "visitante") +
      "</td><td class='res " + cls + "'>" + r + " " + m.gf + "-" + m.ga + "</td><td class='goleador'>" + detalle + "</td><td class='goleador'>" + cardsTxt + "</td></tr>";
  });
  html += "</tbody></table>";
  document.getElementById("lista").innerHTML = html;

  if (MATCHES.length){
    document.getElementById("fuente").textContent =
      "fuente: ESPN (API pública) — Liga Profesional, Copa Argentina, Copa Libertadores y Copa Sudamericana. " +
      MATCHES.length + " partidos del " + fmtFecha(MATCHES[0].date) + " al " + fmtFecha(MATCHES[MATCHES.length-1].date) + ". " +
      "En 3 partidos de Copa Argentina ESPN no trae el detalle de goleadores; ahí la app lo indica y esos goles no cuentan para el máximo goleador. " +
      "Los goles en contra (jugador rival que convierte en contra de Argentinos) no cuentan como gol de un jugador de Argentinos. " + (window.__ACTUALIZACION || "");
  }
}

function conectarGrupo(id, clave){
  var el = document.getElementById(id);
  el.addEventListener("click", function(ev){
    var b = ev.target.closest("button"); if (!b) return;
    el.querySelectorAll("button").forEach(function(x){ x.classList.remove("activo"); });
    b.classList.add("activo");
    filtro[clave] = b.dataset.v;
    render();
  });
}
conectarGrupo("fCondicion", "condicion");
conectarGrupo("fTorneo", "torneo");

// años disponibles
function construirAnios(){
  var anios = {};
  MATCHES.forEach(function(m){ anios[m.date.slice(0,4)] = true; });
  var fAnio = document.getElementById("fAnio");
  var htmlA = '<button data-v="todos" class="activo">Todos los años</button>';
  Object.keys(anios).sort().forEach(function(y){ htmlA += '<button data-v="' + y + '">' + y + "</button>"; });
  fAnio.innerHTML = htmlA;
}
construirAnios();
conectarGrupo("fAnio", "anio");

// r1: rueda desplaza el contenido (main), botón lateral alterna tema
function desplazar(dy){ var m=document.querySelector("main"); if(m) m.scrollBy(0,dy); else window.scrollBy(0,dy); }
window.addEventListener("scrollDown", function(){ desplazar(120); });
window.addEventListener("scrollUp", function(){ desplazar(-120); });
window.addEventListener("sideClick", function(){ themeBtn.click(); });

render();

// --- Actualización en vivo desde ESPN (API pública, CORS abierto verificado) ---
// Al abrir la app consulta el fixture del año en curso y el siguiente
// (Liga Profesional arg.1, Copa Argentina arg.copa, Copa Libertadores
// conmebol.libertadores y Copa Sudamericana conmebol.sudamericana, equipo id 3) y suma
// SOLO los partidos ya terminados que no estén en data.js histórico.
// Los históricos conservan goleadores/tarjetas; los nuevos en vivo entran
// sin ese detalle (el schedule de ESPN no lo trae) y la app lo indica.
function clavePartido(m){ return m.date + "|" + m.league + "|" + (m.opponent||"").toLowerCase(); }
function fusionarLive(eventos, league){
  var claves = {};
  MATCHES.forEach(function(m){ claves[clavePartido(m)] = true; });
  PROXIMOS.forEach(function(m){ claves[clavePartido(m)] = true; });
  var nuevos = 0;
  (eventos || []).forEach(function(ev){
    try {
      var comp = (ev.competitions || [])[0];
      if (!comp || !comp.status || !comp.status.type) return;
      var estado = comp.status.type.state;
      var arg = null, rival = null;
      (comp.competitors || []).forEach(function(c){
        if (String(c.id) === "3") arg = c; else rival = c;
      });
      if (!arg || !rival) return;
      var base = {
        date: String(ev.date).slice(0,10),
        league: league,
        homeAway: arg.homeAway === "home" ? "home" : "away",
        opponent: rival.team.displayName,
        venue: comp.venue && comp.venue.fullName ? comp.venue.fullName : ""
      };
      if (estado === "pre") {
        if (claves[clavePartido(base)]) return;
        PROXIMOS.push(base); claves[clavePartido(base)] = true;
        return;
      }
      if (estado !== "post") return;
      base.gf = arg.score && typeof arg.score.value === "number" ? arg.score.value : parseInt(arg.score.displayValue,10);
      base.ga = rival.score && typeof rival.score.value === "number" ? rival.score.value : parseInt(rival.score.displayValue,10);
      base.scorers = [];
      if (isNaN(base.gf) || isNaN(base.ga)) return;
      if (claves[clavePartido(base)]) return;
      MATCHES.push(base); claves[clavePartido(base)] = true; nuevos++;
    } catch(e) {}
  });
  return nuevos;
}
(function actualizarEnVivo(){
  var anio = new Date().getFullYear();
  var ligas = ["arg.1", "arg.copa", "conmebol.libertadores", "conmebol.sudamericana"];
  var temporadas = [anio, anio + 1];
  var pedidos = [];
  ligas.forEach(function(lg){
    temporadas.forEach(function(y){
      pedidos.push(fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/" + lg + "/teams/3/schedule?season=" + y).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){ return { lg: lg, d: d }; }).catch(function(){ return { lg: lg, d: null }; }));
    });
  });
  Promise.all(pedidos).then(function(res){
    var total = 0, ok = 0;
    res.forEach(function(x){ if (x.d && x.d.events){ ok++; total += fusionarLive(x.d.events, x.lg); } });
    MATCHES.sort(function(a,b){ return a.date < b.date ? -1 : 1; });
    PROXIMOS.sort(function(a,b){ return a.date < b.date ? -1 : 1; });
    if (total > 0){
      window.__ACTUALIZACION = "Actualización en vivo (ESPN, al abrir la app): se sumaron " + total + " partido(s) terminado(s) nuevo(s), sin detalle de goleadores/tarjetas en la fuente en vivo.";
      construirAnios(); render();
    } else if (ok > 0) {
      window.__ACTUALIZACION = "Actualización en vivo (ESPN, al abrir la app): sin partidos terminados nuevos desde el histórico; los próximos se muestran arriba si el fixture los trae.";
      render();
    } else {
      window.__ACTUALIZACION = "No se pudo consultar ESPN en vivo al abrir; se muestra el histórico cargado.";
      render();
    }
  });
})();
})();
