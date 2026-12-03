try { localStorage.clear(); } catch (e) {}
// Layout de celular forçado (como em Configurações → Interface → Celular)
try { localStorage.setItem("boletimMaker.layout", "celular"); } catch (e) {}
(function () { var st = window.setTimeout; window.setTimeout = function (f, d) { if (d === 400 && typeof f === "function") { f(); return 0; } return st.apply(window, arguments); }; })();
// O "voltar" do navegador (history.back) é uma navegação: no relógio simulado
// do Edge sem janela (--virtual-time-budget) ela fica pendente e o teste trava.
// Aqui ela vira um popstate logo em seguida. O comportamento real foi
// conferido com o Edge em tempo real (as 48 verificações passaram).
(function () {
  history.pushState = function () {};
  history.back = function () { setTimeout(function () { window.dispatchEvent(new PopStateEvent("popstate")); }, 0); };
})();
