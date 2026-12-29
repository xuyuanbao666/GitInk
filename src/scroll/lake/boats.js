import { mix } from '../../art/palette.js'
import { riverBrush } from './brush.js'

function hull(b, sail) {
  const { c, ink, paint, wash, r, snow, oval, tint, glint } = b
  const chestnut = b.inkWash ? c.slate : tint('#643d2b', '#231e28')
  // The black-painted side planks, a narrow deck and the rising ends agree at the keel.
  paint(
    [
      [-90, -19],
      [-61, -12, 37, -9, 72, -17],
      [90, -22],
      [79, -12],
      [17, -6, -62, -8],
      [-82, -13],
    ],
    wash(0, -20, 0, -10, c.gold, c.bronze, chestnut),
  )
  paint(
    [
      [-91, -18],
      [-65, -8, -29, -11, 0, -10],
      [41, -9, 66, -11, 90, -22],
      [85, -12, 74, -7, 65, -3],
      [58, -0.2, 53, 0.1],
      [13, 1, -43, 0.9, -57, -0.3],
      [-75, -2, -83, -10, -91, -18],
    ],
    wash(0, -17, 0, 1, c.wood, c.ink, c.shadow),
    c.shadow,
    1.2,
  )
  ink(
    [
      [-89, -17],
      [-69, -11, -51, -9.2, -15, -9.2],
      [33, -9.2, 65, -7.4, 89, -20],
    ],
    c.gold,
    1.2,
  )
  ink(
    [
      [-85, -13],
      [-61, -5.4, -38, -6.4, 2, -6.1],
      [36, -6.1, 67, -6, 83, -15],
    ],
    chestnut,
    1.6,
  )
  ink(
    [
      [-84, -14],
      [-63, -6.8, -19, -7.8, 2, -7.5],
      [36, -7, 64, -6.8, 84, -16],
    ],
    c.bronze,
    0.6,
  )
  ink(
    [
      [-73, -7],
      [-52, -1.7, -15, -3.1, 2, -3.1],
      [23, -3.3, 61, -1, 76, -10],
    ],
    c.tile,
    0.85,
  )
  ink(
    [
      [-52, -1],
      [12, 0.6, 51, -1],
    ],
    c.shadow,
    1.15,
  )
  for (let x = -61; x < 67; x += 8.6) {
    const y = -8.9 - Math.pow(x / 65, 4) * 3.3
    ink(
      [
        [x, y],
        [x - 0.67, y + 4],
      ],
      c.lacquer,
      0.55,
    )
    oval(x, y + 1.2, 0.49, 0.38, c.gold, 0.83)
  }
  for (let i = 0; i < 26; i++) glint(r(-58, 61), r(-6.9, -1), r(0.8, 6.1), 0.49, c.bronze, r(0.26, 0.61))
  for (const s of [-1, 1]) {
    ink(
      [
        [s * 89, -20],
        [s * 80, -15],
        [s * 72, -13],
      ],
      snow ? c.snow : c.gilt,
      0.8,
    )
    ink(
      [
        [s * 86, -19.8],
        [s * 86, -23.8],
      ],
      c.wood,
      1.74,
    )
    oval(s * 85.7, -23.6, 1.1, 0.7, c.gold)
    ink(
      [
        [s * 68, -13.4],
        [s * 67, -6.5],
      ],
      c.gold,
      0.8,
    )
  }
  if (sail) {
    paint(
      [
        [73, -15],
        [83, -19],
        [77, -12],
      ],
      c.vermilion,
      c.gold,
      0.39,
    )
    oval(78, -16, 1.83, 0.96, c.white)
    oval(78.4, -16, 0.87, 0.92, c.ink)
  }
}

function shelter(b) {
  const { c, ink, paint, wash, light, dark, snow, r, glint } = b
  paint(
    [
      [-62, -12],
      [-61, -23, -57, -35, -48, -36],
      [-2, -36],
      [13, -34, 18, -23, 17, -11],
    ],
    wash(0, -36, 0, -12, c.wood, c.ink, c.shadow),
    c.ink,
    0.94,
  )
  // Reed mats are tied over curved ribs. A lit opening remains between the two end hoops.
  paint(
    [
      [-62, -12],
      [-60, -27, -56, -34, -49, -36],
      [1, -36],
      [-7, -33, -11, -25, -12, -11],
    ],
    wash(0, -36, 0, -11, c.celadon, c.slate, c.ink, c.shadow),
  )
  for (let k = 0; k < 10; k++) {
    const x = -61.7 + k * 5.41 + r(-0.41, 0.48)
    ink(
      [
        [x, -12],
        [x + 1, -24, x + 5.2, -33.5, x + 12, -35.8],
      ],
      c.shadow,
      1.4,
    )
    ink(
      [
        [x + 0.3, -12],
        [x + 1.6, -24, x + 5.3, -33, x + 12.6, -36],
      ],
      k % 2 ? c.bronze : c.gold,
      0.66,
    )
  }
  for (let k = 0; k < 18; k++) {
    const y = -13 - k * 1.2,
      x = -61 + Math.pow(k / 17, 2.22) * 9.2
    ink(
      [
        [x, y],
        [x + 18, y + r(-1, 0.66), x + 38, y + r(-0.56, 0.78), x + 49, y + 0.8],
      ],
      k % 4 ? c.cloud : c.gold,
      0.39,
      0.41,
    )
  }
  for (let k = 0; k < 50; k++) glint(r(-50, -9), r(-33, -14), r(0.35, 1.7), r(0.32, 0.79), c.cloud, 0.35)
  paint(
    [
      [-10, -11],
      [-8, -37, 13, -38, 14, -11],
    ],
    wash(-9, 0, 12, 0, c.ink, c.lacquer, c.wood, c.shadow),
    c.gold,
    0.88,
  )
  ink(
    [
      [-11.5, -11],
      [-9, -42, 14, -43, 16, -11],
    ],
    snow ? c.white : c.bronze,
    1.25,
  )
  ink(
    [
      [-49, -36],
      [1, -36],
    ],
    snow ? c.snow : c.ivory,
    snow ? 2.75 : 0.9,
  )
  paint(
    [
      [-7, -12],
      [-6, -28, -3, -30],
      [1, -31],
      [-1, -25, -0.2, -12],
    ],
    c.red,
    c.lacquer,
    0.5,
  )
  ink(
    [
      [-5, -12],
      [-3, -26, -0.5, -30],
    ],
    c.rose,
    0.59,
  )
  for (let i = 0; i < 4; i++)
    ink(
      [
        [3 + i * 2, -12],
        [3 + i * 2, -26 + i],
      ],
      c.gold,
      0.58,
      0.73,
    )
  light(1, -19, 17, 14, 0.34 * dark)
  ink(
    [
      [-61, -13],
      [-9, -12],
      [17, -12],
    ],
    c.bronze,
    2,
  )
  ink(
    [
      [-58, -13],
      [-4, -12],
      [17, -12],
    ],
    c.gilt,
    0.53,
  )
  if (snow) {
    for (let j = 0; j < 15; j++)
      glint(r(-51, 0), -35.2 + r(-1.7, 1.9), r(1.4, 5.2), r(1.1, 2.6), c.snow, 0.88)
    ink(
      [
        [-8, -29],
        [-1, -39, 10, -35, 13, -27],
      ],
      c.snow,
      1.3,
    )
  }
  // A small reed creel in front of the awning.
  ink(
    [
      [6, -17],
      [8, -27, 16, -26, 17, -17],
    ],
    c.bronze,
    0.86,
  )
  paint(
    [
      [5, -17],
      [8, -20],
      [15, -20],
      [18, -16],
      [16, -12],
      [6, -12],
    ],
    c.wood,
    c.ink,
    0.58,
  )
  for (let y = -17; y < -12; y += 1.5)
    ink(
      [
        [6, y],
        [12, y + 1.6, 17, y],
      ],
      c.gold,
      0.45,
    )
  for (let x = 7; x < 17; x += 2.4)
    ink(
      [
        [x, -18],
        [x - 1, -15, x, -12],
      ],
      c.gilt,
      0.34,
    )
  ink(
    [
      [8, -20],
      [11, -19, 15, -20],
    ],
    c.gold,
    0.93,
  )
}

function cormorant(b) {
  const { c, ink, paint, oval } = b
  ink(
    [
      [-80, -15],
      [-79, -20],
      [-76, -22],
    ],
    c.shadow,
    0.95,
  )
  ink(
    [
      [-77, -15],
      [-78, -21],
    ],
    c.shadow,
    0.86,
  )
  paint(
    [
      [-67, -19],
      [-74, -20],
      [-81, -19, -84, -21, -84, -25],
      [-83, -31, -87, -30, -88, -33],
      [-87, -35.6, -84, -34, -83, -31],
      [-81, -28, -80, -28, -77, -27],
      [-73, -25, -72, -22, -67, -19],
    ],
    c.shadow,
    c.ink,
    0.6,
  )
  paint(
    [
      [-87, -34],
      [-94, -33.3],
      [-91, -32.4],
      [-87, -32],
    ],
    c.gold,
    c.shadow,
    0.36,
  )
  ink(
    [
      [-84, -31],
      [-81, -28, -84, -26, -82, -24],
    ],
    c.ivory,
    0.9,
  )
  paint(
    [
      [-80, -26],
      [-75, -25, -72, -21],
      [-76, -21, -80, -23],
    ],
    c.slate,
    null,
  )
  for (let k = 0; k < 3; k++)
    ink(
      [
        [-79, -25 + k],
        [-76, -25 + k, -74, -22 + k],
      ],
      c.celadon,
      0.34,
      0.74,
    )
  ink(
    [
      [-80, -27],
      [-82, -25, -80, -24],
    ],
    c.gold,
    0.73,
  )
  oval(-86.4, -33.3, 0.58, 0.5, c.gold)
}

function ferryman(b) {
  const { c, ink, paint, oval, wash, tint, snow, inkWash } = b
  const skin = inkWash ? tint('#c6b49b', '#81776b') : tint('#e4ac7c', '#a37358')
  const robe = inkWash ? c.ivory : tint('#c13b21', '#91311f')
  const cloth = inkWash ? c.white : tint('#f36232', '#c34822')
  const fold = inkWash ? c.stone : c.lacquer
  const sash = inkWash ? c.ember : robe
  // Feet brace in opposite directions while both hands load the bamboo pole.
  paint(
    [
      [29, -32],
      [43, -32],
      [45, -25],
      [53, -13.2],
      [47, -11.6],
      [35, -22],
      [30, -12.1],
      [22, -11.5],
    ],
    wash(23, 0, 52, 0, c.shadow, c.slate, c.ink),
  )
  ink(
    [
      [23, -12],
      [30, -12.7],
    ],
    c.gold,
    1.82,
  )
  ink(
    [
      [48, -12],
      [54, -14],
    ],
    c.gold,
    1.77,
  )
  paint(
    [
      [42, -48],
      [49, -49],
      [53, -43, 57, -44],
      [61, -58],
      [65, -56],
      [62, -38, 55, -34, 46, -37],
    ],
    c.lacquer,
    c.ink,
    0.85,
  )
  ink(
    [
      [48, -46],
      [53, -40, 57, -43],
      [61, -54],
    ],
    robe,
    2.2,
  )
  paint(
    [
      [38, -54],
      [48, -56],
      [46, -47],
      [43, -45],
      [37, -49],
    ],
    skin,
    c.lacquer,
  )
  paint(
    [
      [36, -60],
      [48, -60],
      [48, -57],
      [49.4, -55.2],
      [48, -54.8],
      [47.3, -51, 44, -52],
      [38, -50],
      [36, -56],
    ],
    skin,
    c.lacquer,
  )
  paint(
    [
      [34, -59],
      [39, -52],
      [43, -54],
      [45, -59],
    ],
    c.ink,
  )
  paint(
    [
      [42.7, -55],
      [46, -53, 48.4, -54],
      [47.1, -50.1, 46, -48.2, 42.6, -47.2],
      [44, -50, 42.7, -55],
    ],
    c.shadow,
    null,
  )
  ink(
    [
      [47.3, -54],
      [48.3, -50.2, 45, -48.4],
    ],
    c.ink,
    0.61,
  )
  ink(
    [
      [45, -56.5],
      [46.5, -57.2, 47.7, -56.9],
    ],
    c.shadow,
    0.43,
  )
  ink(
    [
      [46, -56],
      [47.2, -56],
    ],
    c.ink,
    0.73,
  )
  ink(
    [
      [43.5, -58],
      [42.8, -54.4, 44, -51],
    ],
    c.lacquer,
    0.47,
  )
  paint(
    [
      [26, -59.9],
      [36, -65.2, 41, -69.8],
      [49, -63.1, 57, -58.6],
      [42, -56.9, 26, -59.9],
    ],
    wash(30, -66, 54, -59, c.gold, c.ivory, c.bronze),
    c.shadow,
    0.92,
  )
  for (let j = -5; j <= 5; j++)
    ink(
      [
        [41, -69],
        [41 + j * 2.64, -59.2 + j * 0.14],
      ],
      c.bronze,
      0.4,
    )
  ink(
    [
      [26, -59.9],
      [42, -57, 57, -58.6],
    ],
    c.lacquer,
    0.92,
  )
  ink(
    [
      [29, -61.5],
      [41, -69.8],
      [55, -59.8],
    ],
    snow ? c.snow : c.gilt,
    snow ? 1.87 : 0.8,
  )
  oval(41, -69.5, 1.7, 1.03, c.wood)
  // Wind pulls a loose sash westward.
  paint(
    [
      [38, -49],
      [26, -55, 23, -47, 12, -51],
      [5, -52, 1, -54, -6, -51],
      [8, -51, 9, -45, 20, -46],
      [28, -48, 33, -45, 39, -46],
    ],
    sash,
    c.lacquer,
    0.48,
  )
  ink(
    [
      [36, -49],
      [28, -53, 24, -46, 11, -50],
    ],
    inkWash ? c.bloom : cloth,
    0.74,
  )
  ink(
    [
      [39, -49],
      [29, -47, 29, -43, 18, -42.1],
    ],
    c.lacquer,
    0.75,
  )
  ink(
    [
      [37, -48.5],
      [29, -48.4, 26, -43.6, 21, -43.8],
    ],
    cloth,
    1.2,
  )
  paint(
    [
      [38, -51],
      [46, -47],
      [42, -36],
      [47, -29],
      [49, -25, 51, -20, 53, -20],
      [43, -18],
      [37, -21],
      [31, -17, 23, -15, 13, -18],
      [22, -23, 26, -30, 28, -36],
      [29, -47, 34, -49, 38, -51],
    ],
    wash(23, -48, 43, -17, cloth, robe, fold),
    c.shadow,
    0.9,
  )
  paint(
    [
      [35, -50],
      [33, -41, 31, -35],
      [29, -30, 27, -25, 20, -20],
      [32, -21, 34, -25, 36, -29],
      [41, -45],
    ],
    robe,
    null,
  )
  ink(
    [
      [40, -49],
      [35, -42],
      [34, -36],
    ],
    c.gilt,
    0.93,
  )
  ink(
    [
      [28, -33],
      [35, -32, 42, -35],
    ],
    c.shadow,
    2.32,
  )
  ink(
    [
      [28, -34],
      [38, -33, 42, -35.4],
    ],
    c.gold,
    0.68,
  )
  ink(
    [
      [33, -31],
      [30, -23, 24, -21],
    ],
    cloth,
    0.85,
  )
  ink(
    [
      [31, -22],
      [38, -25, 37, -31],
    ],
    c.lacquer,
    0.85,
  )
  paint(
    [
      [35, -32],
      [32, -26, 26, -20, 20, -18],
      [28, -19, 36, -18, 35, -32],
    ],
    c.lacquer,
    null,
    0,
    0.57,
  )
  paint(
    [
      [38, -31.8],
      [40, -24, 40, -21],
      [43, -21, 44, -22, 46, -21],
    ],
    robe,
    null,
    0,
    0.79,
  )
  ink(
    [
      [16, -18.9],
      [26, -16, 32, -19.3, 37, -22],
      [42, -18, 48, -19, 51, -20],
    ],
    c.gold,
    0.57,
  )
  ink(
    [
      [41, -48],
      [35, -47, 31, -44],
    ],
    c.gilt,
    0.59,
  )
  ink(
    [
      [30, -43],
      [29, -37, 26, -34],
    ],
    c.lacquer,
    0.64,
  )
  ink(
    [
      [41, -31],
      [41, -28, 44, -26],
    ],
    cloth,
    0.65,
  )
  ink(
    [
      [54.8, -78],
      [91.3, 5.7],
    ],
    c.shadow,
    2.28,
  )
  ink(
    [
      [54.2, -78],
      [90.7, 5.7],
    ],
    c.gold,
    0.71,
  )
  for (let j = 0; j < 6; j++)
    ink(
      [
        [56.8 + 6.4 * j, -71 + 14.7 * j],
        [58.9 + 6.4 * j, -72 + 14.7 * j],
      ],
      c.wood,
      0.73,
    )
  oval(63.2, -58, 2.2, 2.9, skin, 0.99, -0.18)
  ink(
    [
      [61, -55],
      [65.4, -56],
    ],
    c.white,
    1.6,
  )
  paint(
    [
      [37, -48],
      [45, -47, 51, -39, 55, -39],
      [68, -43],
      [69, -38.5],
      [58, -33, 47, -30, 40, -34],
      [34, -39, 34, -45, 37, -48],
    ],
    wash(51, -46, 50, -34, cloth, robe, fold),
    c.lacquer,
    0.85,
  )
  ink(
    [
      [38, -46],
      [46, -47, 46, -37, 55, -38],
      [66, -41.1],
    ],
    cloth,
    1.1,
  )
  ink(
    [
      [40, -44],
      [45, -40, 45, -37, 52, -35.5],
    ],
    c.lacquer,
    0.65,
  )
  ink(
    [
      [44, -34],
      [53, -30, 59, -34, 63, -35.5],
    ],
    c.gold,
    0.47,
  )
  ink(
    [
      [49, -36],
      [57, -34, 62, -37],
    ],
    c.lacquer,
    0.48,
  )
  ink(
    [
      [64, -42],
      [65, -37],
    ],
    c.ivory,
    2,
  )
  oval(70.6, -41, 3.24, 1.93, skin, 0.99, -0.38)
  ink(
    [
      [70, -42],
      [72, -42],
    ],
    c.gold,
    0.61,
  )
}

function sail(b, x, top, scale, rear) {
  const { ctx, c, ink, paint, wash, tint, local, r } = b
  local(x, top, scale, () => {
    ink(
      [
        [0, -2],
        [0, 129],
      ],
      c.shadow,
      3,
    )
    ink(
      [
        [-0.7, -1],
        [-0.7, 128],
      ],
      c.gold,
      0.88,
    )
    paint(
      [
        [0, 1],
        [-12, -1, -17, 4, -30, 1],
        [-18, 10, -11, 5, 0, 7],
      ],
      c.red,
      c.lacquer,
      0.63,
    )
    ink(
      [
        [-22, 3],
        [-7, 2, 0, 3],
      ],
      c.gold,
      0.54,
    )
    ink(
      [
        [0, 1],
        [53, 121],
      ],
      c.ink,
      0.7,
    )
    ink(
      [
        [0, 4],
        [-45, 123],
      ],
      c.ink,
      0.68,
    )
    const tan = b.inkWash
      ? rear
        ? c.cloud
        : c.ivory
      : rear
        ? tint('#c09568', '#785449')
        : tint('#d8b782', '#715d51')
    const linen = b.inkWash
      ? rear
        ? c.ivory
        : c.white
      : rear
        ? tint('#ebc48b', '#a48569')
        : tint('#fff0ce', '#b3babe')
    const shade = b.inkWash
      ? rear
        ? c.stone
        : c.cloud
      : rear
        ? tint('#9d6a46', '#60372e')
        : tint('#c79b6c', '#576877')
    const ribs = [
      [-16, 7, 17, 13],
      [-30, 16, 20, 26],
      [-37, 29, 22, 40],
      [-41, 46, 24, 54],
      [-42, 64, 25, 69],
      [-40, 83, 27, 84],
      [-36, 101, 28, 100],
      [-28, 117, 30, 113],
    ]
    const middle = (a, offset = 0) => [(a[0] + a[2]) * 0.5, (a[1] + a[3]) * 0.5 + 5 + offset]
    for (let i = 0; i < ribs.length - 1; i++) {
      const a = ribs[i],
        z = ribs[i + 1]
      const l = (a[0] + z[0]) * 0.5,
        t = (a[1] + z[1]) * 0.5
      const q = [
        [a[0], a[1]],
        [...middle(a), a[2], a[3]],
        [a[2] + 2, z[3] - 4, z[2], z[3]],
        [...middle(z), z[0], z[1]],
        [l - 3, t, a[0], a[1]],
      ]
      paint(q, wash(0, a[1], -0.85, z[1] + 5, tan, linen, linen, shade), c.wood, 0.49)
      ctx.save()
      ctx.clip()
      for (let j = 0; j < (b.reflection ? 0 : 26); j++) {
        const u = r(l - 1, z[2])
        ink(
          [
            [u, t - 17],
            [u + r(-1.76, 1.67), t + 22],
          ],
          j % 3 ? c.gilt : c.wood,
          0.28,
          0.31,
        )
      }
      ink(
        [
          [a[0] + 4, a[1]],
          [l, t + 2, z[0] + 4, z[1]],
        ],
        c.gold,
        0.54,
        0.8,
      )
      ctx.restore()
    }
    for (const a of ribs) {
      ink(
        [
          [a[0] - 1, a[1]],
          [...middle(a), a[2] + 1, a[3]],
        ],
        c.wood,
        1.43,
      )
      ink(
        [
          [a[0] - 1, a[1] - 0.5],
          [...middle(a, -0.5), a[2] + 1, a[3] - 0.5],
        ],
        c.gilt,
        0.55,
      )
      ink(
        [
          [a[0], a[1]],
          [-38, 112],
        ],
        c.ink,
        0.48,
        0.51,
      )
    }
    ink(
      [
        [0, 6],
        [0, 122],
      ],
      c.bronze,
      1.05,
      0.7,
    )
    ink(
      [
        [10, 14],
        [6, 71, 14, 115],
      ],
      c.wood,
      0.42,
      0.79,
    )
  })
}

function boat(ctx, options) {
  const b = riverBrush(ctx, options)
  const { c, line, lantern, local } = b
  const sailing = options.kind === 'sail'
  if (sailing) {
    sail(b, -41, -101, 0.665, true)
    sail(b, 14, -141, 1, false)
    line(
      [
        [-46, -96],
        [-77, -15],
      ],
      c.shadow,
      0.8,
    )
    line(
      [
        [15, -139],
        [82, -18],
      ],
      c.ink,
      0.77,
    )
    line(
      [
        [28, -10],
        [70, -31],
        [83, -24],
      ],
      c.bronze,
      1.4,
    )
    local(-35, -5, 0.69, () => shelter(b))
    line(
      [
        [85.7, -3.7],
        [89.5, 4.1],
      ],
      c.ink,
      1.4,
    )
    local(31, -5, 0.61, () => ferryman(b))
  } else {
    shelter(b)
    ferryman(b)
  }
  hull(b, sailing)
  if (!sailing) cormorant(b)
  const x = sailing ? -69 : -67,
    y = sailing ? -39 : -53
  line(
    [
      [x, -14],
      [x, y],
      [x + 11, y],
    ],
    c.shadow,
    1.88,
  )
  line(
    [
      [x - 0.6, -17],
      [x - 0.56, y],
    ],
    c.bronze,
    0.65,
  )
  line(
    [
      [x, y + 7],
      [x + 6, y],
    ],
    c.gold,
    0.88,
  )
  lantern(x + 9, y, 4.33, 4)
}

export function junk(ctx, options) {
  const { c, dark, light, ink, glint, r, inkWash, lit } = riverBrush(ctx, {
    ...options,
    seed: options.seed ^ 73,
  })
  const sailing = options.kind === 'sail'
  // A broken wash of the actual silhouette follows the keel. The gaps are clear
  // so the animated river below remains visible between the reflected stripes.
  ctx.save()
  ctx.beginPath()
  let y = 0.1
  while (y < 20.5) {
    const h = r(0.44, 1.33),
      x = r(-3.5, 3.5)
    ctx.rect(-96 + x, y, 192, h)
    y += h + r(0.09, 0.64)
  }
  ctx.clip()
  ctx.scale(1, sailing ? -0.15 : -0.27)
  ctx.globalAlpha *= 0.31
  boat(ctx, { ...options, reflection: true })
  ctx.restore()
  glint(-3, 1.3, 81, 5.3, c.ink, 0.56)
  for (let i = 0; i < 64; i++) {
    const x = r(-80, 80),
      h = r(2, 21),
      l = r(2, 17)
    glint(x, h, l, r(0.23, 1.15), i % 4 ? c.ink : c.white, r(0.08, 0.4) * (1 - h / 26))
  }
  const lx = sailing ? -60 : -58
  light(lx, 9, 13, 12, 0.19 * dark, c.glow)
  const shimmer = inkWash && lit ? mix(c.gilt, c.glow, dark) : c.gilt
  for (let i = 0; i < 13; i++)
    glint(lx + r(-3, 3), r(1.4, 19.5), r(1.2, 7), r(0.48, 1.1), shimmer, 0.32 + 0.46 * dark)
  boat(ctx, options)
  for (let i = 0; i < 23; i++) {
    const x = r(-85, 85)
    glint(x, r(0.3, 5.7), r(1.9, 13.2), r(0.6, 1.1), i % 3 ? c.white : c.gold, r(0.26, 0.86))
  }
  if (!sailing) {
    ink(
      [
        [81, 5],
        [93, 9, 104, 4.54],
      ],
      c.white,
      0.74,
      0.88,
    )
    ink(
      [
        [80, 7],
        [95, 11, 105, 6],
      ],
      c.ink,
      0.62,
      0.62,
    )
    glint(91, 4.6, 7.7, 1.4, c.gilt, 0.88)
  } else glint(90, 3.8, 7.6, 1.36, c.ivory, 0.83)
}
