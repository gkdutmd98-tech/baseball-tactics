/* 야구 전술 교본 — 필드 그리기와 카메라(위에서 보기 / 중계 시점 / 내 포지션 시점) */
(function () {
  const BTM = window.BTM;
  const { B, FIELD, D } = BTM;

  const COL = {
    stands: '#16291d', grass: '#3f8f4f', stripe: '#469a57', grassIn: '#469a57', dirt: '#c98a5e', track: '#a8754d',
    wall: '#0f1d14', chalk: 'rgba(255,255,255,.95)', body: '#2f7be0', crown: '#1a5fc4', brim: '#1752ab', tag: '#10294d', runner: '#e0453a'
  };
  const ROLE = {
    field: { name: '처리', c: '#ff7a1a' }, cut: { name: '중계', c: '#f4c22b' }, cover: { name: '커버', c: '#2fb4f0' },
    back: { name: '백업', c: '#a98bff' }, hold: { name: '지킴', c: '#e8ece9' }
  };

  function fenceR(th) { const a = Math.abs(th) / (Math.PI / 4); return FIELD.pole + (FIELD.center - FIELD.pole) * (1 - a * a); }
  function fencePts(inset = 0, n = 64) {
    const out = [];
    for (let i = 0; i <= n; i++) { const th = -Math.PI / 4 + (i / n) * Math.PI / 2; const r = fenceR(th) - inset; out.push([r * Math.sin(th), r * Math.cos(th)]); }
    return out;
  }
  function circlePts(c, r, n = 28) { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } return o; }
  const FENCE = fencePts(), TRACK_IN = fencePts(4.5);
  const LP = FENCE[0], RP = FENCE[FENCE.length - 1];
  const GROUND = [...FENCE, [RP[0] + 18, RP[1] - 2], [40, -32], [-40, -32], [LP[0] - 18, LP[1] - 2]];
  const DIRT = (() => {
    const t = 27.53, o = [[0, -1.5], [t + 1, t - 0.6]];
    const a0 = Math.atan2(t - 18.44, t);
    for (let i = 0; i <= 40; i++) { const a = a0 + (i / 40) * (Math.PI - 2 * a0); o.push([29 * Math.cos(a), 18.44 + 29 * Math.sin(a)]); }
    o.push([-t - 1, t - 0.6]);
    return o;
  })();
  const G = 17.3, GRASS_IN = [[0, 19.4 - G], [G, 19.4], [0, 19.4 + G], [-G, 19.4]];

  // ---------- 카메라 ----------
  // ortho: {type:'ortho', cx, cy, s}   persp: {type:'persp', eye:[x,y,z], tgt:[x,y,z], F}
  const V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  };
  const NEAR = 1.2;
  function makeView(cam, W, H, topPad) {
    if (cam.type === 'ortho') {
      return {
        cam, W, H, persp: false,
        cs(x, y, h = 0) { return [x, y, h]; },
        P(x, y, h = 0) { return { x: (x - cam.cx) * cam.s + W / 2, y: H / 2 + topPad / 2 - (y - cam.cy) * cam.s - h * cam.s * 0.5, k: cam.s, z: 1 }; }
      };
    }
    const f = V.norm(V.sub(cam.tgt, cam.eye));
    const r = V.norm(V.cross(f, [0, 0, 1]));
    const u = V.cross(r, f);
    const toCam = (x, y, h = 0) => { const d = V.sub([x, y, h], cam.eye); return [V.dot(d, r), V.dot(d, u), V.dot(d, f)]; };
    const proj = (c) => ({ x: W / 2 + (c[0] / c[2]) * cam.F, y: H * 0.5 - (c[1] / c[2]) * cam.F, k: cam.F / c[2], z: c[2] });
    return {
      cam, W, H, persp: true, toCam, proj,
      P(x, y, h = 0) { const c = toCam(x, y, h); return c[2] < NEAR ? null : proj(c); }
    };
  }
  function clipNear(pts) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ai = a[2] >= NEAR, bi = b[2] >= NEAR;
      if (ai) out.push(a);
      if (ai !== bi) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
    }
    return out;
  }
  function polyPath(ctx, view, pts, closed = true) {
    ctx.beginPath();
    if (!view.persp) {
      pts.forEach((p, i) => { const q = view.P(p[0], p[1], 0); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
      if (closed) ctx.closePath();
      return true;
    }
    let c = pts.map((p) => view.toCam(p[0], p[1], 0));
    if (closed) c = clipNear(c);
    else {
      // 열린 선분: 첫 구간만 단순 처리
      const seg = [];
      for (let i = 0; i < c.length - 1; i++) {
        let a = c[i], b = c[i + 1];
        if (a[2] < NEAR && b[2] < NEAR) continue;
        if (a[2] < NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]; }
        if (b[2] < NEAR) { const t = (NEAR - b[2]) / (a[2] - b[2]); b = [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, NEAR]; }
        seg.push(a, b);
      }
      c = seg;
    }
    if (c.length < 2) return false;
    c.forEach((q, i) => { const p = view.proj(q); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    if (closed) ctx.closePath();
    return true;
  }
  function fill(ctx, view, pts, color) { if (polyPath(ctx, view, pts)) { ctx.fillStyle = color; ctx.fill(); } }

  function drawField(ctx, view) {
    const { W, H } = view;
    ctx.fillStyle = COL.stands; ctx.fillRect(0, 0, W, H);
    if (view.persp) { ctx.fillStyle = '#122218'; ctx.fillRect(0, 0, W, H * 0.25); }
    ctx.save();
    if (polyPath(ctx, view, GROUND)) { ctx.fillStyle = COL.grass; ctx.fill(); ctx.clip(); }
    for (let i = -16; i < 20; i += 2) fill(ctx, view, [[-130, i * 7], [130, i * 7], [130, i * 7 + 7], [-130, i * 7 + 7]], COL.stripe);
    ctx.restore();
    // 워닝트랙
    if (polyPath(ctx, view, [...FENCE, ...TRACK_IN.slice().reverse()])) { ctx.fillStyle = COL.track; ctx.fill(); }
    ctx.lineJoin = 'round';
    if (polyPath(ctx, view, FENCE, false)) { ctx.strokeStyle = COL.wall; ctx.lineWidth = 4; ctx.stroke(); }
    fill(ctx, view, DIRT, COL.dirt);
    fill(ctx, view, GRASS_IN, COL.grassIn);
    for (const k of ['1B', '2B', '3B']) fill(ctx, view, circlePts(B[k], 3.0), COL.dirt);
    fill(ctx, view, circlePts([0, 0], 4.2), COL.dirt);
    fill(ctx, view, circlePts(B.M, 2.74), COL.dirt);
    // 파울라인
    ctx.strokeStyle = COL.chalk; ctx.lineWidth = 2;
    if (polyPath(ctx, view, [[0, 0], RP], false)) ctx.stroke();
    if (polyPath(ctx, view, [[0, 0], LP], false)) ctx.stroke();
    ctx.lineWidth = 1.2;
    for (const sx of [-1, 1]) if (polyPath(ctx, view, [[sx * 0.45, -0.9], [sx * 1.67, -0.9], [sx * 1.67, 0.93], [sx * 0.45, 0.93]])) ctx.stroke();
    // 투수판·베이스
    fill(ctx, view, [[-0.3, 18.36], [0.3, 18.36], [0.3, 18.52], [-0.3, 18.52]], '#fff');
    for (const k of ['1B', '2B', '3B']) {
      const p = view.P(B[k][0], B[k][1]); if (!p) continue;
      const s = Math.max(6, 0.38 * p.k);
      ctx.save(); ctx.translate(p.x, p.y); if (view.persp) ctx.scale(1, 0.45); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#fff'; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore();
    }
    fill(ctx, view, [[0, 0], [0.22, 0.22], [0.22, 0.43], [-0.22, 0.43], [-0.22, 0.22]], '#fff');
    const hp = view.P(0, 0.2); if (hp && !view.persp) { const s = Math.max(5, 0.43 * hp.k); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(hp.x, hp.y + s * 0.4); ctx.lineTo(hp.x + s / 2, hp.y); ctx.lineTo(hp.x + s / 2, hp.y - s / 2); ctx.lineTo(hp.x - s / 2, hp.y - s / 2); ctx.lineTo(hp.x - s / 2, hp.y); ctx.closePath(); ctx.fill(); }
    // 펜스 거리
    ctx.font = '500 11px "Noto Sans KR",sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.textAlign = 'center';
    for (const [p, t] of [[[0, FIELD.center + 3], FIELD.center + 'm'], [[LP[0] + 5, LP[1] + 4], FIELD.pole + 'm'], [[RP[0] - 5, RP[1] + 4], FIELD.pole + 'm']]) {
      const q = view.P(p[0], p[1]); if (q && q.y > 4) ctx.fillText(t, q.x, q.y);
    }
  }

  // ---------- 칩(선수) ----------
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function drawChip(ctx, o) {
    // o: {x,y,r,role,label,lx,ly,alpha,pop,lean,me}
    const { x, y, r } = o;
    ctx.save(); ctx.globalAlpha = o.alpha;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + r * 1.02, r * 0.85, r * 0.24, 0, 0, 7); ctx.fill();
    let dx = o.lx - x, dy = o.ly - y; const dd = Math.hypot(dx, dy) || 1; dx /= dd; dy /= dd;
    ctx.translate(x + (o.lean ? dx * 3 : 0), y + (o.lean ? dy * 3 : 0));
    ctx.scale(o.pop, 2 - o.pop);
    if (o.me) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, 7); ctx.stroke(); }
    ctx.fillStyle = COL.body; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = o.role; ctx.lineWidth = Math.max(2.5, r * 0.2); ctx.stroke();
    // 모자 크라운 + 챙
    const ri = r * 0.92;
    ctx.fillStyle = COL.crown; ctx.beginPath(); ctx.moveTo(-ri, r * 0.04);
    ctx.arc(0, 0, ri, Math.PI, 0); ctx.bezierCurveTo(ri * 0.65, -r * 0.12, -ri * 0.65, -r * 0.12, -ri, r * 0.04); ctx.fill();
    const s = dx >= 0 ? 1 : -1;
    ctx.fillStyle = COL.brim; ctx.beginPath();
    ctx.moveTo(s * r * 0.3, -r * 0.05); ctx.bezierCurveTo(s * r * 0.8, -r * 0.18, s * r * 1.2, -r * 0.1, s * r * 1.32, r * 0.04);
    ctx.bezierCurveTo(s * r * 1.15, r * 0.25, s * r * 0.65, r * 0.25, s * r * 0.3, r * 0.15); ctx.closePath(); ctx.fill();
    // 눈
    for (const ex of [-0.3, 0.3]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex * r, r * 0.44, r * 0.21, r * 0.24, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#17221b'; ctx.beginPath(); ctx.arc(ex * r + dx * r * 0.08, r * 0.46 + dy * r * 0.07, r * 0.13, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex * r + dx * r * 0.08 + r * 0.05, r * 0.4 + dy * r * 0.07, r * 0.05, 0, 7); ctx.fill();
    }
    ctx.restore();
    // 이름표
    ctx.save(); ctx.globalAlpha = o.alpha;
    ctx.font = '700 11px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(o.label).width + 10;
    ctx.fillStyle = COL.tag; rr(ctx, x - tw / 2, y + r + 4, tw, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(o.label, x, y + r + 12.5);
    ctx.restore();
  }
  function drawRunner(ctx, x, y, label, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = '700 11px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 10, 10, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = COL.runner; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    rr(ctx, x - w / 2, y - 10, w, 20, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  }
  function drawBall(ctx, view, p, h) {
    const g = view.P(p[0], p[1], 0), b = view.P(p[0], p[1], h);
    if (!g || !b) return;
    const r = view.persp ? Math.max(3.5, Math.min(8, b.k * 0.12)) : 6;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(g.x, g.y, r, r * 0.45, 0, 0, 7); ctx.fill();
    if (Math.abs(g.y - b.y) > 4) { ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    const R = r + 1;
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(b.x, b.y, R - 0.5, 0, 7); ctx.clip();
    ctx.strokeStyle = '#d63b3b'; ctx.lineWidth = Math.max(1, R * 0.16); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(b.x - R * 1.45, b.y, R * 1.05, -0.62, 0.62); ctx.stroke();
    ctx.beginPath(); ctx.arc(b.x + R * 1.45, b.y, R * 1.05, Math.PI - 0.62, Math.PI + 0.62); ctx.stroke();
    ctx.restore();
  }
  function drawBubble(ctx, x, y, text, a) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = '700 13px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = '#ffffff'; rr(ctx, x - w / 2, y - 14, w, 28, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 5, y + 13); ctx.lineTo(x, y + 19); ctx.lineTo(x + 5, y + 13); ctx.fill();
    ctx.fillStyle = '#17221b'; ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  Object.assign(BTM, { COL, ROLE, makeView, polyPath, drawField, drawChip, drawRunner, drawBall, drawBubble, FENCE });
})();
