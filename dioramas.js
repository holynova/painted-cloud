// Source coordinates in a 500-unit-wide reproduction. Each object has its own footprint.
export function buildWorld(id, image) {
  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const rgba = ctx.getImageData(0, 0, 1440, image.height).data;
  let seed = 37 + id;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { sin, cos, sqrt, abs, PI, min, max, pow } = Math,
    tau = 2 * PI;
  const jitter = () => rand() - 0.5,
    run = (n, f) => {
      for (let i = 0; i < n; i++) f(rand(), rand(), rand());
    };
  const H = [336, 396, 336, 407, 388][id],
    h = [237, 280, 75, 164, 178][id];
  const Z = (v) => -3 + (6 * (v - h)) / (H - h),
    X = (u) => (u - 250) * 0.016;
  let data = new Float32Array(6 * 1100000),
    n = 0;
  function put(x, y, z, u, v, k = 1) {
    const p =
      4 *
      (min(image.height - 1, max(0, (v * 2.88) | 0)) * 1440 +
        min(1439, max(0, (u * 2.88) | 0)));
    if (n >= data.length) {
      const b = new Float32Array(data.length * 2);
      b.set(data);
      data = b;
    }
    data[n++] = x;
    data[n++] = y;
    data[n++] = z;
    k *= (0.945 + 0.11 * rand()) / 255;
    data[n++] = rgba[p] * k;
    data[n++] = rgba[p + 1] * k;
    data[n++] = rgba[p + 2] * k;
  }
  function mist(x, y, z, width, u, v) {
    for (let j = -3; j <= 3; j++) {
      const r = width * (0.21 + rand() * 0.13),
        mid = y + jitter() * 0.07;
      run(950, (a, b, c) => {
        const t = 2 * a - 1,
          w = sqrt(1 - t * t) * r * sqrt(c);
        put(
          x + j * width * 0.194 + w * cos(tau * b),
          mid + r * t * 0.32,
          z + w * sin(tau * b) * 0.56,
          u + jitter() * 23,
          v + jitter() * 21,
          0.93 + 0.15 * t,
        );
      });
    }
  }
  const masks = [];
  // Turn a sequence of cross-sections into a closed volume. Front and back sample the same painted motif.
  function body(profile, z, thick = 1, scale = 0.016, base = 0, bend = 0) {
    const foot = profile.at(-1)[0];
    masks.push(profile);
    for (let j = 1; j < profile.length; j++) {
      const [v0, l0, r0] = profile[j - 1],
        [v1, l1, r1] = profile[j];
      const len = Math.hypot(v1 - v0, max(abs(l1 - l0), abs(r1 - r0)));
      run(max(80, 2.8 * len * (r1 - l1 + r0 - l0 + 3)), (t, a, w) => {
        let v = v0 + (v1 - v0) * t,
          l = l0 + (l1 - l0) * t,
          r = r0 + (r1 - r0) * t;
        let q = cos(a * tau),
          u = l + (r - l) * (0.5 + 0.5 * q),
          b = sin(a * tau);
        put(
          X(u) + jitter() * 0.012,
          base + (foot - v) * scale + jitter() * 0.012,
          z +
            b * (r - l) * 0.008 * thick +
            bend * (foot - v) +
            jitter() * 0.014,
          u,
          v,
          0.83 + 0.17 * b + 0.075 * q,
        );
      });
    }
  }
  function line(a, b, r, u, v) {
    run(
      (3000 * Math.hypot(...a.map((x, j) => x - b[j])) * r) / 0.04,
      (t, s, w) => {
        put(
          a[0] + (b[0] - a[0]) * t + r * cos(tau * s),
          a[1] + (b[1] - a[1]) * t + r * jitter(),
          a[2] + (b[2] - a[2]) * t + r * sin(tau * s),
          u + jitter() * 4,
          v + jitter() * 4,
        );
      },
    );
  }
  function ground() {
    const excluded = new Uint8Array(H * 500);
    for (const profile of masks)
      for (let j = 1; j < profile.length; j++) {
        let [v, l, r] = profile[j - 1],
          [end, L, R] = profile[j];
        for (let y = v; y < end; y++) {
          let f = (y - v) / (end - v);
          excluded.fill(
            1,
            y * 500 + max(0, Math.floor(l + (L - l) * f) - 2),
            y * 500 + min(500, Math.ceil(r + (R - r) * f) + 2),
          );
        }
      }
    function base(u, v, side = 0) {
      let x = X(u),
        z = Z(v),
        a = x / 4,
        b = z / 3;
      x *= 1 - 0.073 * pow(b, 6);
      z *= 1 - 0.075 * pow(a, 6);
      let y =
        (id === 0 ? 0.105 : id === 4 ? 0.037 : 0.021) *
          (sin(z * 12 + x * 2) + 0.58 * sin(z * 21 + x * 4)) +
        jitter() * 0.02;
      if (id === 1) y += 0.48 * (1 - b) * (0.5 + 0.23 * cos(x * 3));
      let U = u,
        V = v;
      if (excluded[(v | 0) * 500 + (u | 0)]) {
        for (let j = 0; j < 24; j++) {
          U = max(6, min(493, u + jitter() * (50 + j * 12)));
          V = max(h, min(H - 5, v + jitter() * 25));
          if (!excluded[(V | 0) * 500 + (U | 0)]) break;
        }
      }
      if (id === 0) {
        U = 396 + 99 * (0.5 + 0.49 * sin(u * 0.014 + v * 0.026));
        V = 258 + 69 * (0.5 + 0.49 * cos(v * 0.088 + u * 0.005));
        if (side) {
          U = 458 + rand() * 24;
          V = 274 + side * 14;
        }
      }
      if (id === 3 && v < 287 && u > 340) {
        U = 211 + rand() * 107;
        V = 244 + rand() * 42;
      }
      if (id === 2 && v > 329) {
        U = 242 + rand() * 45;
        V = 295 + rand() * 25;
      }
      if (id === 2 && side) {
        U = 201 + rand() * 91;
        V = 291 + rand() * 26;
      }
      if (id === 4 && u > 185 && u < 333 && v < 284) {
        U = 135 + rand() * 41;
        V = v;
      }
      if (id === 1 && v > h) {
        U = 342 + rand() * 48;
        V = 295 + rand() * 17;
        if (abs(x - 0.46 * sin(z * 1.9)) < 0.26) {
          U = 301 + rand() * 8;
          V = 364;
        }
      }
      if (id === 2 && v < 155 && u > 295) {
        U = 188 + rand() * 25;
        V = 146 + rand() * 18;
      }
      if (id === 3 && u > 211 && u < 257 && v < 193) {
        U = 172;
        V = 211;
      }

      put(
        x * (1 - 0.045 * side),
        y - side * (0.48 + 0.08 * sin(x * 3 - z)),
        z * (1 - 0.045 * side),
        U,
        V,
        1 - side * 0.67,
      );
    }
    run(245000, (a, b) => base(500 * a, h + (H - h) * b));
    run(57000, (a, b, c) =>
      b < 0.5
        ? base(a * 500, c < 0.5 ? h : H - 0.1, rand())
        : base(c < 0.5 ? 0.1 : 499.8, h + a * (H - h), rand()),
    );
  }
  function sky() {
    // A vault of paint behind the horizon, with an open, irregular rim.
    run(210000, (a, b, c) => {
      let u = a * 500,
        v = b * (h + 15),
        q = a * 2 - 1;
      if (
        v < 7 + 12 * sin(a * 18) + 34 * q ** 6 + 18 * c ||
        abs(q) > 0.99 - 0.035 * sin(v * 0.08) - c * 0.025
      )
        return;
      let U = u;
      if (id === 1 && u > 65 && u < 137 && v > 25 && v < 280)
        U = 145 + rand() * 48;
      put(
        X(u),
        0.0144 * (h + 12 - v),
        -3.13 + 1.09 * q * q + 0.12 * sin(v * 0.056 + a * 5) + 0.11 * c,
        U,
        v,
      );
    });
  }
  function boat(u, v, width, angle, sx, sy) {
    const z = Z(v),
      x = X(u);
    run(13000, (a, b, c) => {
      const t = a * 2 - 1,
        w = (1 - t * t) * 0.18 * cos(tau * b),
        y = 0.1 + 0.27 * t * t + 0.14 * sin(tau * b);
      put(
        x + width * t * cos(angle) - w * sin(angle),
        y,
        z + w * cos(angle) + t * width * sin(angle),
        sx + width * t * 55,
        sy + sin(tau * b) * 5 - 12 * t * t,
        0.95 + 0.18 * sin(tau * b),
      );
    });
  }
  function wave() {
    // Multiple swept arcs form a curling tunnel with a foam lip, ribbed back and open underside.
    function breaker(dx, z0, s, span) {
      const arc = (t, q) => {
        const a = -0.54 + 3.72 * t;
        const k = 1 - 0.18 * q * q + 0.026 * sin(10 * q) + 0.012 * sin(q * 31);
        return [
          dx + s * (-1.47 * cos(a) + 0.27 * t * t + 0.27 * q),
          s * k * (0.81 + 1.94 * sin(a) + 1.44 * t),
          z0 + span * q,
        ];
      };
      for (let j = 0; j < 390; j++) {
        let q = (2 * j) / 389 - 1,
          shade = 0.88 + 0.22 * rand(),
          stripe = rand();
        run(365, (t, a, b) => {
          let [x, y, z] = arc(t, q);
          let foam = t > 0.65 + 0.19 * stripe;
          if (abs(q) > 0.984 && t < 0.6) {
            let k = rand();
            put(
              x - s * (1 - t) * k * 0.94,
              y * (1 - k * k) * rand(),
              z,
              128 + stripe * 61,
              89 + 24 * stripe,
              0.8,
            );
          }
          put(
            x + 0.025 * jitter(),
            y + 0.026 * jitter(),
            z + 0.024 * jitter(),
            foam ? 171 + rand() * 96 : 124 + stripe * 72,
            foam
              ? 49 + rand() * 55
              : 89 + 24 * stripe + 3 * sin(t * 10 + q) + rand() * 6,
            shade,
          );
          // The rear of the breaker slopes all the way down to the water.
          if (t < 0.71) {
            let f = a;
            put(
              x - s * (1 - t) * f * 0.94,
              y * (1 - f * f),
              z + 0.02 * jitter(),
              122 + 60 * stripe,
              94 + 25 * b,
              0.74 + 0.25 * f,
            );
          }
        });
      }
      for (let j = 0; j < 85; j++) {
        let q = rand() * 2 - 1,
          [x, y, z] = arc(0.68 + 0.32 * rand(), q),
          l = (0.12 + 0.53 * rand()) * s,
          bend = jitter();
        run(220, (t, a, b) => {
          let r = (0.12 * (1 - t) + 0.019) * s;
          put(
            x + l * t + jitter() * r,
            y + l * (1.03 * t - 1.51 * t * t) + jitter() * r,
            z + t * bend * 0.39 + r * jitter(),
            190 + rand() * 36,
            32 + rand() * 17,
            1.06,
          );
        });
      }
      run(3400, (t, a, b) => {
        let [x, y, z] = arc(0.79 + 0.21 * rand(), 2 * a - 1);
        put(
          x + s * t * 1.16,
          y + s * (b * sin(t * 3.14) - t * t * 2),
          z + jitter(),
          208,
          46,
        );
      });
    }
    breaker(-1.68, -0.44, 1.13, 1.71);
    breaker(-1.68, 1.92, 0.52, 0.87);
    body(
      [
        [216, 316, 319],
        [229, 305, 328],
        [245, 278, 354],
        [248, 261, 365],
      ],
      -2.32,
      0.96,
      0.023,
    );
    boat(319, 295, 1.49, -0.23, 306, 311);
    boat(396, 261, 1.29, -0.38, 353, 249);
    boat(127, 263, 0.83, 0.28, 83, 224);
    for (let j = 0; j < 4; j++) {
      const x = 0.34 + rand() * 3,
        y = 1.35 + rand() * 1.69,
        z = -2.78 + rand() * 0.44;
      mist(x, y, z, 0.72, 350, 50);
    }
  }
  function night(river) {
    sky();
    for (const [u, v, r] of river
      ? [
          [25, 71, 5],
          [126, 65, 6],
          [192, 49, 7],
          [237, 55, 7],
          [275, 66, 8],
          [310, 91, 7],
          [345, 80, 7],
          [338, 48, 5],
        ]
      : [
          [54, 17, 20],
          [116, 11, 10],
          [172, 16, 16],
          [205, 24, 10],
          [304, 34, 24],
          [352, 94, 18],
          [454, 71, 41],
          [163, 129, 13],
          [177, 209, 28],
          [62, 191, 16],
        ]) {
      const z = -1.88 + rand() * 0.8;
      run(r * 280, (a, b, c) => {
        let R = sqrt(a),
          dx = R * r * cos(b * tau),
          dy = R * r * sin(b * tau);
        put(
          X(u + dx),
          0.0144 * (h + 12 - v - dy),
          z + r * 0.012 * sqrt(1 - a) * (c < 0.5 ? 1 : -1),
          u + dx,
          v + dy,
          1.11,
        );
      });
    }
    if (!river) {
      body(
        [
          [24, 98, 99],
          [53, 90, 102],
          [92, 91, 102],
          [128, 88, 111],
          [165, 80, 116],
          [196, 79, 123],
          [233, 71, 127],
          [264, 76, 142],
          [295, 81, 165],
          [334, 60, 192],
          [372, 71, 210],
          [395, 92, 222],
        ],
        1.57,
        0.61,
        0.0124,
      );
      body(
        [
          [121, 74, 75],
          [196, 78, 97],
          [285, 97, 119],
          [365, 86, 136],
        ],
        1.93,
        0.5,
        0.013,
      );
      body(
        [
          [230, 144, 146],
          [264, 140, 155],
          [297, 147, 181],
          [382, 131, 225],
        ],
        1.15,
        0.65,
        0.013,
      );
      for (let j = 0; j < 3; j++)
        run(28000, (a, b, c) => {
          let x = 8 * a - 4,
            k = 1.02 + sin(x * 2 + j) * 0.22 + 0.11 * j;
          put(
            x,
            k * (1 - b * b),
            -2.2 + 0.59 * j + b * 0.63,
            200 + 280 * a,
            253 + j * 12 + b * 14,
            0.9,
          );
        });
    } else {
      boat(265, 284, 1.07, 0.18, 259, 281);
      for (const u of [227, 253, 303])
        line(
          [X(u), 0.21, Z(284)],
          [X(u) + 0.07, 1.57, Z(284)],
          0.016,
          254,
          237,
        );
      for (let u of [370, 392])
        body(
          [
            [311, u - 2, u + 2],
            [323, u - 8, u + 7],
            [341, u - 13, u + 10],
            [380, u - 12, u + 10],
          ],
          2.21,
          0.86,
          0.016,
        );
    }
    for (let j = 0; j < 53; j++) {
      let u = rand() * 480 + 10,
        x = X(u),
        z = river ? -2.94 + rand() * 0.55 : rand() * 4.6 - 1.77;
      if (!river && u < 174) continue;
      let y = river ? 0 : 0.46 * (1 - z / 3) * (0.5 + 0.23 * cos(x * 3)),
        w = 0.12 + rand() * 0.19,
        H = 0.22 + rand() * 0.36;
      for (const side of [-1, 1])
        run(620, (a, b, c) =>
          put(
            x + w * side,
            y + H * 0.71 * a,
            z + w * (2 * b - 1),
            river ? u : 316 + 12 * b,
            river ? 164 + a * 11 : 334 + 10 * a,
            0.77,
          ),
        );
      run(1640, (a, b, c) => {
        const f = 2 * a - 1,
          roof = b > 0.71,
          lit = abs(f) < 0.27 && b > 0.19 && b < 0.46;
        put(
          x + w * f,
          y + (roof ? 0.71 + 0.32 * (1 - abs(f)) : b) * H,
          z + w * (roof ? 2 * c - 1 : c < 0.5 ? 1 : -1),
          lit ? 54 : river ? u : 300 + rand() * 120,
          lit ? 17 : river ? 164 + rand() * 12 : roof ? 364 : 331 + rand() * 11,
          lit ? 1.35 : 1,
        );
      });
    }
    if (!river)
      body(
        [
          [250, 282, 283],
          [311, 278, 287],
          [315, 271, 293],
          [344, 270, 294],
        ],
        0.05,
        1,
        0.018,
        0.24,
      );
  }
  function park() {
    for (let j = 0; j < 10; j++) {
      let u = [83, 125, 180, 246, 313, 385, 425, 459, 467, 268][j],
        z = -2.95 + rand() * 1.15;
      line(
        [X(u), 0, z],
        [X(u) + jitter() * 0.46, 2.9, z],
        0.055 + rand() * 0.069,
        315,
        93,
      );
      for (let k = 0; k < 7; k++) {
        const x = X(u) + jitter() * 1.5,
          y = 2.73 + jitter() * 0.86;
        run(1650, (a, b, c) => {
          const t = 2 * a - 1,
            w = sqrt(1 - t * t) * (0.69 + c * 0.16);
          put(
            x + w * cos(tau * b),
            y + 0.62 * t,
            z + w * sin(tau * b),
            max(70, min(424, u + jitter() * 44)),
            14 + rand() * 24,
            1 + 0.25 * t,
          );
        });
      }
    }
    function person(u, v, w, height, umbrella = false) {
      const y = v - height,
        z = Z(v);
      body(
        [
          [y, u - 2, u + 2],
          [y + height * 0.06, u - w * 0.29, u + w * 0.26],
          [y + height * 0.16, u - w * 0.21, u + w * 0.19],
          [y + height * 0.21, u - w * 0.39, u + w * 0.32],
          [y + height * 0.47, u - w * 0.24, u + w * 0.26],
          [v - 5, u - w * 0.58, u + w * 0.6],
          [v, u - w * 0.53, u + w * 0.52],
        ],
        z,
        0.8,
        0.015,
      );
      if (umbrella) {
        line(
          [X(u) - 0.15, height * 0.008, z],
          [X(u) - 0.15, height * 0.018, z],
          0.013,
          233,
          83,
        );
        run(5400, (a, b, c) => {
          let r = sqrt(a) * w * 0.017;
          put(
            X(u) - 0.15 + r * cos(tau * b),
            height * 0.018 - 0.18 * a,
            z + r * sin(tau * b),
            u + cos(tau * b) * w * sqrt(a),
            y - 12 + a * 8,
          );
        });
      }
    }
    for (const p of [
      [53, 198, 22, 99],
      [251, 188, 25, 107, true],
      [226, 195, 16, 61],
      [176, 143, 12, 73],
      [108, 151, 14, 47],
      [161, 171, 18, 43, true],
      [134, 184, 18, 45],
      [358, 134, 11, 38],
      [438, 148, 17, 53],
    ])
      person(...p);
    body(
      [
        [41, 388, 409],
        [51, 385, 411],
        [65, 378, 423],
        [70, 388, 416],
        [87, 389, 412],
        [99, 380, 423],
        [142, 380, 421],
        [157, 378, 436],
        [173, 387, 453],
        [228, 392, 465],
        [280, 388, 474],
        [298, 397, 460],
      ],
      1.91,
      0.76,
      0.015,
    );
    line([2.08, 2.13, 1.94], [2.84, 3.78, 1.45], 0.018, 410, 55);
    run(12500, (a, b, c) => {
      let r = sqrt(a) * 0.77;
      put(
        2.82 + r * cos(b * tau),
        3.91 - 0.44 * a - 0.46 * r * cos(b * tau),
        1.43 + r * sin(b * tau),
        441 + 6 * r * cos(b * tau),
        51 + 5 * r * sin(b * tau),
        0.91 + 0.24 * c,
      );
    });
    for (const [u, v, w] of [
      [110, 258, 46],
      [160, 272, 35],
      [292, 214, 26],
      [330, 207, 24],
      [88, 188, 19],
    ]) {
      body(
        [
          [v - 80, u - 6, u + 5],
          [v - 64, u - 14, u + 11],
          [v - 54, u - 6, u + 7],
          [v - 37, u - 17, u + 15],
          [v - 15, u - 11, u + 18],
          [v - 9, u - w, u + 23],
          [v, u - w, u + 18],
        ],
        Z(v),
        0.83,
        0.015,
      );
    }
    body(
      [
        [226, 123, 135],
        [245, 109, 146],
        [260, 24, 141],
        [278, 17, 147],
        [302, 4, 144],
      ],
      2.29,
      0.27,
      0.015,
    );
    body(
      [
        [230, 213, 232],
        [244, 204, 238],
        [262, 191, 232],
        [278, 189, 203],
      ],
      1.27,
      0.62,
      0.016,
      0.04,
    );
    for (let u of [200, 216, 232])
      line([X(u), 0, 1.27], [X(u), 0.41, 1.27], 0.035, 220, 252);
  }
  function lighthouse() {
    body(
      [
        [9, 226, 228],
        [14, 221, 233],
        [31, 220, 235],
        [34, 214, 241],
        [42, 215, 241],
        [46, 218, 239],
        [166, 212, 245],
        [189, 209, 250],
      ],
      -1.76,
      1,
      0.021,
    );
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12;
      line(
        [-0.36 + 0.207 * sin(a), 3.2, -1.76 + 0.207 * cos(a)],
        [-0.36 + 0.207 * sin(a), 3.36, -1.76 + 0.207 * cos(a)],
        0.009,
        221,
        25,
      );
    }
    for (let side of [-1, 1])
      run(34000, (a, b, c) => {
        let x = 1.73 + a * 2.14,
          z = -2.95 + c * 1.15;
        if (b < 0.72)
          put(x, b * 2.15, side < 0 ? -2.95 : -1.8, 385 + a * 107, 93 + b * 93);
        else
          put(
            x,
            1.56 + 0.56 * (1 - abs(c * 2 - 1)),
            z,
            390 + 100 * a,
            57 + rand() * 29,
          );
      });
    for (let x of [1.73, 3.87])
      run(7500, (a, b, c) =>
        put(
          x,
          b * (1.56 + 0.56 * (1 - abs(a * 2 - 1))),
          -2.95 + a * 1.15,
          352 + a * 29,
          117 + b * 48,
          0.83,
        ),
      );
    boat(300, 214, 0.61, 0.13, 380, 187);
    for (let j = 0; j < 12; j++) {
      let a = (j * tau) / 12;
      line(
        [3.54, 0.56, -0.31],
        [3.54, 0.56 + 0.54 * sin(a), -0.31 + 0.54 * cos(a)],
        0.017,
        490,
        220,
      );
    }
    run(6500, (a, b, c) =>
      put(
        3.54 + 0.1 * b,
        0.56 + (0.55 + 0.04 * c) * sin(tau * a),
        -0.31 + (0.55 + 0.04 * c) * cos(tau * a),
        482,
        227,
      ),
    );
    for (let j = 0; j < 3; j++) {
      const x = -3.22 + rand() * 2.32,
        y = 1.56 + rand() * 1.12;
      mist(x, y, -2.69, 0.92, 110, 45);
    }
    for (let x of [1.8, 2.48])
      for (let s of [-1, 1])
        line(
          [x + 0.17 * s, 0, 0.12 + 0.23 * s],
          [x, 1.24, 0.12],
          0.041,
          361,
          232,
        );
    line([1.57, 1.24, 0.12], [2.66, 1.24, 0.12], 0.056, 380, 202);
    line([1.7, 0, 0.12], [2.5, 1.24, 0.12], 0.024, 380, 202);
    line([2.55, 0, 0.12], [1.8, 1.24, 0.12], 0.024, 380, 202);
    for (let i = 0; i < 23; i++)
      line(
        [-2.6 + i * 0.084, 0, -2.77],
        [-2.6 + i * 0.084, 0.21, -2.77],
        0.015,
        153,
        170,
      );
    line([-2.64, 0.21, -2.77], [-0.61, 0.21, -2.77], 0.036, 156, 172);
  }
  [wave, () => night(false), park, lighthouse, () => night(true)][id]();
  ground();
  return data.slice(0, n);
}
