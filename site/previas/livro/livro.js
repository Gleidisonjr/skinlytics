// Três comportamentos pequenos: menu no celular, "mostrar todo o código" e marcação da seção atual no sumário.
(function () {
  var menu = document.querySelector('.botao-menu'), lateral = document.getElementById('lateral');
  if (menu) menu.addEventListener('click', function () {
    var aberto = lateral.classList.toggle('aberta');
    menu.setAttribute('aria-expanded', aberto);
  });
  var botao = document.querySelector('.abre-codigo'), blocos = document.querySelectorAll('details.codigo');
  if (botao) {
    if (!blocos.length) botao.hidden = true;
    botao.addEventListener('click', function () {
      var abrir = botao.getAttribute('aria-pressed') !== 'true';
      blocos.forEach(function (d) { d.open = abrir; });
      botao.setAttribute('aria-pressed', abrir);
      botao.textContent = abrir ? 'Ocultar todo o código' : 'Mostrar todo o código';
    });
  }
  var links = document.querySelectorAll('.sumario a');
  if (links.length && 'IntersectionObserver' in window) {
    var mapa = {};
    links.forEach(function (a) { mapa[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { links.forEach(function (a) { a.classList.remove('atual'); }); mapa[e.target.id].classList.add('atual'); }
      });
    }, { rootMargin: '0px 0px -70% 0px' });
    document.querySelectorAll('main h2[id]').forEach(function (h) { obs.observe(h); });
  }
})();
