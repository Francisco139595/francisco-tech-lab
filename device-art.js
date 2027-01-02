(() => {
  const L = '#3ff5cf', D = '#123a40', S = '#071a1f', W = '#eafffa', G = '#8dff6a', Y = '#ffc94a', R = '#ff5d6c', M = '#9fb8bd', K = '#c9914e', PCB = '#14663f', CU = '#e0a458';
  const r = (x, y, w, h, rx = 4, f = D, s = L, sw = 2.5, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${extra}/>`;
  const c = (x, y, rad, f = D, s = L, sw = 2.5, extra = '') => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${extra}/>`;
  const p = (d, f = 'none', s = L, sw = 2.5, extra = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const t = (x, y, txt, size = 14, f = W) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${size}" font-weight="700" fill="${f}">${txt}</text>`;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const apps = (x, y, cols, rows, size, gap) => {
    const col = ['#3ff5cf', '#ffc94a', '#ff5d6c', '#6ab7ff', '#8dff6a', '#c59bff'];
    return many(cols * rows, i => r(x + (i % cols) * (size + gap), y + Math.floor(i / cols) * (size + gap), size, size, size / 3.5, col[i % 6], 'none', 0));
  };
  const chip = (x, y, w, h) => r(x, y, w, h, 2, '#10181a', M, 1.2);
  const screw = (x, y) => c(x, y, 3, M, '#53686c', 1) + p(`M${x - 2} ${y}h4`, 'none', '#243436', 1);
  const fan = (x, y, rad) => c(x, y, rad, '#0d2429', M, 2) + `<g class="da-spin" style="transform-origin:${x}px ${y}px">` + many(7, i => `<path transform="rotate(${i * 51.4} ${x} ${y})" d="M${x} ${y}q${rad * .55} ${-rad * .2} ${rad * .55} ${-rad * .7}q${-rad * .45} ${rad * .05} ${-rad * .55} ${rad * .7}z" fill="${M}"/>`) + '</g>' + c(x, y, rad * .22, D, L, 1.5);
  const cell = (x, y, w, h, label) => r(x, y, w, h, 6, '#2b3033', M, 2) + r(x + 5, y + 5, w - 10, 8, 2, Y, 'none', 0) + t(x + w / 2, y + h / 2 + 8, label, 10, M);

  /* Equipos vistos de frente, en un lienzo de 360 x 200 */
  const device = {
    Laptop: () =>
      r(88, 24, 184, 122, 10, '#1b4a52') + r(97, 33, 166, 104, 3, S, 'none', 0) + c(180, 28.5, 2, M, 'none', 0) +
      r(107, 43, 146, 14, 3, '#10343b', 'none', 0) + c(114, 50, 2.5, R, 'none', 0) + c(122, 50, 2.5, Y, 'none', 0) + c(130, 50, 2.5, G, 'none', 0) + apps(112, 66, 7, 2, 14, 6) + r(130, 112, 100, 12, 6, '#10343b', 'none', 0) +
      p('M88 146H272L306 184H54Z', '#1f555d') + p('M54 184H306V188Q306 195 296 195H64Q54 195 54 188Z', D) +
      many(3, row => many(13, i => r(96 - row * 8 + i * (13 + row * 1.25), 151 + row * 7.5, 10 + row, 5, 1, S, 'none', 0))) + r(156, 174, 48, 8, 2, S, L, 1),
    Celular: () =>
      r(129, 8, 102, 190, 18, '#1b4a52', L, 3) + r(136, 15, 88, 176, 12, S, 'none', 0) + r(162, 19, 36, 9, 5, '#000', 'none', 0) + c(190, 23.5, 2.2, '#24515a', 'none', 0) +
      t(180, 52, '9:41', 17) + apps(146, 66, 3, 4, 18, 7) + r(144, 164, 72, 22, 8, '#10343b', 'none', 0) + apps(151, 168, 3, 1, 14, 8) +
      r(231, 58, 5, 30, 2, L, 'none', 0) + r(124, 48, 5, 18, 2, L, 'none', 0) + r(124, 72, 5, 18, 2, L, 'none', 0),
    Tablet: () =>
      r(62, 26, 236, 164, 16, '#1b4a52', L, 3) + r(76, 38, 208, 140, 5, S, 'none', 0) + c(69, 108, 2.8, M, 'none', 0) +
      t(180, 66, '9:41', 20) + apps(104, 80, 5, 2, 24, 8) + r(130, 150, 100, 20, 8, '#10343b', 'none', 0) + apps(142, 154, 4, 1, 12, 9) +
      p('M311 40L323 40L323 168L317 186L311 168Z', '#d9eef0', L, 1.5) + p('M311 58h12', 'none', D, 2),
    PC: () =>
      r(34, 34, 182, 116, 8, '#1b4a52') + r(43, 43, 164, 98, 2, S, 'none', 0) + apps(54, 53, 2, 3, 15, 8) + r(110, 60, 84, 60, 4, '#10343b', L, 1) + p('M110 74h84', 'none', L, 1) + r(43, 130, 164, 11, 0, '#10343b', 'none', 0) +
      p('M112 150L104 172H146L138 150Z', D) + r(88, 171, 74, 7, 3) +
      r(232, 26, 92, 160, 8, '#1b4a52') + r(242, 38, 72, 13, 2, S, M, 1) + r(242, 56, 72, 13, 2, S, M, 1) + c(278, 90, 10, S, L, 2) + p('M278 83v7', 'none', L, 2) + c(278, 90, 6, 'none', L, 1.5) + many(6, i => p(`M248 ${120 + i * 9}h60`, 'none', S, 4)) + c(248, 90, 2.5, G, 'none', 0) +
      p('M46 182H204L214 198H36Z', '#1f555d', L, 2) + many(2, row => many(14, i => r(52 + i * 11 - row * 3, 185 + row * 6, 8, 4, 1, S, 'none', 0))),
    Bocina: () =>
      r(118, 10, 124, 188, 24, '#1b4a52', L, 3) + r(130, 36, 100, 150, 14, '#0c252a', 'none', 0) +
      many(3, i => c(156 + i * 24, 23, 6, S, L, 1.5)) + p('M153 23h6M180 20v6M177 23h6M201 23h6', 'none', W, 1.5) +
      c(180, 68, 24, '#2b3033', M, 3) + c(180, 68, 11, '#10181a', L, 2) +
      c(180, 137, 42, '#2b3033', M, 4) + c(180, 137, 31, '#171d1f', L, 2) + c(180, 137, 13, '#3a4448', M, 2) +
      `<g class="da-wave">${p('M262 70q16 34 0 68M280 56q27 48 0 96M98 70q-16 34 0 68M80 56q-27 48 0 96', 'none', L, 4)}</g>`,
    Consola: () =>
      r(72, 14, 216, 54, 10, '#173f46') + p('M86 30h80', 'none', S, 6) + c(264, 41, 8, S, L, 2) + p('M86 52h130', 'none', L, 1.5) + c(246, 41, 2.5, G, 'none', 0) +
      p('M116 80Q180 68 244 80Q284 86 298 142Q312 196 280 198Q260 198 236 162Q228 154 214 154H146Q132 154 124 162Q100 198 80 198Q48 196 62 142Q76 86 116 80Z', '#245f68', L, 3) +
      p('M106 105h14v-13h16v13h14v16h-14v13h-16v-13h-14Z', S, W, 2) +
      c(234, 96, 9, Y, S, 2) + c(216, 114, 9, '#6ab7ff', S, 2) + c(252, 114, 9, R, S, 2) + c(234, 132, 9, G, S, 2) +
      c(153, 138, 15, S, L, 2) + c(153, 138, 8, '#3a4448', M, 1.5) + c(204, 138, 15, S, L, 2) + c(204, 138, 8, '#3a4448', M, 1.5) + r(158, 92, 44, 22, 6, S, L, 1.5)
  };

  /* Equipos abiertos: cada uno con sus propias piezas */
  const open = {
    Laptop: () =>
      r(62, 22, 236, 166, 12, '#173238') + r(78, 34, 204, 62, 4, PCB, '#2fae72', 1.5) + p('M90 46h40v24h30M180 40v30h60M100 86h70', 'none', CU, 1.5) +
      fan(108, 65, 26) + chip(160, 50, 30, 30) + p('M134 58h20q8 0 8 8', 'none', CU, 6) + r(212, 40, 60, 14, 2, '#0f4a2e', G, 1.5) + r(212, 62, 60, 14, 2, '#0f4a2e', G, 1.5) + many(5, i => chip(217 + i * 11, 43, 8, 8) + chip(217 + i * 11, 65, 8, 8)) +
      cell(88, 108, 184, 68, 'BATERÍA') + screw(70, 30) + screw(290, 30) + screw(70, 180) + screw(290, 180),
    Celular: () =>
      r(124, 6, 112, 192, 18, '#173238', L, 3) + r(134, 16, 92, 62, 6, PCB, '#2fae72', 1.5) + c(153, 35, 12, '#10181a', M, 2) + c(153, 35, 5, '#1d3f66', 'none', 0) + c(153, 63, 9, '#10181a', M, 2) + chip(176, 27, 24, 24) + chip(206, 24, 13, 13) + chip(176, 58, 40, 10) +
      cell(136, 82, 88, 82, 'BATERÍA') + p('M168 78v10M194 78v12', 'none', CU, 7) + r(138, 170, 84, 20, 4, PCB, '#2fae72', 1.5) + r(167, 182, 26, 6, 3, M, 'none', 0) + p('M148 170v-7q0-6 8-6', 'none', CU, 4) + screw(132, 12) + screw(228, 12) + screw(132, 192) + screw(228, 192),
    Tablet: () =>
      r(62, 24, 236, 166, 16, '#173238', L, 3) + cell(74, 38, 82, 138, 'BATERÍA') + cell(204, 38, 82, 138, 'BATERÍA') + r(162, 38, 36, 138, 4, PCB, '#2fae72', 1.5) + chip(167, 68, 26, 26) + chip(169, 104, 22, 16) + chip(169, 130, 22, 10) + c(180, 50, 6, '#10181a', M, 2) + p('M156 108h8M196 108h8', 'none', CU, 8),
    PC: () =>
      r(84, 6, 192, 192, 8, '#1b4a52') + r(96, 18, 134, 132, 4, PCB, '#2fae72', 1.5) + p('M106 30h30v60h70M106 138h90v-18', 'none', CU, 1.5) +
      r(120, 32, 56, 56, 4, '#2b3033', M, 2) + fan(148, 60, 25) + many(4, i => r(188 + i * 9, 28, 6, 70, 1, '#0f4a2e', G, 1.2)) +
      r(102, 106, 118, 30, 4, '#2b3033', L, 2) + fan(130, 121, 12) + fan(164, 121, 12) + t(200, 125, 'GPU', 10, M) +
      r(96, 156, 84, 34, 3, '#2b3033', M, 2) + t(138, 177, 'FUENTE', 10, M) + r(236, 18, 32, 52, 2, '#2b3033', M, 2) + r(236, 76, 32, 52, 2, '#2b3033', M, 2) + p('M180 168q40 0 40-20M180 178q68 0 68-48', 'none', Y, 2.5),
    Bocina: () =>
      r(108, 8, 144, 190, 24, '#173238', L, 3) + c(180, 60, 30, '#3a4448', M, 3) + c(180, 60, 19, '#10181a', CU, 5) + c(180, 60, 7, M, 'none', 0) +
      r(122, 98, 56, 38, 3, PCB, '#2fae72', 1.5) + chip(129, 106, 18, 16) + c(160, 110, 6, '#1d3f66', M, 1.5) + c(166, 126, 5, '#1d3f66', M, 1.5) +
      cell(186, 98, 54, 38, 'PILA') + c(180, 164, 28, '#3a4448', M, 3) + c(180, 164, 17, '#10181a', CU, 5) + c(180, 164, 6, M, 'none', 0) +
      p('M168 88q-30 2-24 10M172 136q-20 12-10 22', 'none', R, 2.5) + p('M192 88q30 2 22 12M188 136q28 8 10 22', 'none', Y, 2.5),
    Consola: () =>
      p('M116 34Q180 18 244 34Q290 42 304 114Q318 196 276 196Q256 196 232 150Q224 140 210 140H150Q136 140 128 150Q104 196 84 196Q42 196 56 114Q70 42 116 34Z', '#173238', L, 3) +
      p('M110 48Q180 34 250 48L268 108L222 130H138L92 108Z', PCB, '#2fae72', 1.5) + p('M120 70h40v30h50v-44h30', 'none', CU, 1.5) + chip(162, 60, 36, 28) + chip(174, 104, 22, 14) +
      many(2, i => r(112 + i * 108, 74, 30, 30, 4, '#2b3033', M, 2) + c(127 + i * 108, 89, 10, '#10181a', L, 2)) +
      c(84, 152, 17, '#2b3033', M, 2) + c(276, 152, 17, '#2b3033', M, 2) + c(84, 152, 6, CU, 'none', 0) + c(276, 152, 6, CU, 'none', 0) + r(146, 112, 22, 24, 3, '#2b3033', Y, 1.5) + p('M92 136q0-24 26-30M268 136q0-24-26-30', 'none', R, 2.5) + screw(116, 40) + screw(244, 40)
  };

  /* Esperando pieza: el equipo a la vista y el paquete en camino al taller */
  const waiting = (front, part) =>
    fit(front, -10, 4, .68, 'da-in') +
    r(232, 14, 114, 112, 10, '#0d2429', Y, 2) +
    `<g class="da-glass" style="transform-origin:289px 48px">${p('M272 26h34M272 70h34', 'none', W, 4)}${p('M276 28v6q0 6 13 14q13-8 13-14v-6M276 68v-6q0-6 13-14q13 8 13 14v6', 'none', W, 2)}${p('M281 34h16l-8 8z', Y, 'none', 0)}${p('M278 67q11-14 22 0z', Y, 'none', 0)}</g>` +
    t(289, 92, 'EN CAMINO', 11, Y) + t(289, 112, part, 13, W) +
    p('M14 196H346', 'none', '#2f555c', 6) + p('M14 196H346', 'none', Y, 1.5, 'class="da-road" stroke-dasharray="10 12"') +
    r(8, 166, 30, 28, 2, '#1b4a52', M, 2) + p('M5 167L23 154L41 167', 'none', M, 3) + r(17, 178, 12, 16, 1, S, 'none', 0) +
    r(322, 164, 30, 30, 2, '#1b4a52', L, 2) + p('M319 165h36l-5-10h-26z', L, 'none', 0) + t(337, 185, 'FTL', 10, L) +
    `<g class="da-drive"><g class="da-bump">${r(4, 154, 50, 32, 4, K, '#6e4a20', 2.5)}${p('M29 154v32', 'none', '#f0d5a3', 6)}${p('M56 164h15l11 12v10h-26z', L, W, 2)}${p('M61 168h8l7 8h-15z', S, 'none', 0)}</g>${[17, 67].map(x => c(x, 190, 8, '#10181a', W, 2.5) + `<g class="da-spin" style="transform-origin:${x}px 190px">${p(`M${x - 5} 190h10M${x} 185v10`, 'none', M, 1.5)}</g>`).join('')}${p('M-4 162h-14M-2 172h-22M-4 182h-12', 'none', M, 2.5, 'opacity=".7"')}</g>`;

  /* Listo: pruebas palomeadas una por una */
  const ready = type =>
    fit(device[type](), 11, 16, .76, 'da-in') +
    `<g class="da-pop" style="transform-origin:308px 62px">${c(308, 62, 34, G, W, 4)}${p('M292 62l12 12 22-24', 'none', D, 9)}</g>` +
    [0, 1, 2].map(i => g('da-check', r(272, 112 + i * 27, 74, 20, 10, '#0d2429', '#2f555c', 1.5) + c(284, 122 + i * 27, 7, G, 'none', 0) + p(`M280 ${122 + i * 27}l3 3 5-6`, 'none', D, 2.5) + p(`M298 ${122 + i * 27}h${[36, 28, 32][i]}`, 'none', M, 4), `animation-delay:${.6 + i * .5}s`)).join('') +
    g('da-spark', p('M20 34v18M11 43h18M250 14v14M243 21h14M24 160v14M17 167h14', 'none', Y, 3.5));

  /* Entregado: el equipo completo y despejado; la bolsa va a un lado */
  const delivered = type =>
    many(16, i => `<rect class="da-confetti" style="animation-delay:${(i % 8) * .23}s" x="${12 + i * 22}" y="${2 + (i * 29) % 46}" width="6" height="10" rx="1.5" fill="${[L, Y, R, G, '#6ab7ff'][i % 5]}"/>`) +
    `<ellipse cx="141" cy="195" rx="120" ry="7" fill="#10343b"/>` +
    fit(device[type](), 8, 44, .74, 'da-drop') +
    `<g class="da-swing" style="transform-origin:308px 96px">${p('M290 118q0-24 18-24t18 24', 'none', K, 5)}${p('M272 116H344L352 194H264Z', K, '#6e4a20', 2.5)}${p('M272 116l9 9h54l9-9', 'none', '#6e4a20', 2)}${c(308, 158, 22, D, L, 2.5)}${t(308, 163, 'FTL', 13, L)}</g>` +
    `<g class="da-pop" style="transform-origin:308px 52px;animation-delay:.6s">${c(308, 52, 28, G, W, 3.5)}${p('M295 52l9 10 18-20', 'none', D, 7.5)}</g>` +
    g('da-spark', p('M22 40v16M14 48h16M248 24v12M242 30h12', 'none', Y, 3));

  const fit = (inner, x, y, s, cls = '') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${inner}</g></g>`;
  const scenes = [
    ['Recibido en el taller', type =>
      fit(device[type](), -12, 26, .76, 'da-in') +
      `<g class="da-in2">${r(262, 46, 82, 112, 8, '#f4fbf9', L, 2)}${r(284, 38, 38, 16, 5, M, D, 2)}${t(303, 76, 'ORDEN', 13, D)}${p('M274 90h58M274 102h58M274 114h38', 'none', '#7d9598', 4)}${c(303, 138, 13, G, D, 2)}${p('M296 138l5 5 9-10', 'none', D, 3.5)}</g>`],
    ['Buscando la falla', type =>
      fit(device[type](), 36, 12, .8) +
      `<g class="da-pulse">${c(166, 92, 14, R, W, 2)}${t(166, 98, '!', 18)}</g>` +
      `<g class="da-search">${p('M232 140l46 46', 'none', M, 15)}${c(204, 112, 42, 'rgba(63,245,207,.16)', W, 7)}${p('M180 98q8-16 26-17', 'none', W, 4)}${p('M172 114h16l7-16 11 32 8-16h22', 'none', G, 3)}</g>`],
    ['Abierto en la mesa de reparación', type =>
      fit(open[type](), 27, 6, .85) +
      `<g transform="translate(262 118) rotate(42)"><g class="da-turn">${r(-13, -96, 26, 58, 11, Y, '#7a5a12', 2)}${p('M-6 -88v40M6 -88v40', 'none', '#7a5a12', 2)}${r(-9, -40, 18, 9, 2, M, '#53686c', 1.5)}${r(-4, -31, 8, 40, 2, '#d5e4e6', '#53686c', 1.5)}${p('M-4 9L0 18L4 9Z', '#d5e4e6', '#53686c', 1.5)}</g></g>` +
      `<g class="da-spark">${p('M240 122l-16-6M246 112l-8-16M262 134l8 14M248 137l-10 13', 'none', Y, 3.5)}</g>`],
    ['Esperando la pieza', type => waiting(device[type](), 'PIEZA')],
    ['Probado y funcionando', ready],
    ['¡Entregado! Gracias', delivered]
  ];

  const css = `.da-art{width:100%;height:100%;max-height:250px;overflow:visible}
.da-in{animation:da-in .7s ease-out}.da-in2{animation:da-in2 .9s ease-out}.da-dim{opacity:.55}
.da-search{animation:da-search 2.2s ease-in-out infinite alternate}.da-pulse{animation:da-pulse 1s ease-in-out infinite alternate}
.da-turn{animation:da-turn .5s ease-in-out infinite alternate}.da-spark{animation:da-blink .6s steps(2,end) infinite}
.da-float{animation:da-float 1.4s ease-in-out infinite alternate}.da-clock{animation:da-spin 3s linear infinite}.da-spin{animation:da-spin 1.6s linear infinite}
.da-pop{animation:da-pop .7s cubic-bezier(.2,1.6,.4,1) both}.da-wave{animation:da-pulse .7s ease-in-out infinite alternate}
.da-drop{animation:da-drop 1s ease-out both}.da-confetti{animation:da-fall 1.8s linear infinite}
@keyframes da-in{from{opacity:0;transform:translateX(-60px)}}@keyframes da-in2{0%,40%{opacity:0;transform:translateY(40px)}}
@keyframes da-search{from{transform:translate(-56px,-34px)}to{transform:translate(34px,6px)}}@keyframes da-pulse{from{opacity:.35}}
@keyframes da-turn{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}@keyframes da-blink{50%{opacity:.15}}
@keyframes da-float{to{transform:translateY(-8px)}}@keyframes da-spin{to{transform:rotate(360deg)}}
@keyframes da-pop{from{transform:scale(0)}}@keyframes da-drop{from{transform:translateY(-70px);opacity:0}}
@keyframes da-fall{from{opacity:1}to{opacity:0;translate:0 90px}}
.da-art{filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))}
.da-old{animation:da-old 3.6s ease-in-out infinite}.da-new{animation:da-new 3.6s ease-in-out infinite both}
.da-crack{stroke-dasharray:420;animation:da-draw 1.2s ease-out both}.da-drip{animation:da-drip 1.6s ease-in infinite}
.da-dry{animation:da-dry 3.6s linear infinite}.da-brush{animation:da-brush 1.1s ease-in-out infinite alternate}
.da-tap{animation:da-tap .45s ease-in-out infinite alternate}.da-smoke{animation:da-smoke 1.3s ease-out infinite}
.da-plug{animation:da-plug 3.2s ease-in-out infinite}.da-pop2{animation:da-pop2 3.6s ease-out infinite both}
.da-type{animation:da-type 2s steps(8) infinite both}.da-fill{animation:da-fill 3.4s ease-in-out infinite}
.da-thump{animation:da-thump .42s ease-in-out infinite alternate}.da-press{animation:da-press .9s ease-in-out infinite alternate}
.da-ripple{animation:da-ripple 1.8s ease-out infinite}.da-blinkv{animation:da-pulse .8s ease-in-out infinite alternate}
.da-probe{animation:da-probe 1s ease-in-out infinite alternate}.da-unlock{animation:da-unlock 3.6s ease-in-out infinite}
.da-cool{animation:da-cool 3.6s ease-in-out infinite}.da-dust{animation:da-dust 1.8s ease-out infinite}
.da-key{animation:da-key 2.4s ease-in-out infinite}.da-hinge{animation:da-hinge 2.6s ease-in-out infinite alternate}
.da-slide{animation:da-slide 3s ease-in-out infinite}.da-seat{animation:da-seat 3s ease-in infinite}
.da-wobble{animation:da-wobble .5s ease-in-out infinite alternate}.da-center{animation:da-center 4s ease-in-out infinite}
.da-insert{animation:da-insert 3.6s ease-in-out infinite}.da-screenon{animation:da-screenon 3.2s linear infinite}
.da-hop{animation:da-pulse .5s ease-in-out infinite alternate}
.da-glass{animation:da-glass 2.8s ease-in-out infinite}.da-road{animation:da-road .9s linear infinite}
.da-drive{animation:da-drive 4.5s linear infinite}.da-bump{animation:da-bump .28s ease-in-out infinite alternate}
.da-check{animation:da-check .5s ease-out both}.da-swing{animation:da-swing 1.8s ease-in-out infinite alternate}
@keyframes da-glass{0%,65%{transform:rotate(0)}100%{transform:rotate(180deg)}}@keyframes da-road{to{stroke-dashoffset:-22}}
@keyframes da-drive{0%{transform:translateX(44px);opacity:0}10%,88%{opacity:1}100%{transform:translateX(232px);opacity:0}}
@keyframes da-bump{to{translate:0 -2px}}@keyframes da-check{from{opacity:0;transform:translateX(24px)}}
@keyframes da-swing{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes da-old{0%,20%{transform:none;opacity:1}50%,100%{transform:translate(-110px,-30px) rotate(-14deg);opacity:0}}
@keyframes da-new{0%,40%{transform:translate(0,-90px);opacity:0}70%,95%{transform:none;opacity:1}100%{opacity:0}}
@keyframes da-draw{from{stroke-dashoffset:420}}@keyframes da-drip{0%{opacity:0;translate:0 -18px}30%{opacity:1}100%{opacity:0;translate:0 26px}}
@keyframes da-dry{0%,20%{opacity:1}75%,100%{opacity:0}}@keyframes da-brush{to{transform:translateX(120px)}}
@keyframes da-tap{to{transform:translateY(-6px)}}@keyframes da-smoke{0%{opacity:0;translate:0 8px}40%{opacity:.9}100%{opacity:0;translate:0 -18px}}
@keyframes da-plug{0%,30%{transform:translateY(16px)}55%,90%{transform:translateY(-12px)}100%{transform:translateY(16px)}}
@keyframes da-pop2{0%,58%{transform:scale(0)}70%,95%{transform:scale(1)}100%{transform:scale(0)}}
@keyframes da-type{0%{clip-path:inset(0 100% 0 0)}60%,100%{clip-path:inset(0 0 0 0)}}@keyframes da-fill{from{transform:scaleX(0)}85%,100%{transform:scaleX(1)}}
@keyframes da-thump{to{transform:scale(1.07)}}@keyframes da-press{to{transform:translateY(13px)}}
@keyframes da-ripple{from{transform:scale(.5);opacity:1}to{transform:scale(1.7);opacity:0}}@keyframes da-probe{to{translate:0 -6px}}
@keyframes da-unlock{0%,45%{transform:none}60%,100%{transform:translateY(-12px)}}@keyframes da-cool{0%,15%{transform:scaleY(1)}80%,100%{transform:scaleY(.3)}}
@keyframes da-dust{from{opacity:1;translate:0 0}to{opacity:0;translate:90px -50px}}
@keyframes da-key{0%,40%,100%{transform:none;opacity:1}55%{transform:translateY(-26px);opacity:.3}75%{transform:none;opacity:1}}
@keyframes da-hinge{from{transform:rotate(0)}to{transform:rotate(58deg)}}@keyframes da-slide{0%,15%{transform:translate(74px,-34px);opacity:.2}55%,100%{transform:none;opacity:1}}
@keyframes da-seat{0%,15%{transform:translateY(-46px)}45%,100%{transform:none}}@keyframes da-wobble{from{transform:translate(-6px,-3px)}to{transform:translate(6px,3px)}}
@keyframes da-center{0%{transform:translate(20px,-14px)}20%{transform:translate(-18px,10px)}40%{transform:translate(14px,16px)}65%,100%{transform:none}}
@keyframes da-insert{0%,10%{transform:translateY(-22px)}50%,70%{transform:translateY(34px)}100%{transform:translateY(-22px)}}
@keyframes da-screenon{0%,50%{opacity:0}65%,100%{opacity:1}}`;

  /* ===== Fallas: cada una con su síntoma y su reparación ===== */
  const SCREEN = { Laptop: [97, 33, 166, 104], Celular: [136, 15, 88, 176], Tablet: [76, 38, 208, 140], PC: [43, 43, 164, 98] };
  const CELLS = { Laptop: [88, 108, 184, 68], Celular: [136, 82, 88, 82], Tablet: [74, 38, 82, 138], Bocina: [186, 98, 54, 38] };
  const g = (cls, inner, style = '') => `<g class="${cls}"${style ? ` style="${style}"` : ''}>${inner}</g>`;
  const scr = type => SCREEN[type] || [130, 50, 100, 90];
  const crack = ([x, y, w, h]) => {
    const a = x + w * .64, b = y + h * .32;
    return g('da-crack', p(`M${a} ${b}L${x} ${y + h * .12}M${a} ${b}L${x + w} ${y}M${a} ${b}L${x + w} ${y + h * .62}M${a} ${b}L${x + w * .5} ${y + h}M${a} ${b}L${x} ${y + h * .7}M${a} ${b}L${x + w * .35} ${y}`, 'none', W, 1.6) +
      p(`M${a - w * .16} ${b - h * .05}L${a} ${b - h * .13}L${a + w * .14} ${b + h * .02}L${a + w * .02} ${b + h * .15}L${a - w * .15} ${b + h * .08}Z`, 'none', W, 1.2)) + c(a, b, 4, W, 'none', 0);
  };
  const dark = type => { const [x, y, w, h] = scr(type); return r(x, y, w, h, 4, '#02090b', 'none', 0); };
  const mid = type => { const [x, y, w, h] = scr(type); return [x + w / 2, y + h / 2]; };
  const drop = (x, y, s = 1, d = 0) => g('da-drip', `<path transform="translate(${x} ${y}) scale(${s})" d="M0-11C5-3 8 1 8 5a8 8 0 0 1-16 0c0-4 3-8 8-16z" fill="#6ab7ff" stroke="#d6ecff" stroke-width="1.2"/>`, `animation-delay:${d}s`);
  const drops = () => [[118, 40], [236, 56], [150, 100], [212, 132], [128, 150], [250, 108], [184, 30]].map(([x, y], i) => drop(x, y, i % 2 ? 1 : 1.4, i * .23)).join('');
  const lock = (x, y, open = '') => g(open, p(`M${x - 13} ${y}v-12a13 13 0 0 1 26 0v12`, 'none', M, 6)) + r(x - 21, y, 42, 32, 6, Y, '#7a5a12', 2) + c(x, y + 13, 5, D, 'none', 0) + p(`M${x} ${y + 15}v8`, 'none', D, 4);
  const bolt = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M4-20L-12 4H-1L-5 20L13-6H1Z" fill="${Y}" stroke="#7a5a12" stroke-width="1.5"/>`;
  const iron = (x, y, a = 38) => `<g transform="translate(${x} ${y}) rotate(${a})">${g('da-tap', p('M0 0L0-26', 'none', M, 5) + r(-7, -44, 14, 18, 3, '#53686c', M, 1.5) + r(-10, -100, 20, 56, 9, '#2f6fb5', '#9fd0ff', 2) + p('M0-100q0-18 26-20', 'none', '#2b3033', 4))}</g>` +
    [0, 1, 2].map(i => g('da-smoke', p(`M${x - 8 + i * 8} ${y - 4}q-8-9 0-18t0-18`, 'none', M, 2.5), `animation-delay:${i * .35}s`)).join('');
  const back = (type, fill, stroke) => type === 'Tablet'
    ? r(62, 26, 236, 164, 16, fill, stroke, 3) + c(88, 50, 11, S, M, 3) + c(88, 50, 4, '#1d3f66', 'none', 0) + t(180, 116, 'FTL', 22, stroke)
    : r(129, 8, 102, 190, 18, fill, stroke, 3) + r(138, 17, 46, 52, 10, '#10181a', M, 1.5) + c(152, 32, 9, S, M, 3) + c(152, 55, 9, S, M, 3) + c(174, 32, 4, Y, 'none', 0) + t(180, 120, 'FTL', 20, stroke);
  const thermo = (x, y) => r(x - 7, y, 14, 80, 7, '#f4fbf9', M, 2) + c(x, y + 90, 15, R, M, 2) + g('da-cool', r(x - 3, y + 14, 6, 70, 3, R, 'none', 0), `transform-origin:${x}px ${y + 84}px`);

  /* discos dibujados grandes y distintos: mecánico (plato y brazo), sólido (negro) y M.2 (tarjeta larga) */
  const gold = '#e3b95b';
  const screws = () => [[-41, -59], [41, -59], [-41, 46], [41, 46]].map(([x, y]) => c(x, y, 3.5, '#10181a', W, 1)).join('');
  const UNIT = {
    hdd: bad => r(-50, -68, 100, 126, 10, bad ? '#8a6f6f' : '#8fa4aa', W, 2.5) + c(0, -14, 40, '#e8f1f3', '#54696f', 2) + c(0, -14, 28, 'none', '#a9bec4', 1.5) + c(0, -14, 11, '#54696f', W, 2) + p('M28 38L5 -4', 'none', '#10181a', 8) + c(28, 38, 10, '#10181a', W, 2) + screws() + r(-30, 58, 60, 10, 1, gold, 'none', 0),
    ssd: () => r(-50, -68, 100, 126, 8, '#1c2428', G, 2.5) + r(-38, -50, 76, 84, 6, '#0e3b2a', 'none', 0) + t(0, -10, 'SSD', 32, G) + t(0, 16, 'SÓLIDO', 14, W) + screws() + r(-30, 58, 60, 10, 1, gold, 'none', 0),
    m2: () => r(-26, -68, 52, 124, 3, '#155c3c', G, 2.5) + c(0, -68, 9, '#02090b', gold, 3.5) + r(-18, -50, 36, 26, 2, '#10181a', M, 1) + r(-18, -16, 36, 58, 2, '#10181a', M, 1) + t(0, 8, 'M.2', 16, W) + t(0, 28, 'NVMe', 11, G) + [0, 1, 2, 3, 5, 6].map(i => r(-22 + i * 6.6, 56, 4.5, 12, 0, gold, 'none', 0)).join('')
  };
  const osInstall = ty => { const [mx, my] = mid(ty), cy = my - 16, w = Math.min(120, (SCREEN[ty] || [0, 0, 130])[2] - 16), x = mx - w / 2;
    const anim = (attr, values, dur, extra = '') => `<animate attributeName="${attr}" values="${values}" dur="${dur}s" repeatCount="indefinite"${extra}/>`;
    const win = `<g>${anim('opacity', '1;0', 16, ' calcMode="discrete"')}${[0, 1, 2, 3].map(i => r(mx - 14 + (i % 2) * 15, cy - 14 + (i > 1 ? 15 : 0), 13, 13, 1, '#6ab7ff', 'none', 0)).join('')}</g>`;
    const tux = `<g opacity="0">${anim('opacity', '0;1', 16, ' calcMode="discrete"')}<g transform="translate(${mx} ${cy})"><ellipse cx="-7" cy="14" rx="7" ry="3.5" fill="${Y}"/><ellipse cx="7" cy="14" rx="7" ry="3.5" fill="${Y}"/><path d="M0-17C-7-17-9-11-9-6C-9 0-14 4-13 10C-10 16 10 16 13 10C14 4 9 0 9-6C9-11 7-17 0-17Z" fill="#26343a" stroke="${W}" stroke-width="1.5"/><ellipse cx="0" cy="5" rx="7.5" ry="9" fill="${W}"/><circle cx="-3.5" cy="-9" r="2.6" fill="${W}"/><circle cx="3.5" cy="-9" r="2.6" fill="${W}"/><circle cx="-3" cy="-9" r="1.2" fill="#02090b"/><circle cx="3" cy="-9" r="1.2" fill="#02090b"/><path d="M-4-5L0-7L4-5L0-1Z" fill="${Y}"/></g></g>`;
    const ring = `<circle cx="${mx}" cy="${cy}" r="27" fill="none" stroke="#12333a" stroke-width="3"/><circle cx="${mx}" cy="${cy}" r="27" fill="none" stroke="${G}" stroke-width="3" stroke-linecap="round" stroke-dasharray="42 128"><animateTransform attributeName="transform" type="rotate" from="0 ${mx} ${cy}" to="360 ${mx} ${cy}" dur="1.4s" repeatCount="indefinite"/></circle>`;
    const steps = [0, 12, 23, 34, 45, 56, 67, 78, 89, 100];
    const pct = steps.map((v, i) => `<g opacity="${i === 9 ? 1 : 0}">${anim('opacity', steps.map((_, k) => k === i ? 1 : 0).join(';'), 8, ' calcMode="discrete"')}${t(mx, my + 29, v + '%', 14, W)}</g>`).join('');
    const bar = r(x, my + 34, w, 6, 3, '#12333a', 'none', 0) + `<rect x="${x}" y="${my + 34}" width="${w}" height="6" rx="3" fill="${G}">${anim('width', steps.map(v => w * v / 100).join(';'), 8, ' calcMode="discrete"')}</rect>`;
    return device[ty]() + dark(ty) + ring + win + tux + pct + bar; };
  const diskSym = ty => (SCREEN[ty] ? dark(ty) : '') + g('da-pulse', (([x, y]) => fit(UNIT.hdd(true), x, y, .5) + t(x + 34, y + 8, '!', 28, Y))(mid(ty)));
  const diskFix = (old, nuevo) => fit(UNIT[old](true) + crack([-34, -52, 68, 76]), 78, 108, 1) + p('M148 108h56M188 92l18 16-18 16', 'none', L, 8) + g('da-new', fit(UNIT[nuevo](), 282, 108, 1)) + t(78, 204, 'DAÑADO', 15, R) + t(282, 204, 'NUEVO', 15, G)
  const F = {
    pantalla: { n: 'Cambio de pantalla', part: 'PANTALLA', on: 'Laptop Celular Tablet PC', sym: ty => crack(scr(ty)),
      fix: ty => { const [x, y, w, h] = scr(ty); return device[ty]() + dark(ty) + p(`M${x + w * .4} ${y + h * .75}h${w * .2}v12`, 'none', CU, 6) + g('da-old', r(x, y, w, h, 5, 'rgba(90,110,115,.92)', M, 2) + crack([x, y, w, h])) + g('da-new', r(x, y, w, h, 5, 'rgba(63,245,207,.82)', W, 3) + p(`M${x + w * .18} ${y + h * .7}L${x + w * .55} ${y + h * .2}M${x + w * .4} ${y + h * .75}L${x + w * .62} ${y + h * .45}`, 'none', W, 5)); } },
    bateria: { n: 'Cambio de batería', part: 'BATERÍA', on: 'Laptop Celular Tablet Bocina', sym: ty => dark(ty) + g('da-pulse', (([x, y]) => r(x - 28, y - 14, 52, 28, 5, 'none', R, 4) + r(x + 24, y - 6, 6, 12, 2, R, 'none', 0) + r(x - 23, y - 9, 9, 18, 2, R, 'none', 0))(mid(ty))),
      fix: ty => { const [x, y, w, h] = CELLS[ty]; return open[ty]() + r(x, y, w, h, 6, '#06161a', M, 1.5, 'stroke-dasharray="5 4"') + g('da-old', r(x, y, w, h, Math.min(w, h) * .3, '#6b3030', R, 3) + t(x + w / 2, y + h / 2 + 5, 'VIEJA', 13, W)) + g('da-new', r(x, y, w, h, 6, '#155c3c', G, 3) + bolt(x + w / 2, y + h / 2 - 4, .8) + t(x + w / 2, y + h - 6, 'NUEVA', 10, W)); } },
    carga: { n: 'Centro de carga', part: 'PUERTO', on: 'Laptop Celular Tablet Bocina Consola', sym: () => g('da-pulse', c(294, 150, 27, D, R, 4) + bolt(294, 150, .9) + p('M276 132l36 36', 'none', R, 6)),
      fix: () => r(70, 14, 220, 92, 14, PCB, '#2fae72', 2) + p('M90 32h60v30M270 40h-60v22M95 80h50', 'none', CU, 2) + chip(96, 46, 34, 24) + chip(232, 66, 30, 24) + r(140, 68, 80, 46, 20, '#c6d6d9', '#53686c', 3) + r(152, 82, 56, 18, 9, S, 'none', 0) + p('M164 91h32', 'none', CU, 4) + iron(150, 76, -62) + g('da-plug', r(166, 116, 28, 20, 4, '#c6d6d9', '#53686c', 2) + r(154, 134, 52, 40, 8, '#2b3033', M, 2) + p('M180 174v12', 'none', '#2b3033', 12)) + g('da-pop2', bolt(276, 150, 1.5), 'transform-origin:276px 150px') },
    software: { n: 'Software / sistema', part: 'SISTEMA', on: 'Laptop Celular Tablet PC Consola Bocina', sym: ty => dark(ty) + (([x, y]) => g('da-spin', p(`M${x} ${y - 20}a20 20 0 1 1-20 20`, 'none', Y, 5), `transform-origin:${x}px ${y}px`) + t(x, y + 6, '!', 18, R))(mid(ty)),
      fix: ty => fit(device[ty](), -34, 26, .72) + r(208, 30, 140, 144, 10, '#02090b', L, 2.5) + [0, 1, 2, 3, 4].map(i => g('da-type', p(`M220 ${50 + i * 13}h${[84, 52, 100, 68, 44][i]}`, 'none', i % 2 ? L : G, 4), `animation-delay:${i * .25}s`)).join('') + g('da-spin', c(278, 135, 14, 'none', Y, 6) + many(8, i => `<rect transform="rotate(${i * 45} 278 135)" x="275" y="113" width="6" height="9" rx="2" fill="${Y}"/>`), 'transform-origin:278px 135px') + r(222, 160, 112, 7, 3, '#10343b', 'none', 0) + g('da-fill', r(222, 160, 112, 7, 3, G, 'none', 0), 'transform-origin:222px 163px') },
    mojado: { n: 'Revisión por equipo mojado', part: 'LIMPIEZA', on: 'Laptop Celular Tablet PC Bocina Consola', sym: () => drops(),
      fix: ty => open[ty]() + g('da-dry', drops()) + [0, 1, 2].map(i => g('da-smoke', p(`M${296 + i * 18} 92q-9-11 0-22t0-22`, 'none', Y, 3.5), `animation-delay:${i * .3}s`)).join('') + g('da-brush', `<g transform="translate(108 112) rotate(-28)">${r(-9, -92, 18, 60, 8, '#2f6fb5', '#9fd0ff', 2)}${r(-16, -34, 32, 14, 3, M, '#53686c', 1.5)}${many(7, i => p(`M${-13 + i * 4.3} -20v20`, 'none', '#f0d5a3', 2.5))}</g>`) },
    tapa: { n: 'Cambio de tapa trasera', part: 'TAPA', on: 'Celular Tablet', sym: ty => crack(scr(ty)),
      fix: ty => back(ty, '#06161a', M) + p(ty === 'Tablet' ? 'M110 80h140M110 140h140' : 'M146 90h68M146 160h68', 'none', CU, 3) + g('da-old', back(ty, '#4b5a5e', M) + crack(scr(ty))) + g('da-new', back(ty, '#1f6b62', L)) },
    camara: { n: 'Cambio de cámara', part: 'CÁMARA', on: 'Celular Tablet Laptop', sym: () => c(180, 34, 13, 'rgba(255,93,108,.25)', R, 2.5) + p('M171 27l9 8-4 6 12 5', 'none', W, 1.8),
      fix: () => c(180, 98, 82, '#10343b', L, 4) + c(180, 98, 60, '#10181a', M, 8) + c(180, 98, 34, '#1d3f66', '#6ab7ff', 3) + c(166, 84, 9, W, 'none', 0, 'opacity=".75"') + g('da-old', c(180, 98, 50, 'rgba(150,170,175,.85)', M, 3) + crack([130, 48, 100, 100])) + g('da-pop2', p('M268 52v-20h-20M92 52v-20h20M268 146v20h-20M92 146v20h20', 'none', G, 5), 'transform-origin:180px 99px') },
    sonido: { n: 'Bocina / micrófono', part: 'BOCINA', on: 'Laptop Celular Tablet PC Bocina Consola', sym: () => g('da-pulse', c(294, 60, 28, D, R, 4) + p('M278 52h9l12-11v38l-12-11h-9z', W, 'none', 0) + p('M305 50l12 20M317 50l-12 20', 'none', R, 4)),
      fix: () => c(150, 100, 80, '#2b3033', M, 6) + g('da-thump', c(150, 100, 58, '#171d1f', L, 3) + c(150, 100, 34, '#10181a', CU, 8) + c(150, 100, 14, M, 'none', 0), 'transform-origin:150px 100px') + [0, 1, 2].map(i => g('da-smoke', p(`M${246 + i * 26} ${70 - i * 12}q${18 + i * 4} 30 0 ${60 + i * 24}`, 'none', L, 5), `animation-delay:${i * .25}s`)).join('') + g('da-float', t(262, 36, '♪', 34, Y) + t(318, 176, '♫', 38, G)) },
    botones: { n: 'Botones', part: 'BOTÓN', on: 'Laptop Celular Tablet PC Bocina Consola', sym: () => g('da-pulse', c(294, 60, 26, D, R, 4) + p('M294 48v16M294 72v2', 'none', W, 5)),
      fix: () => r(80, 112, 200, 62, 14, '#1b4a52', L, 3) + g('da-press', r(130, 84, 100, 34, 12, L, W, 3)) + g('da-press', p('M164 16v34q0 8 8 10l26 4q12 4 10 18l-2 8h-48l-18-28q-4-12 10-10l2-36q6-10 12 0z', '#f0c9a0', '#8a6440', 2.5)) + g('da-ripple', `<ellipse cx="180" cy="112" rx="66" ry="14" fill="none" stroke="${G}" stroke-width="3"/>`, 'transform-origin:180px 112px') },
    encendido: { n: 'No enciende', part: 'COMPONENTE', on: 'Laptop Celular Tablet PC Bocina Consola', sym: ty => dark(ty) + g('da-pulse', (([x, y]) => t(x, y + 16, '?', 48, Y))(mid(ty))),
      fix: ty => fit(open[ty](), -44, 14, .86) + r(246, 22, 96, 132, 12, Y, '#7a5a12', 2.5) + r(256, 34, 76, 40, 4, '#cfe8d8', '#53686c', 1.5) + g('da-blinkv', t(294, 62, '3.8 V', 20, D)) + c(294, 110, 22, '#2b3033', M, 3) + p('M294 110l0-17', 'none', W, 4) + g('da-probe', p('M270 154q-40 44-104-46', 'none', R, 3.5) + p('M166 108l-10-16', 'none', M, 5)) + g('da-probe', p('M318 154q-6 50-112 20l-10-30', 'none', '#111', 3.5) + p('M196 144l-6-16', 'none', M, 5), 'animation-delay:.3s') },
    cuenta: { n: 'Desbloqueo FRP (cuenta Google)', part: 'CUENTA', on: 'Celular Tablet', sym: ty => dark(ty) + (([x, y]) => lock(x, y) + t(x, y + 56, 'FRP', 18, Y))(mid(ty)),
      fix: ty => device[ty]() + dark(ty) + t(180, 62, 'FRP', 20, Y) + lock(180, 100, 'da-unlock') + g('da-pop2', c(180, 56, 0.1, 'none') + p('M160 160l14 14 30-32', 'none', G, 9), 'transform-origin:180px 158px') },
    limpieza: { n: 'Limpieza y pasta térmica', part: 'VENTILADOR', on: 'Laptop PC Consola', sym: () => thermo(322, 40) + [0, 1, 2].map(i => g('da-smoke', p(`M${96 + i * 70} 34q-9-11 0-22`, 'none', R, 4), `animation-delay:${i * .3}s`)).join(''),
      fix: () => r(62, 16, 180, 172, 14, PCB, '#2fae72', 2) + fan(152, 102, 68) + many(16, i => g('da-dust', c(150 + Math.cos(i * 2.4) * (24 + i * 3), 100 + Math.sin(i * 2.4) * (24 + i * 2.5), 2.5 + i % 3, K, 'none', 0), `animation-delay:${(i % 5) * .3}s`)) + thermo(292, 40) + `<g transform="translate(62 22) rotate(-42)">${g('da-tap', r(-9, -16, 18, 44, 3, '#eef6f6', '#53686c', 1.5) + p('M0 28v12M-12-16h24M0-16v-14', 'none', M, 4) + c(0, 45, 4, '#d5e4e6', M, 1))}</g>` },
    teclado: { n: 'Cambio de teclado', part: 'TECLADO', on: 'Laptop', sym: () => g('da-pulse', many(3, i => r(118 + i * 44, 156 + (i % 2) * 8, 16, 9, 2, R, W, 1.5))),
      fix: () => r(34, 30, 292, 150, 14, '#1f555d', L, 3) + many(4, row => many(10, i => r(52 + i * 26, 48 + row * 26, 21, 20, 4, S, M, 1.2))) + r(116, 154, 128, 18, 4, S, M, 1.2) + [[2, 1], [5, 0], [7, 2], [3, 3], [8, 1]].map(([i, row], n) => g('da-key', r(52 + i * 26, 48 + row * 26, 21, 20, 4, L, W, 2), `animation-delay:${n * .35}s`)).join('') },
    bisagra: { n: 'Reparación de bisagra', part: 'BISAGRA', on: 'Laptop', sym: () => g('da-pulse', c(95, 146, 14, 'none', R, 4) + c(265, 146, 14, 'none', R, 4)),
      fix: () => r(120, 150, 190, 22, 8, '#1f555d', L, 3) + g('da-hinge', r(108, 20, 18, 136, 7, '#1b4a52', L, 3) + p('M126 34v108', 'none', W, 2), 'transform-origin:120px 156px') + c(122, 158, 16, M, '#53686c', 3) + screw(122, 158) + `<g transform="translate(122 158) rotate(-102)">${g('da-turn', r(-4, -44, 8, 34, 2, '#d5e4e6', '#53686c', 1.5) + r(-12, -92, 24, 48, 10, Y, '#7a5a12', 2))}</g>` },
    disco_hdd: { n: 'Cambio de disco duro mecánico', part: 'DISCO DURO', on: 'Laptop PC Consola', sym: ty => diskSym(ty), fix: () => diskFix('hdd', 'hdd') },
    disco_ssd: { n: 'Cambio a disco de estado sólido (SSD)', part: 'SSD', on: 'Laptop PC Consola', sym: ty => diskSym(ty), fix: () => diskFix('hdd', 'ssd') },
    disco_ssdssd: { n: 'Cambio de SSD por SSD (disco sólido)', part: 'SSD', on: 'Laptop PC Consola', sym: ty => diskSym(ty), fix: () => diskFix('ssd', 'ssd') },
    disco_m2: { n: 'Cambio de SSD M.2', part: 'SSD M.2', on: 'Laptop PC', sym: ty => diskSym(ty), fix: () => diskFix('m2', 'm2') },
    sistema: { n: 'Instalación de sistema operativo', part: 'MEMORIA USB', on: 'Laptop PC', sym: ty => dark(ty) + (([x, y]) => g('da-pulse', t(x, y - 4, 'SIN', 15, R) + t(x, y + 16, 'SISTEMA', 15, R)))(mid(ty)),
      fix: ty => osInstall(ty) },
    ram: { n: 'Memoria RAM', part: 'RAM', on: 'Laptop PC', sym: ty => dark(ty) + (([x, y]) => g('da-pulse', t(x, y + 6, 'LENTA', 18, Y)))(mid(ty)),
      fix: () => r(36, 112, 288, 70, 10, PCB, '#2fae72', 2) + r(62, 126, 236, 18, 3, '#10181a', M, 1.5) + r(62, 154, 236, 18, 3, '#10181a', M, 1.5) + r(68, 148, 224, 14, 2, '#0f4a2e', G, 1.5) + g('da-seat', r(68, 62, 224, 58, 4, '#155c3c', G, 2.5) + many(6, i => chip(78 + i * 36, 72, 28, 30)) + many(30, i => p(`M${74 + i * 7.3} 112v8`, 'none', CU, 3))) + g('da-pop2', p('M46 120v20M314 120v20', 'none', Y, 7), 'transform-origin:180px 130px') },
    fuente: { n: 'Fuente de poder', part: 'FUENTE', on: 'PC Consola', sym: () => g('da-pulse', c(294, 60, 27, D, R, 4) + bolt(294, 60, .9) + p('M276 42l36 36', 'none', R, 6)),
      fix: () => r(68, 36, 190, 140, 12, '#2b3033', M, 3) + fan(130, 106, 46) + many(5, i => p(`M192 ${70 + i * 18}h46`, 'none', S, 7)) + p('M258 80q50 0 54-40M258 108q70 4 70-30M258 136q54 6 60 40', 'none', Y, 4) + g('da-spark', p('M262 62l16-12M266 100l20 2M262 150l14 16', 'none', W, 3.5)) + g('da-pop2', bolt(226, 46, 1.3), 'transform-origin:226px 46px') },
    grafica: { n: 'Tarjeta gráfica', part: 'GPU', on: 'PC', sym: ty => dark(ty) + (([x, y]) => g('da-pulse', many(5, i => r(x - 60, y - 30 + i * 14, 40 + (i * 37) % 80, 7, 1, [R, G, '#6ab7ff'][i % 3], 'none', 0))))(mid(ty)),
      fix: () => r(40, 140, 280, 46, 8, PCB, '#2fae72', 2) + r(84, 148, 170, 12, 3, '#10181a', M, 1.5) + g('da-seat', r(64, 46, 232, 82, 10, '#2b3033', L, 3) + fan(122, 87, 30) + fan(212, 87, 30) + t(167, 62, 'GPU', 12, M) + r(96, 128, 140, 18, 1, CU, 'none', 0) + r(296, 40, 12, 100, 2, M, '#53686c', 1.5)) },
    control: { n: 'Palanca / control (drift)', part: 'PALANCA', on: 'Consola', sym: () => g('da-wobble', c(153, 138, 17, 'none', R, 4)),
      fix: () => c(180, 104, 80, '#173f46', L, 4) + c(180, 104, 58, S, M, 3) + p('M180 34v22M180 152v22M110 104h22M228 104h22', 'none', G, 3) + g('da-center', p('M180 104L180 104', 'none') + c(180, 104, 36, '#3a4448', M, 4) + c(180, 104, 22, '#171d1f', L, 2.5) + c(180, 104, 6, L, 'none', 0)) },
    lector: { n: 'Lector de discos', part: 'LECTOR', on: 'Consola', sym: () => g('da-pulse', p('M86 30h80', 'none', R, 7)),
      fix: () => r(46, 110, 268, 70, 14, '#173f46', L, 3) + g('da-insert', g('da-spin', c(180, 76, 62, '#cfe0e6', '#6b8b92', 2) + p('M180 76L124 50A62 62 0 0 1 150 22Z', '#c59bff', 'none', 0) + p('M180 76L236 102A62 62 0 0 1 210 130Z', L, 'none', 0) + c(180, 76, 18, '#173f46', M, 3), 'transform-origin:180px 76px')) + r(96, 122, 168, 12, 6, '#02090b', M, 2) + r(46, 134, 268, 46, 10, '#173f46', L, 3) + c(284, 158, 6, G, 'none', 0) },
    hdmi: { n: 'Puerto HDMI / video', part: 'PUERTO', on: 'Consola Laptop PC', sym: ty => (SCREEN[ty] ? dark(ty) : '') + g('da-pulse', (SCREEN[ty] ? r(266, 36, 76, 52, 5, '#02090b', R, 3) + t(304, 68, 'SIN SEÑAL', 11, R) : r(286, 4, 70, 40, 5, '#02090b', R, 3) + t(321, 29, 'SIN SEÑAL', 10, R))),
      fix: () => r(100, 20, 160, 100, 8, '#02090b', M, 4) + g('da-screenon', r(108, 28, 144, 84, 3, '#1d6f8f', 'none', 0) + c(216, 54, 13, Y, 'none', 0) + p('M108 112l46-48 34 34 20-18 44 32Z', '#2fae72', 'none', 0)) + p('M180 120v14', 'none', M, 6) + r(56, 134, 248, 24, 6, PCB, '#2fae72', 2) + r(146, 150, 68, 20, 3, '#c6d6d9', '#53686c', 2.5) + g('da-plug', p('M152 170h56l-9 14h-38z', M, '#53686c', 2) + r(160, 184, 40, 8, 3, '#2b3033', M, 2)) + iron(146, 160, -55) },
    bluetooth: { n: 'Bluetooth / conexión', part: 'MÓDULO', on: 'Bocina', sym: () => g('da-pulse', c(294, 60, 27, D, R, 4) + p('M286 50l16 20-8 8V42l8 8-16 20', 'none', W, 3)),
      fix: () => fit(device.Bocina(), -36, 30, .7) + r(266, 38, 68, 128, 12, '#1b4a52', L, 3) + r(273, 48, 54, 100, 5, S, 'none', 0) + p('M290 82l22 26-11 10V70l11 10-22 26', 'none', '#6ab7ff', 4.5) + [0, 1, 2].map(i => g('da-hop', c(160 + i * 34, 102, 6, L, 'none', 0), `animation-delay:${i * .25}s`)).join('') }
  };

  const ALIAS = { Consola: { limpieza: 'Mantenimiento preventivo', fuente: 'Fuente de voltaje' }, Bocina: { bateria: 'Cambio de batería' } };
  const FIRST = { Consola: ['hdmi', 'limpieza', 'fuente', 'control', 'lector'], Bocina: ['bateria'] };
  const nameOf = (type, k) => (ALIAS[type] && ALIAS[type][k]) || F[k].n;
  const faultsFor = type => {
    const first = FIRST[type] || [], pos = k => first.includes(k) ? first.indexOf(k) : 99;
    return Object.keys(F).filter(k => F[k].on.split(' ').includes(type)).sort((a, b) => pos(a) - pos(b)).map(k => [k, nameOf(type, k)]);
  };
  const WORDS = [['cuenta', /\bfrp\b|cuenta (de )?google|cuenta|patr[oó]n|contrase|bloquead|desbloq/], ['disco_m2', /m\.2|\bm2\b|nvme/], ['disco_ssdssd', /(ssd|s[oó]lido)\s+(a|por)\s+(otro\b|(un\s+)?(disco\s+)?(de\s+estado\s+)?(ssd|s[oó]lido))/], ['disco_ssd', /\bssd\b|s[oó]lido/], ['disco_hdd', /mec[aá]nico|\bhdd\b/], ['disco_ssd', /disco duro|\bdisco\b(?! no)/], ['sistema', /instal\w*\s+(de\s+)?(windows|win\b|linux|sistema)|formate|pantalla azul|^(?!.*(pantalla|bater|teclado|bisagra)).*(windows|linux)/], ['mojado', /moj|agua|liquid|humed|derram/], ['tapa', /tapa|trasera/], ['pantalla', /pantalla|display|touch|cristal|estrell/], ['bateria', /bater|pila|se descarga|inflad/], ['carga', /carg|puerto de carga|jack/], ['camara', /c[aá]mara|lente/], ['teclado', /teclad|tecla/], ['bisagra', /bisagra|carcasa/], ['control', /drift|joystick|palanca|control/], ['lector', /lector|disco no|no lee/], ['hdmi', /hdmi|sin imagen|sin video|no da video/], ['ram', /\bram\b|memoria/], ['grafica', /gr[aá]fica|gpu/], ['fuente', /fuente/], ['limpieza', /limpieza|manten|preventiv|calient|pasta|ventilad|polvo/], ['bluetooth', /bluetooth|empareja|vincul/], ['sonido', /bocina|sonido|audio|micr[oó]fono|altavoz|no se (oye|escucha)/], ['botones', /bot[oó]n/], ['software', /software|sistema|windows|virus|format|actualiz|logo|reinicia|flashe|lent/], ['encendido', /no (enciende|prende)|muert/]];
  /* Adivina la falla a partir de lo que dice la orden */
  window.guessFault = (type, text) => {
    const s = String(text || '').toLowerCase(), ok = faultsFor(type).map(([k]) => k);
    const hit = WORDS.find(([k, re]) => ok.includes(k) && re.test(s));
    return hit ? hit[0] : '';
  };
  window.deviceFaults = faultsFor;

  /* Cómo lo cuenta el cliente: se usa antes de tener el diagnóstico */
  const SINTOMA = { pantalla: 'pantalla con daño', bateria: 'la batería falla', carga: 'no carga', software: 'falla del sistema', mojado: 'se mojó', tapa: 'tapa rota', camara: 'falla la cámara', sonido: 'falla el sonido', botones: 'fallan los botones', encendido: 'no enciende', cuenta: 'está bloqueado', limpieza: 'se calienta', teclado: 'falla el teclado', bisagra: 'bisagra dañada', disco_hdd: 'falla el disco', disco_ssd: 'falla el disco', disco_ssdssd: 'falla el disco', disco_m2: 'falla el disco', sistema: 'no inicia', ram: 'va lento', fuente: 'no enciende', grafica: 'falla la imagen', control: 'falla la palanca', lector: 'no lee discos', hdmi: 'sin señal de video', bluetooth: 'no se conecta' };
  window.deviceRepair = (type, k) => F[k] && F[k].on.split(' ').includes(type) ? nameOf(type, k) : '';
  const faultScene = (type, stage, k) => {
    const f = F[k], title = nameOf(type, k), name = title.toLowerCase().replace(/windows|linux|google/g, w => w[0].toUpperCase() + w.slice(1)).replace(/frp|ssd|hdmi/g, w => w.toUpperCase());
    const sym = f.sym(type);
    const front = device[type]() + sym;
    if (stage === 0) return ['Recibido: ' + (SINTOMA[k] || name), fit(front, -12, 26, .76, 'da-in') + `<g class="da-in2">${r(262, 46, 82, 112, 8, '#f4fbf9', L, 2)}${r(284, 38, 38, 16, 5, M, D, 2)}${t(303, 76, 'ORDEN', 13, D)}${p('M274 90h58M274 102h58M274 114h38', 'none', '#7d9598', 4)}${c(303, 138, 13, G, D, 2)}${p('M296 138l5 5 9-10', 'none', D, 3.5)}</g>`];
    if (stage === 1) return ['Revisando: ' + (SINTOMA[k] || name), fit(front, 36, 12, .8) + `<g class="da-search">${p('M232 140l46 46', 'none', M, 15)}${c(204, 112, 42, 'rgba(63,245,207,.14)', W, 7)}${p('M180 98q8-16 26-17', 'none', W, 4)}</g>`];
    if (stage === 2) return [title, `<g class="da-in">${f.fix(type)}</g>`];
    if (stage === 3) return ['Esperando refacción', waiting(front, f.part)];
    return null;
  };

  /* texto (opcional) reemplaza el rótulo del dibujo */
  window.deviceArt = (type, stage, fault, texto) => {
    if (!device[type]) type = 'Laptop';
    stage = Math.max(0, Math.min(5, stage | 0));
    let [label, draw] = scenes[stage];
    if (F[fault] && F[fault].on.split(' ').includes(type)) {
      const sc = faultScene(type, stage, fault);
      if (sc) { label = sc[0]; const html = sc[1]; draw = () => html; }
      else if (stage === 4) label = nameOf(type, fault) + ': listo y probado';
    }
    if (texto) { const previo = label, hacer = draw; label = String(texto).replace(/[<>&"]/g, ''); draw = (...a) => hacer(...a).split(previo).join(label); }
    return `<svg class="da-art" viewBox="0 0 360 234" role="img" aria-label="${type}: ${label}"><style>${css}.da-bar{animation:da-bar 3.6s ease-in-out infinite;transform-box:fill-box;transform-origin:left}@keyframes da-bar{0%{transform:scaleX(.03)}85%,100%{transform:scaleX(1)}}.da-usb{animation:da-usb 4s ease-in-out infinite}@keyframes da-usb{0%,8%{transform:translateX(44px)}28%,92%{transform:none}100%{transform:translateX(44px)}}.da-data path{stroke-dasharray:2 11;animation:da-flow 4s linear infinite}@keyframes da-flow{0%,28%{opacity:0;stroke-dashoffset:0}34%,90%{opacity:1}96%,100%{opacity:0;stroke-dashoffset:-156}}.da-led{animation:da-led 4s linear infinite}@keyframes da-led{0%,27%{opacity:0}30%,92%{opacity:1}96%,100%{opacity:0}}.da-new{animation:da-new 2.4s ease-in-out infinite}@keyframes da-new{0%{transform:translateX(18px)}45%,100%{transform:none}}</style>${draw(type)}${t(180, 228, label, 15, L)}</svg>`;
  };
})();
