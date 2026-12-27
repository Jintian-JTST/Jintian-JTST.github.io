/* 1D time-dependent Schrödinger equation (ħ = m = 1, box [0, 1]), Crank–Nicolson.
   A web port of my Python script; the barrier and the measure button are additions. */
(function () {
  'use strict';
  const root = document.querySelector('[data-wave]');
  if (!root) return;
  root.hidden = false;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const playButton = root.querySelector('[data-action="play"]');
  const status = root.querySelector('[data-status]');
  const N = 600, dx = 1 / (N + 1), dt = 2e-5, STEPS_PER_FRAME = 8;
  const X0 = 0.25, BARRIER_FROM = 0.62, BARRIER_TO = 0.635;
  const off = -0.5 / (dx * dx), a = dt / 2;
  const V = new Float64Array(N), re = new Float64Array(N), im = new Float64Array(N);
  const dRe = new Float64Array(N), dIm = new Float64Array(N);
  // Thomas factors for (I + i a H): inverse pivots and modified upper diagonal.
  const mRe = new Float64Array(N), mIm = new Float64Array(N), uRe = new Float64Array(N), uIm = new Float64Array(N);
  const p = {};
  let t = 0, raf = 0, scale = 1;

  function factorise() {
    for (let j = 0; j < N; j++) V[j] = 0;
    for (let j = 0; j < N; j++) {
      const x = (j + 1) * dx;
      if (x >= BARRIER_FROM && x < BARRIER_TO) V[j] = p.v0;
    }
    const e = a * off; // off-diagonal of the matrix is i*e
    let prevURe = 0, prevUIm = 0;
    for (let j = 0; j < N; j++) {
      // pivot = 1 + i a (1/dx² + V) - (i e) * u[j-1]
      let br = 1, bi = a * (1 / (dx * dx) + V[j]);
      if (j) { br += e * prevUIm; bi -= e * prevURe; }
      const n = br * br + bi * bi;
      mRe[j] = br / n; mIm[j] = -bi / n;
      prevURe = uRe[j] = -e * mIm[j];
      prevUIm = uIm[j] = e * mRe[j];
    }
  }

  function step() {
    const e = a * off;
    let prevRe = 0, prevIm = 0;
    for (let j = 0; j < N; j++) {
      // right-hand side (I - i a H) psi
      let hr = (1 / (dx * dx) + V[j]) * re[j], hi = (1 / (dx * dx) + V[j]) * im[j];
      if (j) { hr += off * re[j - 1]; hi += off * im[j - 1]; }
      if (j < N - 1) { hr += off * re[j + 1]; hi += off * im[j + 1]; }
      let r = re[j] + a * hi, i = im[j] - a * hr;
      // forward elimination: subtract (i e) * d[j-1]
      r += e * prevIm; i -= e * prevRe;
      prevRe = dRe[j] = r * mRe[j] - i * mIm[j];
      prevIm = dIm[j] = r * mIm[j] + i * mRe[j];
    }
    re[N - 1] = dRe[N - 1]; im[N - 1] = dIm[N - 1];
    for (let j = N - 2; j >= 0; j--) {
      re[j] = dRe[j] - (uRe[j] * re[j + 1] - uIm[j] * im[j + 1]);
      im[j] = dIm[j] - (uRe[j] * im[j + 1] + uIm[j] * re[j + 1]);
    }
    t += dt;
  }

  function packet(x0, sigma, k0) {
    let norm = 0;
    for (let j = 0; j < N; j++) {
      const x = (j + 1) * dx;
      const g = Math.exp(-0.5 * ((x - x0) / sigma) ** 2);
      re[j] = g * Math.cos(k0 * x); im[j] = g * Math.sin(k0 * x);
      norm += g * g * dx;
    }
    const s = 1 / Math.sqrt(norm);
    for (let j = 0; j < N; j++) { re[j] *= s; im[j] *= s; }
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = rect.width, h = rect.height;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const X = (j) => (j + 1) * dx * w;
    const mid = h * 0.62, amp = h * 0.36 / scale;
    if (p.v0 > 0) {
      ctx.fillStyle = 'rgba(242,195,139,' + (0.12 + 0.5 * p.v0 / 6000) + ')';
      ctx.fillRect(BARRIER_FROM * w, 0, (BARRIER_TO - BARRIER_FROM) * w, h);
    }
    const line = (value, colour, width) => {
      ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath();
      for (let j = 0; j < N; j++) {
        const y = mid - value(j) * amp;
        if (j) ctx.lineTo(X(j), y); else ctx.moveTo(X(j), y);
      }
      ctx.stroke();
    };
    line((j) => re[j], 'rgba(140,231,223,.55)', 1);
    line((j) => im[j], 'rgba(242,195,139,.45)', 1);
    line((j) => Math.hypot(re[j], im[j]), 'rgba(233,237,240,.95)', 1.6);
    let norm = 0, beyond = 0;
    for (let j = 0; j < N; j++) {
      const d = (re[j] * re[j] + im[j] * im[j]) * dx;
      norm += d;
      if ((j + 1) * dx >= BARRIER_TO) beyond += d;
    }
    status.textContent = 't = ' + t.toFixed(4) + '  ·  ∫|ψ|² = ' + norm.toFixed(6) + '  ·  P(right of x = 0.635) = ' + beyond.toFixed(3);
  }

  function reset() {
    t = 0;
    packet(X0, p.sigma, p.k0);
    scale = Math.sqrt(1 / (p.sigma * Math.sqrt(Math.PI)));
    factorise();
    draw();
  }

  // Sample a position from |ψ|², then restart from a narrow packet there.
  function measure() {
    let u = Math.random(), j = 0, sum = 0;
    let total = 0;
    for (let i = 0; i < N; i++) total += (re[i] * re[i] + im[i] * im[i]) * dx;
    u *= total;
    while (j < N - 1 && sum + (re[j] * re[j] + im[j] * im[j]) * dx < u) { sum += (re[j] * re[j] + im[j] * im[j]) * dx; j++; }
    packet((j + 1) * dx, 0.015, 0);
    scale = Math.sqrt(1 / (0.015 * Math.sqrt(Math.PI)));
    draw();
  }

  function stop() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    playButton.textContent = 'Play';
  }
  function loop() {
    for (let i = 0; i < STEPS_PER_FRAME; i++) step();
    draw();
    raf = window.requestAnimationFrame(loop);
  }

  root.querySelectorAll('input[type=range]').forEach((input) => {
    const out = root.querySelector('output[for="' + input.id + '"]');
    const read = () => {
      p[input.name] = Number(input.value);
      out.textContent = Number(input.value).toFixed(Number(input.dataset.digits));
    };
    read();
    input.addEventListener('input', () => { read(); reset(); });
  });
  playButton.addEventListener('click', () => {
    if (raf) { stop(); return; }
    playButton.textContent = 'Pause';
    raf = window.requestAnimationFrame(loop);
  });
  root.querySelector('[data-action="measure"]').addEventListener('click', measure);
  root.querySelector('[data-action="reset"]').addEventListener('click', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('resize', draw, { passive: true });
  reset();
})();
