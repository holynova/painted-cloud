const { sin, cos, PI, sqrt, exp, abs, pow } = Math,
  T = 2 * PI;
let seed, pts;
function r() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const d = () => r() - 0.5,
  pick = (a) => a[Math.floor(r() * a.length)];
const palette = (s) => s.split(" ").map((v) => parseInt(v, 16));
const snow = palette("fff7db fffdf0 e1eadd a3c6ce"),
  gold = palette("fffadc ffc252 ffe59c"),
  blue = palette("113265 154888 216395 519bb3");
function dot(x, y, z, c, k = 1) {
  if (Array.isArray(c)) c = pick(c);
  const l = (0.79 + 0.37 * r()) * k;
  pts.push(
    x,
    y,
    z,
    ((c >> 16) * l) / 255,
    (((c >> 8) & 255) * l) / 255,
    ((c & 255) * l) / 255,
  );
}
function many(n, f) {
  for (let i = 0; i < n; i++) f(r(), r(), r());
}
function oval(x, y, z, a, b, c, col, n) {
  many(n, (u, v, w) => {
    let h = u * 2 - 1,
      s = sqrt(1 - h * h) * pow(w, 0.28);
    dot(
      x + a * cos(T * v) * s,
      y + b * h,
      z + c * sin(T * v) * s,
      col,
      0.94 + 0.2 * h,
    );
  });
}
function post(x, y, z, a, b, h, col, n, drift = 0) {
  many(n, (u, v, w) => {
    let rad = (a + (b - a) * u) * sqrt(w);
    dot(
      x + rad * cos(T * v) + drift * u,
      y + u * h,
      z + rad * sin(T * v),
      col,
      0.86 + 0.24 * cos(T * v),
    );
  });
}
function cloud(x, y, z, w, col = snow) {
  for (let i = -3; i <= 3; i++)
    oval(
      x + i * w * 0.22,
      y + 0.08 * d(),
      z,
      w * 0.31,
      (4 - abs(i)) * w * 0.046,
      0.23,
      col,
      850,
    );
}
function base(surface, edge) {
  many(77000, (u, v) => {
    let x = u * 2 - 1,
      z = v * 2 - 1;
    let a = 3.8 * x * sqrt(1 - 0.42 * z * z),
      b = 2.65 * z * sqrt(1 - 0.42 * x * x);
    let [y, c] = surface(a, b);
    dot(a, y + d() * 0.06, b, c);
    if (Math.max(abs(x), abs(z)) > 0.975) {
      let h = 0.57 + 0.12 * sin(a * 3 + b) + 0.08 * sin(b * 6);
      for (let j = 0; j < 7; j++) {
        let f = r();
        dot(
          a * (1 - 0.07 * f),
          y - f * h,
          b * (1 - 0.07 * f),
          edge,
          1 - 0.55 * f,
        );
      }
    }
  });
}
function boat(x, z, len, y, angle) {
  function p(t, h, w, c) {
    dot(
      x + t * len * cos(angle) - w * sin(angle),
      y + 0.36 * t * t + h,
      z + t * len * sin(angle) + w * cos(angle),
      c,
    );
  }
  many(4600, (u, v, w) => {
    let t = 2 * u - 1,
      b = 1 - t * t;
    p(
      t,
      v * 0.24,
      (w > 0.5 ? 1 : -1) * b * (0.1 + 0.09 * v),
      v > 0.84 ? 0xfce3aa : v < 0.17 ? 0x241e23 : 0xb87542,
    );
  });
  for (let i = -4; i < 5; i++)
    many(85, (u, v, w) =>
      p(
        i * 0.155 + 0.045 * d(),
        0.22 + 0.14 * u,
        d() * 0.15,
        u > 0.75 ? snow : 0x152738,
      ),
    );
}
function wave() {
  const foam = palette("fff9e7 fffadd faf4de c9e2dd"),
    sea = palette("0e2d58 0b4178 185587 377e9c");
  base((x, z) => {
    let f = sin(10 * z + 2 * x + 2 * sin(x * 2 + z)) + 0.5 * cos(19 * z - x);
    return [0.105 * f, f > 1.25 ? snow : f > 0.65 ? 0x78b5be : sea];
  }, blue);
  // Conical ridges and irregular snowline
  many(18500, (u, v, w) => {
    let a = v * T,
      b = sqrt(u),
      rad = b * (1.63 + 0.12 * sin(a * 13));
    dot(
      1.38 + rad * cos(a),
      0.06 + 1.55 * (1 - b ** 0.72),
      -1.36 + 0.6 * rad * sin(a),
      b < 0.29 + 0.07 * sin(a * 11) + 0.05 * cos(a * 19) ? snow : blue,
      0.8 + 0.22 * sin(a * 16),
    );
  });
  many(12500, (u, v) =>
    dot(
      2.15 + 0.66 * sqrt(u) * cos(T * v),
      2.23 + 0.66 * sqrt(u) * sin(T * v),
      -2.06,
      u > 0.91 ? 0xffb16a : 0xee6741,
    ),
  );
  for (let i = 0; i < 9; i++)
    oval(
      1.35 + d() * 3,
      1.4 + r() * 1.45,
      -2.23,
      0.55 + r() * 0.9,
      0.025 + r() * 0.037,
      0.07,
      0xeec98e,
      630,
    );
  function breaker(cx, cz, S) {
    function curve(t, z) {
      let a = -0.37 + t * 3.43,
        h = 1 - 0.25 * z * z + 0.044 * sin(z * 10) + 0.026 * sin(z * 23);
      return [
        cx + S * (0.26 * z - 1.62 * cos(a) + 0.14 * t * t),
        S * (0.66 + 1.82 * sin(a) + 1.75 * t) * h,
        cz + z * S * 1.48,
      ];
    }
    for (let i = 0; i < 520; i++) {
      let z = d() * 2,
        c = pick([...sea, 0x89c5c8, 0xb6d9d7, 0x12356b]),
        end = 0.82 + r() * 0.17;
      many(180, (t, v, w) => {
        let [x, y, b] = curve(t, z + 0.009 * sin(t * 10) + d() * 0.012);
        dot(
          x + S * (w - 0.83) * 0.48 * (1 - t) + d() * 0.045,
          y + d() * 0.05,
          b,
          t > end ? foam : c,
          0.76 + 0.32 * t,
        );
      });
    }
    // Thicken the back of the wave, tapering from its foot to the crest.
    many(41000, (u, v, w) => {
      let t = u * 0.59,
        z = v * 2 - 1,
        [x, y, b] = curve(t, z);
      dot(x - S * (1 - u) * (0.69 * w + 0.04), y, b, sea, 0.85 + u * 0.23);
    });
    for (let i = 0; i < 130; i++) {
      let [x, y, b] = curve(0.52 + r() * 0.4, 0.93 + d() * 0.21);
      oval(x, y, b, 0.105 * S, 0.092 * S, 0.092 * S, foam, 63);
    }
    for (let i = 0; i < 53; i++) {
      let z = 2 * d(),
        [x, y, b] = curve(0.84 + r() * 0.16, z),
        l = S * (0.16 + 0.72 * r()),
        a = d();
      many(250, (t, v, w) => {
        let j = S * (0.14 * (1 - t) + 0.035);
        dot(
          x + l * t + j * d(),
          y + l * (1.12 * t - 1.64 * t * t) + j * d(),
          b + a * t + j * d(),
          foam,
        );
      });
      oval(x, y, b, 0.19 * S, 0.16 * S, 0.16 * S, foam, 220);
    }
    many(1950, (t, v, w) => {
      let [x, y, z] = curve(0.76 + 0.24 * r(), 2 * d());
      dot(
        x + t * 1.32 * S,
        y + S * (sin(t * 3) * v * 1.1 - t * t * 2 + d() * 0.42),
        z + d(),
        foam,
      );
    });
  }
  breaker(-1.26, -0.32, 1);
  breaker(-1.36, 1.57, 0.46);
  boat(1.06, 0.83, 1.65, 0.12, -0.35);
  boat(0.28, 1.93, 1.18, 0.18, -0.15);
}
function stars(river) {
  let night = palette("132552 1c3974 284a88 37689f");
  base((x, z) => {
    let a = sin(z * 21 + sin(x * 3) + x) + sin(z * 8 + x);
    return river
      ? [
          0.06 * a,
          abs(sin(x * 2.8 + sin(z * 18) * 0.18)) < 0.23 * r() && a > 0
            ? gold
            : night,
        ]
      : [
          0.24 + 0.21 * sin(x * 1.8 + z) + 0.1 * cos(z * 3),
          a > 1.3 ? 0x5086ac : night,
        ];
  }, night);
  if (!river) {
    for (let j = 0; j < 510; j++) {
      let x = d() * 6.8,
        y = d() * 2.2 + 2.15,
        c = pick([...night, 0x669bc2, 0x9ac9db]);
      many(150, (t) => {
        let a = x + t * 0.6 - 0.3,
          b = y - 2.15 + 0.27 * sin(a * 1.8 + y),
          q = 2.9 * exp(-0.92 * (a * a + b * b));
        dot(
          a * cos(q) - b * sin(q),
          2.15 + b * cos(q) + a * sin(q) + d() * 0.075,
          -1.76 + 0.23 * sin(x + y) + d() * 0.15,
          c,
        );
      });
    }
  }
  for (let [x, y, s] of [
    [-2.9, 2.69, 0.19],
    [-2, 3.37, 0.14],
    [-1.68, 2.34, 0.2],
    [-0.96, 3.08, 0.17],
    [0.4, 3.52, 0.22],
    [1.46, 2.55, 0.21],
    [2.63, 2.87, 0.54],
    [-0.86, 1.54, 0.14],
    [0.89, 1.68, 0.12],
  ]) {
    if (river) s *= 0.35;
    many(3800, (u, v) => {
      let a = T * v + u * 4,
        b = s * u ** 1.6 * (2 + 0.14 * sin(13 * a + u * 27));
      dot(
        x + b * cos(a),
        y + b * sin(a),
        -1.38 + d() * 0.14,
        u < 0.63 ? gold : u < 0.8 ? 0x98ad92 : night,
      );
    });
  }
  for (let i = 0; i < 42; i++) {
    let x = d() * 6,
      z = river ? -1.59 + r() * 0.45 : d() * 3.5;
    if (!river && abs(x - sin(z * 2)) < 0.57) continue;
    let h = 0.43 + r() * 0.44;
    many(780, (u, v, w) => {
      let t = u - 0.5;
      dot(x + t * 0.43, v * h, z + d() * 0.34, night);
    });
    many(470, (u, v) =>
      dot(
        x + (u - 0.5) * 0.56,
        h + 0.22 * (1 - abs(2 * u - 1)),
        z + d() * 0.45,
        0x182448,
      ),
    );
    for (let k of [-0.1, 0.1])
      oval(x + k, h - 0.16, z + 0.18, 0.027, 0.066, 0.015, gold, 40);
  }
  if (river) {
    for (let x of [-2.48, -1.65, -0.62, 0.34, 1.25, 2.16, 2.64]) {
      oval(x, 0.59, -1.05, 0.062, 0.083, 0.05, gold, 240);
      for (let j = 0; j < 32; j++) {
        let z = -1 + r() * (abs(x) > 2 ? 2.32 : 3.12),
          a = x + 0.21 * (z + 1) + d() * 0.29;
        if ((a / 3.56) ** 2 + (z / 2.46) ** 2 > 1.14) continue;
        many(44, () =>
          dot(
            a + d() * 0.28,
            0.13 + d() * 0.044,
            z + d() * 0.067,
            gold,
            1 - 0.18 * (z + 1),
          ),
        );
      }
    }
    boat(-1, 0.8, 1, 0.09, -0.5);
    boat(0.16, 1.45, 0.88, 0.08, -0.55);
  } else
    for (let [x, z, h] of [
      [-1.95, 0.72, 3.4],
      [-1.59, 0.64, 2],
      [-2.35, 0.39, 1.4],
      [1.9, 0.46, 1.48],
      [0.6, 1.84, 1.1],
    ])
      for (let j = 0; j < 8; j++)
        post(
          x + d() * 0.28,
          0.18,
          z + d() * 0.3,
          0.16,
          0,
          h * (1 - r() * 0.48),
          palette("081b29 112e36 1f4444"),
          1400,
          d() * 0.29,
        );
}
function park() {
  base(
    (x, z) => [
      0.07 * sin(x + z),
      x < -2 + 0.42 * z
        ? snow
        : z > 1
          ? 0x526443
          : palette("ced767 efe092 abbf64"),
    ],
    0xb1a469,
  );
  for (let x of [-2.1, -1.28, 0.1, 1.58, 2.52]) {
    let h = 1.96 + r() * 0.92,
      z = -1 + r() * 0.56;
    post(x, 0, z, 0.1, 0.055, h, 0x97745c, 2500);
    for (let i = 0; i < 13; i++)
      oval(
        x + d(),
        h + d() * 0.55,
        z + d(),
        0.61,
        0.49,
        0.57,
        palette("54704b 95a568 87965c bdbe72"),
        1050,
      );
  }
  for (let i = 0; i < 19; i++) {
    let x = -1.26 + r() * 3.85,
      z = r() * 1.9,
      h = 0.37 + z * 0.36,
      c = pick([0xce6441, 0xf4dfb0, 0x30324a, 0x712947]);
    post(x, 0, z, 0.18, 0.074, h, c, 1350);
    oval(x, h, z, 0.083, 0.1, 0.085, 0xb36f44, 260);
    if (i % 4 === 0) {
      post(x + 0.12, h * 0.69, z, 0.015, 0.015, 0.56, 0x4c3436, 180);
      oval(x + 0.12, h * 0.69 + 0.56, z, 0.39, 0.105, 0.36, c, 1200);
    }
  }
  for (let i = 0; i < 2; i++) {
    let x = -2.59 + i * 0.6,
      z = 0.22 - i * 1.17;
    many(1200, (u, v) => dot(x + u * v * 0.35, 0.06 + 0.62 * (1 - u), z, snow));
    oval(x + 0.12, 0.06, z, 0.36, 0.062, 0.098, 0x705649, 380);
  }
  cloud(-2, 2.79, -1.88, 1.33);
}
function light() {
  base(
    (x, z) => [0.14 * sin(2 * x + z), palette("f2dfbc e8c99e fcf2d6")],
    0xd6bc92,
  );
  cloud(-2, 1.62, -1, 1.15);
  cloud(1.86, 1.93, -1.6, 0.86);
  for (let i = 0; i < 19; i++) {
    let x = -2.85 + 0.28 * i,
      z = 1.19 + 0.31 * sin(x * 1.64);
    post(x, -0.15, z, 0.031, 0.028, 0.5, 0x946c4e, 210);
    if (i < 18)
      many(195, (u) =>
        dot(
          x + u * 0.28,
          0.29 - 0.063 * sin(PI * u) + d() * 0.025,
          1.19 + 0.31 * sin((x + u * 0.28) * 1.64),
          0x8c6147,
        ),
      );
  }
  for (let i = 0; i < 83; i++) {
    let x = d() * 5.6,
      z = d() * 3.6;
    if ((x / 3.1) ** 2 + (z / 2.1) ** 2 < 1 && abs(x) > 0.73 && z > 0.95)
      oval(x, 0.1, z, 0.18, 0.085, 0.11, 0xab915a, 350);
  }
  for (let i = 0; i < 5; i++)
    post(
      -0.56 + 0.25 * cos((T * i) / 5),
      2.78,
      0.25 * sin((T * i) / 5),
      0.019,
      0.019,
      0.38,
      0x352b23,
      220,
    );
  post(-0.56, 0, 0, 0.46, 0.23, 2.7, snow, 24500);
  post(-0.56, 2.68, 0, 0.38, 0.39, 0.1, 0x443937, 2400);
  post(-0.56, 2.78, 0, 0.22, 0.22, 0.37, gold, 2300);
  post(-0.56, 3.15, 0, 0.32, 0, 0.32, 0x673e35, 2400);
  many(8500, (u, v, w) =>
    dot(-0.56 - u * 2.96, 2.97 + d() * u * 0.57, d() * u * 0.62, gold),
  );
  many(16500, (u, v, w) =>
    dot(
      0.49 + 1.92 * u,
      0.66 * v,
      w > 0.5 ? 0.94 : 0.06,
      abs(sin(u * 14)) < 0.53 && v > 0.32 && v < 0.75 ? 0x47586a : snow,
    ),
  );
  many(12000, (u, v) =>
    dot(0.41 + 2.08 * u, 0.68 + 0.44 * (1 - abs(2 * v - 1)), v, 0xb26143),
  );
}
export function scene(i) {
  seed = 123 + i;
  pts = [];
  [wave, () => stars(false), park, light, () => stars(true)][i]();
  const data = new Float32Array(pts);
  pts = null;
  return data;
}
