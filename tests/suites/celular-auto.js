/* Layout de celular automático pela largura da tela (janela de 600 px, sem
   escolha em Configurações): é o caso do Chrome do celular com "site para
   computador" ligado, que se diz computador mas tem tela de celular. */
var R = []; window.addEventListener("error", function (e) { R.push("ERRO JS: " + e.message + " linha " + e.lineno); });
function ok(name, cond, extra) { R.push((cond ? "OK   " : "FALHA") + " " + name + (extra != null && !cond ? " — " + extra : "")); }
function $(s) { return document.querySelector(s); }
setTimeout(function () {
  var h = document.documentElement;
  ok("sem escolha guardada", localStorage.getItem("boletimMaker.layout") === null);
  ok("tela estreita liga o layout de celular", h.classList.contains("layout-celular"), "largura " + innerWidth);
  ok("navegação de baixo aparece", getComputedStyle($("#mobNav")).display === "flex");
  ok("variáveis saem da barra de cima", $("#varsBar").parentNode === document.body && getComputedStyle($("#varsBar")).display === "none");
  ok("barra de cima numa linha só", $("#toolbar").offsetHeight < 80, $("#toolbar").offsetHeight + " px");
  var wrap = $("#workspaceScaleWrap").getBoundingClientRect(), p = $("#page1").getBoundingClientRect();
  ok("folha cabe na largura", p.left >= wrap.left - 1 && p.right <= wrap.right + 1, Math.round(p.left) + "–" + Math.round(p.right));
  var pre = document.createElement("pre"); pre.id = "maout"; pre.textContent = R.join("\n"); document.body.appendChild(pre);
}, 1500);
