/* 야구 전술 교본 — 엔진: 월드 좌표(미터), 이동 계획, 공 궤적, 자동 검사
   좌표: 홈 (0,0), x = 1루 쪽 +, y = 중견수 쪽 +, 높이 h(미터) */
(function () {
  const BTM = (window.BTM = window.BTM || {});

  const B = { H: [0, 0], '1B': [19.4, 19.4], '2B': [0, 38.8], '3B': [-19.4, 19.4], M: [0, 18.44] };
  const GL = { '1B': [19.1, 19.9], '2B': [0.5, 38.1], '3B': [-18.7, 20.6], H: [0, 0.7] };
  const FIELD = { pole: 95, center: 110 };
  const POS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  const POS_KO = { P: '투수', C: '포수', '1B': '1루수', '2B': '2루수', '3B': '3루수', SS: '유격수', LF: '좌익수', CF: '중견수', RF: '우익수' };

  // 기본 정위치(우타 당겨치기 대비 3루 쪽으로 살짝 이동), 아마추어 구장 기준
  const DEF = { P: [0, 18.44], C: [0, -1.2], '1B': [21, 25], '2B': [7.5, 38.5], '3B': [-20.5, 25.5], SS: [-11, 38.5], LF: [-45, 60], CF: [-4, 82], RF: [38, 65] };
  const DP = { '2B': [5, 35.6], SS: [-7.5, 35.8] };
  const HOLD1B = [19.9, 18.9];
  const LEAD = { R1: [16.9, 21.9], R2: [-2.8, 36.0], R3: [-17.3, 17.3], BR: [0.9, -0.3] };

  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const unit = (a, b) => { const d = D(a, b) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const along = (a, b, d) => { const u = unit(a, b); return [a[0] + u[0] * d, a[1] + u[1] * d]; };
  const beyond = (a, b, d) => { const u = unit(a, b); return [b[0] + u[0] * d, b[1] + u[1] * d]; };
  const offLine = (a, b, p) => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / (D(a, b) || 1);

  // ---------- 이동 계획 ----------
  function plan(start) {
    const w = [[-99, start]];
    const api = {
      w,
      last() { return w[w.length - 1]; },
      at() { return api.last()[1]; },
      run(to, speed, t, lin) {
        const l = api.last(); if (t > l[0]) w.push([t, l[1]]);
        const t0 = Math.max(t, l[0]);
        w.push([t0 + D(l[1], to) / speed, to, lin ? 1 : 0]); return api;
      },
      curve(pts, speed, t) {
        pts.forEach((q, i) => api.run(q, speed, i === 0 ? t : 0, i > 0));
        return api;
      },
      to(to, t0, t1) {
        const l = api.last(); if (t0 > l[0]) w.push([t0, l[1]]);
        w.push([Math.max(t1, t0 + 0.01), to]); return api;
      },
      end() { return api.last(); }
    };
    return api;
  }
  function posAt(w, t) {
    if (t <= w[0][0]) return w[0][1];
    for (let i = 1; i < w.length; i++) {
      if (t < w[i][0]) {
        const a = w[i - 1], b = w[i];
        let u = (t - a[0]) / (b[0] - a[0]);
        const nx = w[i + 1];
        if (b[2] === 1) { if (!(nx && nx[2] === 1)) u = 0.6 * u + 0.4 * (1 - (1 - u) * (1 - u)); }
        else if (nx && nx[2] === 1) u = 0.6 * u + 0.4 * u * u;
        else u = 0.55 * u + 0.45 * u * u * (3 - 2 * u);
        return lerp(a[1], b[1], u);
      }
    }
    return w[w.length - 1][1];
  }
  const arrival = (p) => p.end()[0];

  // ---------- 공 ----------
  const pitch = () => ({ k: 'pitch', t0: -0.45, t1: 0, a: [0, 17.4], b: [0, 0.4], h0: 1.9, h1: 0.8 });
  const ground = (a, b, t0, t1, opt = {}) => ({ k: 'ground', t0, t1, a, b, hop: opt.hop ?? 1.4, n: opt.n ?? 4.5, ex: opt.ex ?? 1.8 });
  const fly = (a, b, t0, t1, apex) => ({ k: 'fly', t0, t1, a, b, apex, h0: 1, h1: 0.2 });
  const held = (who, t0, t1 = 99) => ({ k: 'held', who, t0, t1 });
  function throwTo(a, b, t0, speed, opt = {}) {
    const d = D(a, b);
    return { k: 'throw', t0, t1: t0 + d / speed, a, b, h0: opt.h0 ?? 1.8, h1: opt.h1 ?? 1.3, apex: opt.apex ?? Math.min(3.5, 0.6 + d * 0.035) };
  }

  function ballAt(sc, t) {
    const segs = sc.ball;
    if (!segs.length || t < segs[0].t0) return { p: sc.ballStart || [0.4, 18.2], h: 1.7 };
    let s = segs[0];
    for (const x of segs) if (t >= x.t0) s = x;
    const u = Math.min(1, Math.max(0, (t - s.t0) / Math.max(0.001, s.t1 - s.t0)));
    switch (s.k) {
      case 'pitch': return { p: lerp(s.a, s.b, u), h: s.h0 + (s.h1 - s.h0) * u };
      case 'ground': { const v = 1 - Math.pow(1 - u, s.ex); return { p: lerp(s.a, s.b, v), h: 0.1 + s.hop * Math.pow(1 - v, 1.3) * Math.abs(Math.sin(Math.PI * s.n * v)) }; }
      case 'fly': return { p: lerp(s.a, s.b, u), h: s.h0 + (s.h1 - s.h0) * u + s.apex * 4 * u * (1 - u) };
      case 'throw': return { p: lerp(s.a, s.b, u), h: s.h0 + (s.h1 - s.h0) * u + s.apex * 4 * u * (1 - u) };
      case 'held': return { p: posAt(sc.actors[s.who].w, t), h: 1.0, who: s.who };
    }
    return { p: [0, 0], h: 0 };
  }

  // 포구·송구 순간(칩이 눌렸다 튀고, 앞으로 기우는 연출용)
  function events(sc) {
    const ev = [];
    const segs = sc.ball;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], n = segs[i + 1], p = segs[i - 1];
      if (s.k === 'held' && p) ev.push({ k: 'catch', who: s.who, t: s.t0 });
      if (s.k === 'throw' && p && p.k === 'held') ev.push({ k: 'throw', who: p.who, t: s.t0 });
    }
    return ev;
  }

  // ---------- 자동 검사 ----------
  function lint(sc) {
    const out = [];
    let worst = { v: 0, k: '' };
    for (const [k, a] of Object.entries(sc.actors)) {
      for (let i = 1; i < a.w.length; i++) {
        const s = a.w[i - 1], e = a.w[i];
        if (s[0] < -50 || e[0] - s[0] <= 0) continue;
        const v = D(s[1], e[1]) / (e[0] - s[0]);
        if (v > worst.v) worst = { v, k };
      }
    }
    out.push([worst.v <= 8.5, `가장 빠른 이동: ${POS_KO[worst.k] || worst.k} 평균 ${worst.v.toFixed(1)}m/s (한계 8.5m/s)`]);
    const over = POS.filter((k) => (sc.tasks[k] || []).length > 2);
    out.push([over.length === 0, over.length ? `과제 3개 이상: ${over.map((k) => POS_KO[k]).join(', ')}` : '모든 선수 과제 2개 이하']);
    for (const r of sc.checks?.relays || []) {
      const p = posAt(sc.actors[r.who].w, r.t);
      const off = offLine(r.a, r.b, p);
      out.push([off < 1.2, `중계 일직선: ${POS_KO[r.who]}와 ${r.label} 직선 사이 ${off.toFixed(2)}m`]);
    }
    for (const r of sc.checks?.ready || []) {
      const at = readyTime(sc.actors[r.who].w, r.pt);
      out.push([at <= r.t, `${POS_KO[r.who]} ${r.label} 도착 ${at.toFixed(2)}초 (기한 ${r.t.toFixed(2)}초)`]);
    }
    if (sc.checks?.keystone) {
      const k = sc.checks.keystone;
      const near = relayKeystone(k.fieldPt, k.target, DEFAULT_START(sc, '2B'), DEFAULT_START(sc, 'SS')), other = near === '2B' ? 'SS' : '2B';
      out.push([k.out === near && sc.roles[near] === 'cut', `키스톤 규칙: ${POS_KO[near]}가 외야로 따라 나가 중계`]);
      const cov = Math.min(...[0, 0.5, 1, 1.5, 2].map((dt) => D(posAt(sc.actors[other].w, k.t + dt), B['2B'])));
      out.push([cov < 2.5, `키스톤 규칙: ${POS_KO[other]} 2루 커버 (베이스까지 ${cov.toFixed(1)}m)`]);
    }
    let minD = 99, pair = '';
    for (let t = sc.T0; t <= sc.T1; t += 0.1) {
      for (let i = 0; i < POS.length; i++) for (let j = i + 1; j < POS.length; j++) {
        const d = D(posAt(sc.actors[POS[i]].w, t), posAt(sc.actors[POS[j]].w, t));
        if (d < minD) { minD = d; pair = POS_KO[POS[i]] + '–' + POS_KO[POS[j]]; }
      }
    }
    out.push([minD >= 1.5, `수비수 간 최소 거리: ${pair} ${minD.toFixed(1)}m`]);
    return out;
  }
  function DEFAULT_START(sc, k) { return sc.actors[k].w[0][1]; }
  // 중계 키스톤 규칙: 3루 송구는 유격수가 기본, 2루수는 우중간(오른쪽)부터. 그 밖에는 낙구 지점에 더 가까운 키스톤.
  function relayKeystone(fp, target, s2B, sSS) {
    if (target === '3B') return fp[0] > 12 ? '2B' : 'SS';
    return D(s2B, fp) < D(sSS, fp) ? '2B' : 'SS';
  }
  function readyTime(w, pt) {
    for (let t = -1; t < 20; t += 0.02) if (D(posAt(w, t), pt) < 0.8) return t;
    return 99;
  }

  Object.assign(BTM, { relayKeystone, B, GL, FIELD, POS, POS_KO, DEF, DP, HOLD1B, LEAD, D, lerp, unit, along, beyond, offLine, plan, posAt, arrival, pitch, ground, fly, held, throwTo, ballAt, events, lint });
})();
