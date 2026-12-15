<<<<<<< HEAD

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
const S = (vb, body, extra = '') =>
  `<svg viewBox="${vb}" ${extra} aria-hidden="true">${body}</svg>`;

const R = (x, y, w, h, f, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;

const C = (x, y, r, f) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;

const P = (d, f, s = 'none', w = 0) =>
  `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const at = (x, y, s, b) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;

const heart = (x, y, s, f = '#e2704a') =>
  at(x, y, s, P('M0 8C-16-4-10-16 0-8C10-16 16-4 0 8Z', f));

const tree = (x, y, s = 1) =>
  at(
    x,
    y,
    s,
    R(-6, 0, 12, 52, '#8a5a30', 4) +
    C(-30, -4, 30, '#8f8f33') +
    C(28, -2, 32, '#9d9a38') +
    C(0, -28, 40, '#a8a33d') +
    C(-12, -36, 5, '#c5bb55') +
    C(18, -18, 4, '#c5bb55')
  );

const lamp = (x, y, s = 1) =>
  at(
    x,
    y,
    s,
    R(-3, 0, 6, 96, '#4d3424') +
    R(-12, 92, 24, 7, '#4d3424', 3) +
    P('M-14-26H14L9 2H-9Z', '#ffe9a3', '#4d3424', 4) +
    P('M-18-26L0-40L18-26Z', '#4d3424')
  );

const shop = (
  x,
  y,
  s = 1,
  wall = '#fbe0a6',
  awn = '#e0714a'
) => {
  let a = '';

  for (let i = 0; i < 8; i++) {
    a += P(
      `M${i * 25} 38h25v20a12.5 12 0 0 1-25 0Z`,
      i % 2 ? '#fff4dc' : awn
    );
  }

  return at(
    x,
    y,
    s,
    R(8, 0, 184, 150, wall, 4) +
    R(0, -12, 200, 16, '#b9703c', 5) +
    R(24, 80, 92, 50, '#8a5a30', 5) +
    R(30, 86, 80, 38, '#ffd77a') +
    R(138, 78, 38, 72, '#9c6434', 5) +
    C(146, 116, 3, '#ffe9a3') +
    a +
    C(44, 116, 9, '#d9603b') +
    C(62, 114, 11, '#8f8f33') +
    C(82, 117, 9, '#e2896a')
  );
};

const scooter = (x, y, s = 1, col = '#d4552f') =>
  at(
    x,
    y,
    s,

    `<ellipse cx="4" cy="44" rx="70" ry="7" fill="#c98a2c" opacity=".3"/>` +

    P(
      'M-52 20Q-50-6-20-2L4 18H24L36-22L48-20L54 8Q66 14 64 28H-52Z',
      col
    ) +

    R(-44, -6, 46, 9, '#5b3826', 4) +

    P('M36-22L32-34H46', 'none', '#4d3424', 5) +

    C(48, -14, 5, '#ffe9a3') +

    C(-34, 30, 15, '#3f2b1f') +
    C(-34, 30, 6, '#e9d3ae') +
    C(46, 30, 15, '#3f2b1f') +
    C(46, 30, 6, '#e9d3ae') +

    P('M-30-8Q-36-40-18-42Q-2-40-6-6Z', '#fff0d6') +
    P('M-8-8Q-10-46 10-46Q26-42 20-8Z', '#7a6a2e') +
    P('M10-10L26 4V18', 'none', '#5b3826', 9) +

    P('M12-34L38-28', 'none', '#f2bd8f', 7) +
    P('M-18-30L4-24', 'none', '#f2bd8f', 6) +

    C(-18, -54, 14, '#f6c9a0') +

    P(
      'M-33-54Q-34-74-14-70Q-1-66-5-56Q-18-66-24-56Q-24-44-34-38Z',
      '#4a2c1c'
    ) +

    C(11, -59, 14, '#f2bd8f') +

    P(
      'M-4-62Q0-80 18-74Q28-70 25-60Q12-70-4-62Z',
      '#33201a'
    ) +

    C(-12, -52, 2, '#4a2c1c') +
    C(17, -57, 2, '#4a2c1c')
  );

const bush = (x, y, s = 1) =>
  at(
    x,
    y,
    s,
    C(-40, 10, 30, '#a29b38') +
    C(0, 0, 40, '#8f8f33') +
    C(42, 12, 32, '#a8a33d') +
    [-38, -4, 26, 48]
      .map((a, i) =>
        C(a, i % 2 ? -6 : 8, 4, '#fff3cf')
      )
      .join('')
  );

export function scene() {
  let d = '';

  [
    [330, 200],
    [1090, 250],
    [260, 640],
    [1180, 640],
    [420, 430],
    [1010, 470],
    [150, 330],
    [1300, 380],
    [560, 760],
    [900, 800]
  ].forEach(([x, y], i) => {
    d += i % 2
      ? heart(x, y, .8)
      : C(x, y, 5, '#fff3cf') +
        C(x + 14, y + 8, 3, '#fff3cf');
  });

  return S(
    '0 0 1440 900',

    R(0, 0, 1440, 900, '#f9c65b') +

    P(
      'M-40 520C260 380 420 700 760 640S1180 420 1480 520V640C1200 560 1060 760 760 770S260 520-40 650Z',
      '#fbd67c'
    ) +

    d +

    tree(250, 70, 1.1) +
    shop(-40, 100, 1.25) +
    tree(1010, 60, 1) +
    shop(660, -30, 1.15, '#fde8bc', '#d98a3a') +
    shop(1300, 330, 1.1, '#fce3ae') +
    tree(1390, 130, 1.2) +
    shop(-60, 690, 1.15, '#e9b369', '#c9663c') +

    lamp(160, 110, 1) +
    lamp(1275, 100, 1.15) +
    lamp(215, 640, 1.2) +
    lamp(1215, 410, .9) +

    scooter(250, 260, 1.15) +
    scooter(1190, 290, 1.15, '#d99a2b') +
    scooter(120, 520, 1.1, '#fff0d0') +
    scooter(1200, 720, 1.15) +

    tree(40, 470, .9) +
    tree(1420, 640, 1) +

    bush(380, 880, 1.2) +
    bush(1020, 890, 1.4) +
    bush(1390, 860, 1) +
    bush(40, 890, .8),

    'class="scene" preserveAspectRatio="xMidYMid slice"'
  );
}

export const ICON = {
  Restaurants:
    C(50, 54, 30, '#fff8ea') +
    C(50, 54, 21, '#f9d9a0') +
    C(44, 50, 8, '#d9603b') +
    C(58, 60, 7, '#8f8f33') +

    `<g class="utensil-fork">` +
    P(
      'M10 22v18a6 6 0 0 0 6 6v34M16 22v16M22 22v18a6 6 0 0 1-6 6',
      'none',
      '#925a2d',
      4
    ) +
    `</g>` +

    `<g class="utensil-spoon">` +
    P(
      'M88 22q-12 8-7 30h7v28',
      'none',
      '#925a2d',
      4
    ) +
    `</g>`,

  'Coffee Shops':
    P(
      'M22 42H72V62a25 22 0 0 1-50 0Z',
      '#d9603b'
    ) +

    P(
      'M72 48q18 0 10 15q-4 8-14 5',
      'none',
      '#d9603b',
      6
    ) +

    R(14, 86, 68, 6, '#925a2d', 3) +

    `<g class="coffee-steam">` +
    P(
      'M36 32q-8-8 0-18M54 32q-8-8 0-18',
      'none',
      '#925a2d',
      4
    ) +
    `</g>` +

    heart(47, 58, .85, '#fff8ea'),

  Entertainment:
    R(12, 34, 76, 46, '#925a2d', 22) +
    P('M28 48v18M19 57h18', 'none', '#fff8ea', 6) +
    C(66, 51, 6, '#f9c65b') +
    C(76, 63, 6, '#d9603b') +
    `<g class="game-heart">` +
    heart(50, 20, 1) +
    `</g>`,

  'Amusement Parks':
    `<g class="ferris-wheel">` +
    C(50, 44, 32, 'none') +
    `<circle cx="50" cy="44" r="32" fill="none" stroke="#925a2d" stroke-width="4"/>` +
    P(
      'M50 12V76M18 44H82M27 21L73 67M73 21L27 67',
      'none',
      '#925a2d',
      3
    ) +
    `</g>` +

    P(
      'M50 44L30 92M50 44L70 92M20 92H80',
      'none',
      '#925a2d',
      3
    ) +

    `<g class="ferris-wheel cabins">` +
    [
      [50, 12],
      [82, 44],
      [50, 76],
      [18, 44],
      [73, 21],
      [73, 67],
      [27, 67],
      [27, 21]
    ]
      .map(([x, y], i) =>
        C(
          x,
          y,
          8,
          ['#d9603b', '#f9c65b', '#8f8f33'][i % 3]
        )
      )
      .join('') +
    `</g>`,

  Cinemas:
    R(14, 42, 72, 46, '#925a2d', 6) +
    R(22, 52, 56, 28, '#fff8ea', 3) +
    P(
      'M44 57L62 66L44 75Z',
      '#d9603b'
    ) +

    `<g class="cinema-lid">` +
    P(
      'M12 24L82 12L86 28L16 40Z',
      '#46291a'
    ) +

    P(
      'M28 21l10 15M48 18l10 15M68 15l10 15',
      'none',
      '#fff8ea',
      6
    ) +
    `</g>`,

  'Outdoor Activities':
    C(78, 22, 12, '#f9c65b') +

    P(
      'M6 86L42 28L78 86Z',
      '#8f8f33'
    ) +

    P(
      'M42 86L66 48L94 86Z',
      '#a8a33d'
    ) +

    P(
      'M42 86L32 86L42 58L52 86Z',
      '#fff8ea'
    ) +

    P(
      'M42 28V12',
      'none',
      '#925a2d',
      2
    ) +

    `<g class="outdoor-flag">` +
    P(
      'M42 12l16 6-16 6',
      '#d9603b',
      '#925a2d',
      2
    ) +
    `</g>`
};

export const CATS = Object.keys(ICON);

const icon = (category) =>
  S('0 0 100 100', ICON[category]);

/* ================================
   PLACE ART
   v = 0 cover
   v = 1 close-up
   v = 2 evening
   v = 3 the way there
================================ */

const TONES = [
  ['#f9c65b', '#fbe0a6', '#e0714a'],
  ['#f6b27a', '#fde8bc', '#8f8f33'],
  ['#bfd9c4', '#fff0cf', '#c9663c'],
  ['#f7d36f', '#f3c991', '#a34f34']
];

export function art(p, v = 0, wide = 0) {
<<<<<<< HEAD
  const [sky, wall, awn] = TONES[(Math.abs(Number(p.id) || 0) + v) % 4];

  const c = p.cat || p.category || 'Restaurants';
  const categoryIcon = ICON[c] || ICON.Restaurants;
=======
  const [sky, wall, awn] = TONES[(p.id + v) % 4];

  const c = p.cat;
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

  let b;

  const ground = (f = '#e9b369') =>
    R(-300, 196, 1000, 54, f);

  if (v === 1) {
    b =
      R(-300, 0, 1000, 250, wall) +
      R(-300, 172, 1000, 78, '#b9783f') +
      C(78, 66, 44, sky) +
      C(330, 50, 26, awn) +
<<<<<<< HEAD
      at(122, 28, 1.6, categoryIcon) +
=======
      at(122, 28, 1.6, ICON[c]) +
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
      heart(322, 128, 1.4) +
      heart(60, 148, .9);

  } else if (v === 2) {
    b =
      R(-300, 0, 1000, 250, '#6d4a68') +
      C(330, 48, 22, '#ffe9a3') +

      [
        [40, 30],
        [110, 60],
        [200, 24],
        [260, 70],
        [370, 100]
      ]
        .map(([x, y]) =>
          C(x, y, 2.5, '#fff3cf')
        )
        .join('') +

      ground('#8a5a45') +
      shop(100, 62, .9, '#e8b883', awn) +
      lamp(64, 104, 1) +
      lamp(338, 104, 1) +

      P(
        'M0 40Q200 96 400 40',
        'none',
        '#4d3424',
        1.5
      );

    for (let i = 1; i < 9; i++) {
      b += C(
        i * 44,
        40 + Math.sin(i / 9 * Math.PI) * 28,
        5,
        '#ffd45c'
      );
    }

  } else if (v === 3) {
    b =
      R(-300, 0, 1000, 250, sky) +
      ground() +

      P(
        'M150 250Q190 220 196 196H214Q240 224 300 250Z',
        '#fbd67c'
      ) +

      tree(62, 138, 1) +
      tree(342, 132, 1.15) +
      tree(255, 168, .6) +
      scooter(178, 184, 1.1);

  } else {
    b =
      R(-300, 0, 1000, 250, sky) +
      C(44, 42, 22, '#fff0bd') +
      ground();

    if (
      c === 'Restaurants' ||
      c === 'Coffee Shops'
    ) {
      b +=
        tree(52, 140, .95) +
        shop(96, 50, 1, wall, awn) +
        lamp(344, 108, .95) +
<<<<<<< HEAD
        at(300, 150, .6, categoryIcon);
=======
        at(300, 150, .6, ICON[c]);
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

    } else if (c === 'Cinemas') {
      b +=
        R(80, 52, 240, 148, wall, 6) +
        R(98, 66, 204, 38, '#8a3f2c', 6) +

        [0, 1, 2, 3, 4, 5, 6, 7, 8]
          .map((i) =>
            C(110 + i * 22.5, 85, 5, '#ffd45c')
          )
          .join('') +

        R(160, 128, 80, 72, '#6f411f', 4) +

        P(
          'M200 128v72',
          'none',
          '#f9c65b',
          3
        ) +

        R(102, 126, 40, 52, awn, 3) +
        R(258, 126, 40, 52, '#8f8f33', 3) +

<<<<<<< HEAD
        at(325, 140, .65, categoryIcon) +
=======
        at(325, 140, .65, ICON[c]) +
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
        lamp(46, 108, .95);

    } else if (c === 'Amusement Parks') {
      b +=
<<<<<<< HEAD
        at(100, 20, 2, categoryIcon) +
=======
        at(100, 20, 2, ICON[c]) +
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

        P(
          'M20 196V130L56 100L92 130V196Z',
          awn
        ) +

        C(56, 150, 13, '#fff8ea') +
        tree(346, 154, .8) +
        heart(320, 92, 1.2);

    } else if (c === 'Entertainment') {
      b +=
        R(70, 60, 260, 140, wall, 16) +
        R(96, 86, 208, 70, '#6f411f', 10) +
<<<<<<< HEAD
        at(160, 80, .8, categoryIcon) +
=======
        at(160, 80, .8, ICON[c]) +
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
        R(170, 162, 60, 38, awn, 5) +
        tree(36, 160, .7) +
        lamp(364, 110, .9);

    } else {
      b +=
        P(
          'M-20 200L110 62L240 200Z',
          '#8f8f33'
        ) +

        P(
          'M130 200L280 84L430 200Z',
          '#a8a33d'
        ) +

        P(
          'M0 214Q120 190 230 216T400 208V250H0Z',
          '#8ec3bd'
        ) +

        tree(52, 166, .65) +
        tree(350, 168, .7) +
        scooter(220, 172, .75);
    }
  }

  if (wide) {
    b +=
      tree(-110, 138, 1) +
      tree(-220, 160, .7) +
      lamp(-46, 108, .95) +
      tree(500, 140, 1) +
      tree(610, 164, .7) +
      lamp(436, 108, .95);
  }

  return S(
    wide ? '-150 0 700 250' : '0 0 400 250',
    b,
    'preserveAspectRatio="xMidYMid slice"'
  );
}

/* ================================
   MAP
================================ */

export const mapSvg = (p) => {
<<<<<<< HEAD
  const hasCoords = p.lat != null && p.lng != null;
  const x = hasCoords
    ? Math.round(80 + ((Number(p.lng) - 106.5) / 0.7) * 240)
    : 120 + ((Number(p.id) || 1) * 47) % 160;
  const y = hasCoords
    ? Math.round(160 - ((Number(p.lat) - 10.3) / 0.7) * 110)
    : 70 + ((Number(p.id) || 1) * 29) % 70;
  const pinX = Math.max(40, Math.min(360, x));
  const pinY = Math.max(46, Math.min(180, y));
=======
  const x = 120 + (p.id * 47) % 160;
  const y = 70 + (p.id * 29) % 70;
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

  return S(
    '0 0 400 220',

    R(0, 0, 400, 220, '#f6e6bf') +

    R(24, 20, 90, 56, '#cfd08a', 8) +
    R(278, 138, 98, 62, '#cfd08a', 8) +

    P(
      'M-10 180Q110 130 200 176T410 120',
      'none',
      '#a9d3cf',
      18
    ) +

    P(
<<<<<<< HEAD
      `M0 ${pinY + 14}H400M${pinX} 0V220M0 36H400M70 0L150 220M320 0V220`,
=======
      `M0 ${y + 14}H400M${x} 0V220M0 36H400M70 0L150 220M320 0V220`,
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
      'none',
      '#fffdf8',
      9
    ) +

    P(
<<<<<<< HEAD
      `M${pinX} ${pinY + 16}C${pinX - 30} ${pinY - 18} ${pinX - 14} ${pinY - 36} ${pinX} ${pinY - 36}S${pinX + 30} ${pinY - 18} ${pinX} ${pinY + 16}Z`,
      '#c9502f'
    ) +

    C(pinX, pinY - 15, 8, '#fff8ea'),
=======
      `M${x} ${y + 16}C${x - 30} ${y - 18} ${x - 14} ${y - 36} ${x} ${y - 36}S${x + 30} ${y - 18} ${x} ${y + 16}Z`,
      '#c9502f'
    ) +

    C(x, y - 15, 8, '#fff8ea'),
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

    'role="img"'
  );
};

/* ================================
   EMPTY ART
================================ */

export const emptyArt = S(
  '0 0 320 190',

  `<ellipse cx="160" cy="165" rx="140" ry="18" fill="#f9d67f"/>` +

  tree(48, 108, .8) +
  lamp(280, 68, 1) +
  scooter(158, 126, 1.15) +

  heart(214, 36, 1.6) +
  heart(244, 64, .9) +
  heart(104, 28, 1)
);

/* ================================
   LOGO
================================ */

export const logo = S(
  '-18 -18 36 30',

  P(
    'M0 10C-24-6-14-22 0-10C14-22 24-6 0 10Z',
    '#d9603b'
  ) +

  P(
    'M0-10C14-22 24-6 0 10Z',
    '#925a2d'
  ),

  'width="30" height="25"'
);
