const NS = 'http://www.w3.org/2000/svg';
const sleeveColours = [
  ['#994a50', '#f89065', '#40223b', '#edc184'],
  ['#4d6768', '#a8c5a0', '#273a43', '#e6af69'],
  ['#9a6650', '#f1bf83', '#48283d', '#a63e55'],
  ['#685278', '#d39aaa', '#34213b', '#6dc2b2'],
  ['#376971', '#80d0bb', '#233945', '#d7a194'],
  ['#b16c52', '#f1a575', '#652d48', '#f4c796'],
  ['#50415e', '#ac8da5', '#25243b', '#dc846c'],
];

function random(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function pixels(seed, count, x, y, width, height, colours) {
  const next = random(seed);
  return Array.from({ length: count }, () => {
    const left = Math.floor(next() * width / 2) * 2 + x;
    const top = Math.floor(next() * height / 2) * 2 + y;
    const size = 2 + Math.floor(next() * 4) * 2;
    return `<rect x="${left}" y="${top}" width="${size}" height="2" fill="${colours[Math.floor(next() * colours.length)]}"/>`;
  }).join('');
}

function cover(index, x, y) {
  const [base, light, dark, accent] = sleeveColours[index % sleeveColours.length];
  const art = [
    `M3 24h6v-7h6v-5h5v4h5v6h7v6H3Z`,
    `M5 4h21v6H5Zm3 8h21v5H8Zm4 7h18v5H12Z`,
    `M11 3h13v4h5v13h-5v5H11v-5H6V7h5Z`,
  ][index % 3];
  return `<g transform="translate(${x} ${y})"><path fill="#291724" d="M0 0h37v35H0z"/><path fill="${light}" d="M2 1h33v31H2z"/><path fill="${base}" d="M4 3h29v27H4z"/><path fill="${dark}" d="${art}"/><path fill="${accent}" d="M6 6h8v2H6zm16 20h8v2h-8z"/></g>`;
}

function shelfRow(y, count, x, spacing, offset) {
  return `<g>${Array.from({ length: count }, (_, i) => cover(i + offset, x + spacing * i, y + (i % 3))).join('')}
    <path fill="#150f1a" d="M${x - 9} ${y + 34}h${spacing * (count - 1) + 55}v7H${x - 9}z"/>
    <path fill="#b27355" d="M${x - 9} ${y + 33}h${spacing * (count - 1) + 55}v3H${x - 9}z"/></g>`;
}

function sideBin() {
  const sleeves = Array.from({ length: 16 }, (_, i) => {
    const [base, light, dark] = sleeveColours[(i * 5) % sleeveColours.length];
    const x = i * 8 - 30;
    const y = 178 + Math.floor(i / 3) * 5;
    return `<path fill="${dark}" d="M${x} ${y}h12l-26 120h-15Z"/><path fill="${base}" d="M${x + 2} ${y + 3}h8l-25 112h-8Z"/><path fill="${light}" d="M${x} ${y}h12v3h-12Z"/>`;
  }).join('');
  return `<g><path fill="#1a1221" d="M0 164h141l-24 186H0Z"/><path fill="#774238" d="M0 192h140l28 158H0Z"/>${sleeves}<path fill="#3a2330" d="M137 184h12l18 166h-33l-10-146L0 216v-15Z"/><path fill="#ca8053" d="M0 201l138-16v4L0 209Zm137-14h7l17 163h-8Z"/><path fill="#311a28" d="M0 302l120-8 14 56H0Z"/><path fill="#a95e45" d="M0 303l121-9 2 5L0 310Z"/></g>`;
}

function pendant(x) {
  return `<g transform="translate(${x})"><path fill="url(#light)" d="M-10 25h20l79 158H-89Z"/><path fill="#170f1b" d="M-2 0h4v15h8v4h7v8h-34v-8h7v-4h8Z"/><path fill="#df8d55" d="M-13 24h26v4h-26Z"/><path fill="#ffe1a3" d="M-9 25H9v5H-9Z"/></g>`;
}

function lampSigns() {
  return `<g transform="translate(80 60)">
    <path fill="#1b1726" stroke="#62464a" stroke-width="5" d="M0 0h126v69H0Z"/>
    <path fill="none" stroke="#65ddd1" opacity=".23" stroke-width="3" d="M5 5h116v59H5Z"/>
    <g fill="#88f7e9" font-family="monospace" font-size="18" font-weight="bold" letter-spacing="3" text-anchor="middle" shape-rendering="auto" style="filter:drop-shadow(0 0 5px #46c4b6)"><text x="63" y="28">VINYL</text><text x="63" y="51">SHOP</text></g>
  </g><g transform="translate(701 51)">
    <path fill="#381c35" stroke="#a15259" stroke-width="4" d="M0 0h95v84H0Z"/>
    <path fill="none" stroke="#fd89a8" stroke-width="2" d="M35 11h25v5h12v9h7v32h-7v10H60v6H35v-6H23V57h-7V25h7v-9h12Z M42 33h12v5h5v9h-5v5H42v-5h-5v-9h5Z M53 19h11v6h6v12m-8-4h4v7M41 63H30v-6h-6V47m6 4v5h6" style="filter:drop-shadow(0 0 5px #ff659d)"/>
  </g>`;
}

function scene() {
  return `<defs>
    <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#4b2938"/><stop offset="1" stop-color="#2a1d31"/></linearGradient>
    <linearGradient id="light" x2="0" y2="1"><stop stop-color="#f9ae67" stop-opacity=".38"/><stop offset="1" stop-color="#da7043" stop-opacity="0"/></linearGradient>
    <linearGradient id="wood" x2="0" y2="1"><stop stop-color="#774033"/><stop offset="1" stop-color="#3c232c"/></linearGradient>
    <clipPath id="crate-opening"><path d="M305 154h290l186 196H119Z"/></clipPath>
    <clipPath id="crate-front"><path d="M137 313h626l-13 37H150Z"/></clipPath>
  </defs>
  <g shape-rendering="crispEdges">
    <path fill="url(#wall)" d="M0 0h900v350H0Z"/>
    <path fill="#352130" d="M0 0h900v19H0ZM0 43h900v7H0Zm0 103h900v33H0Z"/>
    ${pixels(48, 360, 0, 0, 899, 162, ['#5a3642', '#372435', '#684044', '#4c2d37'])}
    <path fill="#211827" d="M41 0h16v172H41zm192 30h8v125h-8zm421 0h9v125h-9zM843 0h16v172h-16z"/>
    <path fill="#824a40" d="M56 0h4v164h-4zm185 30h4v126h-4zm422 0h4v126h-4zM859 0h4v164h-4zM0 27h900v4H0Z"/>
    <path fill="#251925" d="M259 48h382v109H259Z"/>
    <path fill="#664039" d="M257 46h386v5H257zM257 92h386v5H257zM257 140h386v5H257Z"/>
    ${shelfRow(53, 8, 267, 46, 2)}${shelfRow(101, 8, 274, 44, 5)}
    ${shelfRow(125, 4, -11, 44, 10)}${shelfRow(126, 4, 746, 43, 12)}
    <path fill="#261926" d="M155 160h590l51 190H104Z"/>
    <path fill="#362431" d="M185 170h530l97 180H88Z"/>
    <path stroke="#512e33" stroke-width="4" d="M178 189h544M157 215h586M132 251h637M109 295h682"/>
    ${pendant(262)}${pendant(450)}${pendant(638)}${lampSigns()}
    ${sideBin()}<g transform="translate(900) scale(-1 1)">${sideBin()}</g>
    <path fill="#211523" d="M291 155h318l191 176-28 19H128l-27-19Z"/>
    <path fill="#3a242e" d="M305 158h290l174 157H131Z"/>
    <path fill="#8d5540" d="M296 153h308v6H296Z"/>
    <g id="sleeves" clip-path="url(#crate-opening)"></g>
    <path fill="#5e342f" d="M292 153h14L149 320l-35 8Zm316 0h-14l157 167 35 8Z"/>
    <path fill="#d68a51" d="M293 153h5L129 323l-14 4Zm314 0h-5l169 170 14 4Z"/>
    <path fill="#a45b40" d="M305 161h5L154 318l-11 1Zm290 0h-5l156 157 11 1Z"/>
    <path fill="url(#wood)" d="M131 312h638l-18 38H149Z"/>
    <g clip-path="url(#crate-front)">${pixels(68, 148, 140, 313, 620, 37, ['#532d30', '#693631', '#8a4a39', '#a76443'])}</g>
    <path fill="#d48a54" d="M131 311h638l-4 6H135Z"/>
    <path fill="#e8a66c" d="M144 311h80v2h-80zm178 0h102v2H322zm195 0h129v2H517zm188 0h54v2h-54Z"/>
    <path fill="#37232f" d="M138 320h624v3H138Z"/>
    <g id="flicking-hand" transform="translate(177 224)">
      <path fill="#211725" d="M-102 126v-6h18v-9h16v-13h16V87h16V74h17V62H2V52h8V39h10V29h12V19h15v-8h20V5h14V0h17v5h17v5h17v6h12v7h10v9h7v13h-7v8h-14v-6h-12V37h-15v-5h-12v6H91v9h-9v13h12v-7h14v-4h23v5h8v15h-8v9h-17v8H96v8H74v11H48v16H20v5Z"/>
      <path fill="#d77d59" d="M4 60h12V46h10V35h12V25h13v-8h18v-7h16V5h10v5h19v5h15v7h13v8h10v12h-10v-6h-14v-8h-15v-4h-15v6h-12v9h-9v12h-7v14h7v6h13v-5h11v-7h15v-4h15v6h3v7h-9v7h-15v7H92v8H69v10H49v13H26Z"/>
      <path fill="#f0a471" d="M9 62h13V48h10V37h12V27h14v-7h17v-8h14V8h7v6h19v5h14v6h11v7h-12v-8h-15v-4H96v5h-13v8H73v8H61v9H47v12H35v12H22Z"/>
      <path fill="#ffc18c" d="M30 54h11V43h13v-8h15v-8h15v-7h9v5h-9v7H69v8H56v8H43v9H30Z"/>
      <path fill="#a75249" d="M37 83h17v-7h19v-5h17v-5h11v-7h15v-4h11v5h-10v4h-13v7H92v7H75v8H56v9H42Zm65-58h11v3h15v8h14v6h10v4h-12v-6h-14v-8h-13v-3h-11Z"/>
      <path fill="#302336" d="M-102 126h121v-10h15v-11h10V94H31V83H19V73H8V62H-5v7h-15v10h-15v12h-17v12h-16v11h-18v8h-16Z"/>
      <path fill="#483349" d="M-96 126h22v-9h17v-11h17V94h16V83h15V73H3v-8h-9v7h-14v10h-17v12h-16v12h-15v10h-18v7h-10Zm95-48h11v10h13v11h10v7H22v-9H12v-9H-1Z"/>
      <path fill="#251e31" d="M-58 125h30v-9h15v-10H2v-7h11v6h10v7H9v10h-22v4Zm30-36h14v8h-14v8h-13v-5h13Z"/>
    </g>
  </g>`;
}

function sleeve(index) {
  const [base, light, dark, accent] = sleeveColours[index % sleeveColours.length];
  const angles = [
    '<path d="M-205 83h38l137-67h-38Zm54 0h26L12 16h-26Z"/>',
    '<path d="M-175 74h33V54h25V37h29v-14h38v14h27v17H1v20h35v10h-211Z"/>',
    '<path d="M-169 40h136v8h-136Zm18 15H6v6h-157Zm23 14H-8v5h-120Z"/>',
  ];
  return `<path fill="#1e1422" d="M-246 0h492v4h5v93h-502V4h5Z"/><path fill="${base}" d="M-243 4h486v90h-486Z"/>
  <path fill="${light}" d="M-243 4h486v4h-486Zm4 8h4v73h-4ZM102 10h65v2h-65Z"/><path fill="${dark}" d="M-227 14h454v76h-454Z"/>
  <g fill="${base}">${angles[index % angles.length]}</g>
  ${pixels(index + 765, 45, -225, 16, 443, 59, [base, dark, dark, accent])}
  <path fill="${accent}" d="M105 25h89v4h-89Zm15 8h74v3h-74Zm46 12h28v4h-28Z"/>`;
}

export function createShop(svg, onFlick) {
  svg.insertAdjacentHTML('beforeend', scene());
  const rack = svg.querySelector('#sleeves');
  const hand = svg.querySelector('#flicking-hand');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stack = Array.from({ length: 11 }, () => {
    const group = document.createElementNS(NS, 'g');
    rack.append(group);
    return group;
  });
  let passed = 0;
  let pending = 0;
  let frame = 0;
  let start = 0;
  let completion;
  let resolveFlicks;

  function draw(phase) {
    stack.forEach((group, index) => {
      const depth = (index + phase) / (stack.length - 1);
      const isFront = index === stack.length - 1;
      const tilt = isFront ? Math.sin(phase * Math.PI) : 0;
      const drop = isFront ? phase ** 3 * 28 : 0;
      const y = Math.round(159 + depth ** 2 * 107 - tilt * 13 + drop);
      const scale = .56 + depth * .6;
      group.setAttribute('transform', `translate(450 ${y}) scale(${scale} ${1 + tilt * .4}) rotate(${tilt * 4})`);
      const recordId = passed + stack.length - 1 - index;
      if (group.dataset.index !== String(recordId)) {
        group.dataset.index = recordId;
        group.innerHTML = sleeve(recordId);
      }
    });
    const swipe = Math.sin(phase * Math.PI);
    hand.setAttribute('transform', `translate(${177 + Math.round(swipe * 24)} ${224 - Math.round(swipe * 22)}) rotate(${-Math.round(swipe * 6)} 115 69)`);
  }

  function animate(now) {
    if (!start) start = now;
    const duration = pending > 6 ? 78 : 115;
    const phase = (now - start) / duration;
    if (phase >= 1) {
      pending--;
      passed++;
      onFlick(passed);
      start = now;
      draw(0);
    } else {
      draw(phase);
    }
    frame = pending ? requestAnimationFrame(animate) : 0;
    if (!pending) {
      start = 0;
      resolveFlicks();
      resolveFlicks = null;
    }
  }

  draw(0);
  return {
    flick(amount) {
      if (!amount) return Promise.resolve();
      if (reducedMotion.matches) {
        passed += pending + amount;
        pending = 0;
        cancelAnimationFrame(frame);
        frame = start = 0;
        draw(0);
        onFlick(passed);
        resolveFlicks?.();
        resolveFlicks = null;
        return Promise.resolve();
      }
      pending += amount;
      if (!frame) {
        completion = new Promise((resolve) => { resolveFlicks = resolve; });
        frame = requestAnimationFrame(animate);
      }
      return completion;
    },
    reset() {
      cancelAnimationFrame(frame);
      resolveFlicks?.();
      resolveFlicks = null;
      frame = start = pending = passed = 0;
      draw(0);
      onFlick(0);
    },
  };
}
