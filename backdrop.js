(function () {
  const tiles = document.querySelector(".tiles");
  const seams = document.querySelector(".seams");
  const GAP = 4;
  const RADIUS = 9;

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clip(poly, nx, ny, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = nx * a[0] + ny * a[1] - c;
      const db = nx * b[0] + ny * b[1] - c;
      if (da <= 0) out.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }

  function cell(site, near, offset, w, h) {
    const m = 400;
    let poly = [[-m, -m], [w + m, -m], [w + m, h + m], [-m, h + m]];
    for (let i = 0; i < near.length && poly.length > 2; i++) {
      const q = near[i];
      const dx = q[0] - site[0];
      const dy = q[1] - site[1];
      const len = Math.hypot(dx, dy);
      const nx = dx / len;
      const ny = dy / len;
      const mx = (site[0] + q[0]) / 2;
      const my = (site[1] + q[1]) / 2;
      poly = clip(poly, nx, ny, nx * mx + ny * my - offset);
    }
    return poly;
  }

  function straight(poly) {
    return "M" + poly.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z";
  }

  function rounded(poly, r) {
    const n = poly.length;
    let d = "";
    for (let i = 0; i < n; i++) {
      const prev = poly[(i + n - 1) % n];
      const v = poly[i];
      const next = poly[(i + 1) % n];
      const l1 = Math.hypot(prev[0] - v[0], prev[1] - v[1]) || 1;
      const l2 = Math.hypot(next[0] - v[0], next[1] - v[1]) || 1;
      const k1 = Math.min(0.45, r / l1);
      const k2 = Math.min(0.45, r / l2);
      const ax = v[0] + (prev[0] - v[0]) * k1;
      const ay = v[1] + (prev[1] - v[1]) * k1;
      const bx = v[0] + (next[0] - v[0]) * k2;
      const by = v[1] + (next[1] - v[1]) * k2;
      d += (i ? "L" : "M") + ax.toFixed(1) + " " + ay.toFixed(1) + "Q" + v[0].toFixed(1) + " " + v[1].toFixed(1) + " " + bx.toFixed(1) + " " + by.toFixed(1);
    }
    return d + "Z";
  }

  function makeSites(w, h, size, rand) {
    const sites = [];
    const cols = Math.ceil(w / size) + 2;
    const rows = Math.ceil(h / size) + 2;
    for (let r = -1; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        if (rand() < 0.1) continue;
        sites.push([(c + 0.5 + (rand() - 0.5) * 0.7) * size, (r + 0.5 + (rand() - 0.5) * 0.7) * size]);
      }
    }
    const extra = Math.round(sites.length * 0.12);
    for (let i = 0; i < extra; i++) {
      const p = [rand() * w, rand() * h];
      let ok = true;
      for (let j = 0; j < sites.length; j++) {
        if (Math.hypot(sites[j][0] - p[0], sites[j][1] - p[1]) < size * 0.55) {
          ok = false;
          break;
        }
      }
      if (ok) sites.push(p);
    }
    return sites;
  }

  function tone(rand) {
    const v = rand();
    if (v < 0.22) return "rgba(255,255,255," + (0.1 + rand() * 0.16).toFixed(3) + ")";
    if (v < 0.7) return "rgba(0,0,0," + (0.04 + rand() * 0.14).toFixed(3) + ")";
    return "rgba(40,40,46," + (0.02 + rand() * 0.08).toFixed(3) + ")";
  }

  function build() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const size = Math.max(110, Math.min(170, Math.round(Math.min(w, h) / 6)));
    const rand = rng(20240611);
    const sites = makeSites(w, h, size, rand);
    const reach = size * 3;
    let outlines = "";
    let stones = "";

    sites.forEach(function (site) {
      const near = sites
        .filter(function (q) {
          return q !== site && Math.abs(q[0] - site[0]) < reach && Math.abs(q[1] - site[1]) < reach;
        })
        .sort(function (a, b) {
          return Math.hypot(a[0] - site[0], a[1] - site[1]) - Math.hypot(b[0] - site[0], b[1] - site[1]);
        });
      const outer = cell(site, near, 0, w, h);
      const inner = cell(site, near, GAP, w, h);
      if (outer.length > 2) outlines += straight(outer);
      if (inner.length > 2) {
        stones += '<path d="' + rounded(inner, RADIUS) + '" fill="' + tone(rand) + '" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>';
      }
    });

    const head = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">';
    const base =
      head +
      '<path d="' + outlines + '" fill="none" stroke="rgba(8,8,12,0.34)" stroke-width="' + (GAP * 2 + 2) + '" stroke-linejoin="round"/>' +
      stones +
      "</svg>";
    const mask =
      head +
      '<path d="' + outlines + '" fill="none" stroke="#000" stroke-width="' + (GAP * 2 - 2) + '" stroke-linejoin="round"/></svg>';

    const baseUrl = 'url("data:image/svg+xml,' + encodeURIComponent(base) + '")';
    const maskUrl = 'url("data:image/svg+xml,' + encodeURIComponent(mask) + '")';

    tiles.style.backgroundImage = baseUrl;
    seams.style.webkitMaskImage = maskUrl;
    seams.style.maskImage = maskUrl;
  }

  let timer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(build, 200);
  });

  build();
})();
