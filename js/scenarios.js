/* 야구 전술 교본 — 시나리오 15개 (설계서의 기초 규칙을 따름)
   좌표는 미터, 시간은 초(타격 순간 = 0). 이동은 목표 지점·속도·출발 시각으로 쓰고 엔진이 도착 시각을 계산합니다. */
(function () {
  const BTM = window.BTM;
  const { B, GL, DEF, DP, HOLD1B, LEAD, POS, POS_KO, D, along, beyond, unit, plan, posAt, pitch, ground, fly, held, throwTo } = BTM;

  function base(over = {}) { const a = {}; for (const k of POS) a[k] = plan((over[k] || DEF[k]).slice()); return a; }
  // 계획을 t 시각에서 끊고 그 자리에 멈춤
  function cutAt(p, t) {
    const pt = posAt(p.w, t);
    while (p.w.length > 1 && p.w[p.w.length - 1][0] > t) p.w.pop();
    if (p.w[p.w.length - 1][0] < t) p.w.push([t, pt]);
    return p;
  }
  // 외야수가 공을 잡는 장면(안타·장타): 포구 뒤 나머지 외야수는 송구 기준 백업으로 전환, 각 송구가 잡히는 순간 멈춤
  const OFS = ['LF', 'CF', 'RF'];
  function autoHit(sc) {
    const a = sc.actors, ball = sc.ball || [];
    const h0 = ball.find((x) => x.k === 'held' && x.t0 > 0.3 && a[x.who]);
    if (!h0 || !OFS.includes(h0.who)) return;
    const tF = h0.t0, fielder = h0.who;
    const baseOf = (p) => { for (const k of ['1B', '2B', '3B', 'H']) if (D(p, k === 'H' ? [0, 0] : B[k]) < 4.5) return k; return null; };
    const BP = (k) => (k === 'H' ? [0, 0] : B[k]);
    // 중계맨에게 던지는 송구는 그 선이 향하는 베이스로 본다
    const aim = (x) => {
      const k0 = baseOf(x.b); if (k0) return k0;
      const u = unit(x.a, x.b), L = D(x.a, x.b); let best = null, bd = 1e9;
      for (const k of ['1B', '2B', '3B', 'H']) { const p = BP(k), w = [p[0] - x.a[0], p[1] - x.a[1]], al = u[0] * w[0] + u[1] * w[1], pe = Math.abs(u[0] * w[1] - u[1] * w[0]); if (al > L - 1 && pe < 5 && al < bd) { bd = al; best = k; } }
      return best;
    };
    const ths = ball.filter((x) => x.k === 'throw' && x.t0 >= tF - 0.01 && aim(x));
    if (!ths.length) return;
    const others = OFS.filter((k) => k !== fielder);
    for (const k of others) cutAt(a[k], tF);
    const backs = [], orig = {};
    let t = tF;
    for (const th of ths) {
      const bk_ = aim(th), bp = BP(bk_);
      const lines = [];
      if (bk_ !== 'H') lines.push({ a: th.a, b: bp, to: beyond(th.a, bp, 14), lvl: 1 });
      if (bk_ === 'H') lines.push({ a: [0, 0], b: B['3B'], to: beyond([0, 0], B['3B'], 10), lvl: 2 });
      else if (bk_ !== '2B') lines.push({ a: bp, b: B['2B'], to: beyond(bp, B['2B'], 10), lvl: 2 });
      else lines.push({ a: B['2B'], b: B['3B'], to: beyond(B['2B'], B['3B'], 10), lvl: 2 });
      // 외야수 둘을 선 두 개에 가장 가깝게 짝지음
      const pos = others.map((k) => a[k].at());
      const cost = (i, j) => D(pos[i], lines[j]?.to || pos[i]) ;
      let pick = [0, 1];
      if (lines.length > 1 && cost(0, 1) + cost(1, 0) < cost(0, 0) + cost(1, 1)) pick = [1, 0];
      others.forEach((k, i) => {
        const L = lines[pick[i]]; if (!L) return;
        bkRun(a[k], L.to, 7, t, th.t1);
        backs.push({ who: k, a: L.a, b: L.b, to: L.to, t0: t, t1: th.t1, lvl: L.lvl });
        const ko = { '1B': '1루', '2B': '2루', '3B': '3루', H: '홈' }, from = baseOf(L.a), to_ = baseOf(L.b);
        const lab = L.lvl === 1 ? `포구 뒤 ${ko[to_]} 송구 연장선 백업` : `포구 뒤 ${ko[from]}→${ko[to_]} 연장선 백업`;
        if (sc.tasks && sc.tasks[k]) { orig[k] = orig[k] || sc.tasks[k].slice(); sc.tasks[k] = [orig[k].join(' · '), lab]; }
      });
      t = th.t1;
    }
    // 투수 백업(3루·홈 뒤)도 기록
    for (const th of ths) {
      const k = aim(th); if (k !== '3B' && k !== 'H') continue;
      const pe = a.P.end()[1], bp = BP(k), u = unit(th.a, bp), w = [pe[0] - bp[0], pe[1] - bp[1]];
      if (u[0] * w[0] + u[1] * w[1] > 2 && Math.abs(u[0] * w[1] - u[1] * w[0]) < 3) backs.push({ who: 'P', a: th.a, b: bp, to: pe, t0: tF, t1: th.t1, lvl: 1 });
    }
    sc.backs = backs;
  }
  // 내야 플레이(번트·전진 수비·견제·도루): 외야 기본 담당 = 우익수 1루, 중견수 2루, 좌익수 3루.
  // 송구마다: 그 베이스 담당 외야수는 송구 연장선(1차), 나머지는 '빠지면 다음 송구' 선(받는 베이스→자기 베이스, 2차). 잡히는 순간 멈춤
  function autoIn(sc) {
    const a = sc.actors, ball = sc.ball || [];
    const baseOf = (p) => { for (const k of ['1B', '2B', '3B', 'H']) if (D(p, k === 'H' ? [0, 0] : B[k]) < 4.5) return k; return null; };
    const BP = (k) => (k === 'H' ? [0, 0] : B[k]);
    const aim = (x) => {
      const k0 = baseOf(x.b); if (k0) return k0;
      const u = unit(x.a, x.b), L = D(x.a, x.b); let best = null, bd = 1e9;
      for (const k of ['1B', '2B', '3B', 'H']) { const p = BP(k), w = [p[0] - x.a[0], p[1] - x.a[1]], al = u[0] * w[0] + u[1] * w[1], pe = Math.abs(u[0] * w[1] - u[1] * w[0]); if (al > L - 1 && pe < 5 && al < bd) { bd = al; best = k; } }
      return best;
    };
    let ths = ball.filter((x) => x.k === 'throw' && x.apex > 0 && aim(x) && aim(x) !== 'H');
    const h0 = ball.find((x) => x.k === 'held' && x.t0 > 0.3 && a[x.who]);
    if (h0 && OFS.includes(h0.who)) return;
    const homeT = ball.find((x) => x.k === 'throw' && x.apex > 0 && aim(x) === 'H');
    let readyOnly = false;
    if (!ths.length) { if (!homeT) return; ths = [homeT]; readyOnly = true; }
    if (OFS.some((k) => ball.some((x) => x.k === 'held' && x.who === k))) return;
    const own = { RF: '1B', CF: '2B', LF: '3B' }, ko = { '1B': '1루', '2B': '2루', '3B': '3루' };
    const t0 = ths[0].t0;
    for (const k of OFS) cutAt(a[k], t0);
    const backs = [], last = {};
    let t = t0;
    for (const th of ths) {
      const rb = aim(th);
      for (const k of OFS) {
        const L = readyOnly ? { a: [0, 0], b: BP(own[k]), to: beyond([0, 0], BP(own[k]), 10), lvl: 2 } : own[k] === rb ? { a: th.a, b: BP(rb), to: beyond(th.a, BP(rb), 12), lvl: 1 } : { a: BP(rb), b: BP(own[k]), to: beyond(BP(rb), BP(own[k]), 10), lvl: 2 };
        bkRun(a[k], L.to, 7, t, th.t1);
        backs.push({ who: k, a: L.a, b: L.b, to: L.to, t0: t, t1: th.t1, lvl: L.lvl });
        last[k] = readyOnly ? `${ko[own[k]]} 뒤 대기 (홈 송구 뒤 다음 플레이 대비)` : L.lvl === 1 ? `${ko[rb]} 송구 연장선 백업` : `${ko[rb]}→${ko[own[k]]} 연장선 백업`;
      }
      t = th.t1;
    }
    for (const k of OFS) if (sc.tasks && sc.tasks[k]) sc.tasks[k] = [last[k]];
    sc.backs = backs;
  }
  function finish(sc) {
    sc.T0 = sc.T0 ?? -0.9;
    if (!sc.backs) autoHit(sc);
    if (!sc.backs) autoIn(sc);
    finishRunners(sc);
    for (const b of sc.beats) if (b.t < sc.T0) b.t = sc.T0;
    sc.events = BTM.events(sc);
    sc.lint = BTM.lint(sc);
    return sc;
  }
  // 백업 이동: 최종 위치(연장선 위)를 향해 달리다가, 그 송구를 받는 순간(tStop)에 그 자리에서 멈춤
  function bkRun(p, to, speed, t0, tStop) {
    const p0 = p.at(), go = Math.min(D(p0, to), speed * Math.max(0, tStop - t0));
    if (go > 0.05) p.run(along(p0, to, go), speed, t0);
    return p;
  }
  // 백업 묶음: [{ who, a, b, d(연장 거리) | to, s(출발), t1(멈춤), v(속도), lvl, kind }] → 이동 + backs 기록
  function bk(acts, list) {
    return list.map((x) => {
      const to = x.to || beyond(x.a, x.b, x.d ?? 10);
      bkRun(acts[x.who], to, x.v ?? 7, x.s ?? 0.3, x.t1);
      return { who: x.who, a: x.a, b: x.b, to, t0: x.t0 ?? x.s ?? 0.3, t1: x.t1, lvl: x.lvl ?? 1, kind: x.kind };
    });
  }
  const ofName = { LF: '좌익수', CF: '중견수', RF: '우익수' };
  const dirKo = { L: '좌전', C: '중전', R: '우전', LC: '좌중간', RC: '우중간', LL: '좌선상', RL: '우선상' };
  const nearKey = (start2B, startSS, pt) => (D(start2B, pt) < D(startSS, pt) ? '2B' : 'SS');
  const outsKo = (two) => (two ? '2사' : '무사·1사');
  const runKo = (rs) => (rs.length ? '주자 ' + rs.map((b) => b[0]).join('·') + '루' : '주자 없음');
  // 2사: 타격과 동시에 스타트, 리드도 조금 더 큼
  const leadOf = (k, two) => (two ? { R1: [16.4, 22.4], R2: [-3.4, 35.4], R3: [-16.8, 16.8] }[k] : LEAD[k]);
  const scoreR3 = (a, two) => { a.R3 = plan(leadOf('R3', two)).run([-0.9, -0.2], two ? 7.4 : 6.8, two ? 0 : 0.1); };
  function finishRunners(sc) {
    const rs = Object.keys(sc.runners).filter((k) => k !== 'BR');
    if (rs.length > 1) for (const k of rs) sc.runners[k] = k[1] + '루주자';
  }

  // ===== 1. 주자 없음 유격수 땅볼 =====
  function s1() {
    const a = base();
    const fp = [-9.5, 34.5], tF = 1.45, tR = tF + 0.45;
    a.SS.run(fp, 5.5, 0.2);
    a['1B'].run(GL['1B'], 6, 0.25);
    const th = throwTo(fp, GL['1B'], tR, 27, { apex: 1.0 });
    a.SS.to(along(fp, GL['1B'], 1.2), tR, tR + 0.35);
    a['2B'].run([1.8, 37.2], 6, 0.3);
    a['3B'].run([-16.5, 27], 5, 0.25).run([-18.8, 21.3], 5, 1.7);
    a.P.to([0, 16.9], -0.45, 0.15).to([1.2, 16.4], 0.5, 1.2);
    // 백업: 1루 송구 연장선(포수 가깝게, 우익수 깊게), 빠진 뒤 2루·3루 송구선(중견수·좌익수). 1루 포구 순간 그 자리에 멈춤
    const bC = beyond(fp, GL['1B'], 6), bRF = beyond(fp, GL['1B'], 13), bLF = beyond(GL['1B'], B['3B'], 10), bCF = beyond(GL['1B'], B['2B'], 9);
    bkRun(a.C, bC, 6.5, 0.4, th.t1);
    bkRun(a.RF, bRF, 8, 0.3, th.t1);
    bkRun(a.LF, bLF, 7, 0.3, th.t1);
    bkRun(a.CF, bCF, 7, 0.3, th.t1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
    return finish({
      actors: a, runners: { BR: '타자' }, T1: th.t1 + 1.8,
      backs: [{ who: 'C', a: fp, b: GL['1B'], to: bC, t0: tR, t1: th.t1, lvl: 1 }, { who: 'RF', a: fp, b: GL['1B'], to: bRF, t0: tR, t1: th.t1, lvl: 1 }, { who: 'CF', a: GL['1B'], b: B['2B'], to: bCF, t0: tR, t1: th.t1, lvl: 2 }, { who: 'LF', a: GL['1B'], b: B['3B'], to: bLF, t0: tR, t1: th.t1, lvl: 2 }],
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.2, n: 3.5 }), held('SS', tF, tR), th, held('1B', th.t1)],
      roles: { SS: 'field', '1B': 'cover', C: 'back', RF: 'back', '2B': 'cover', '3B': 'cover', LF: 'back', CF: 'back', P: 'hold' },
      say: [{ who: 'C', t0: 0.8, t1: 2.0, text: '백업 간다!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '주자 없음, 우타자. 당겨치기에 대비해 내야와 외야가 3루 쪽으로 조금 옮겨 서 있습니다.', lines: { SS: '정위치에서 타구 판단을 준비합니다.', '1B': '정위치에 섭니다. 타구가 3루 쪽이면 바로 1루로 갑니다.' } },
        { t: 0, name: '타격: 유격수 땅볼', focus: ['ball', 'SS', '1B', 'P'], body: '유격수 정면으로 땅볼이 갑니다.', lines: { SS: '타구 정면으로 짧게 전진하며 포구를 준비합니다.', '1B': '1루 베이스로 달려갑니다.' } },
        { t: 0.4, name: '첫 반응', focus: 'all', body: '공이 내야에 있어도 9명 모두 할 일이 있습니다.', lines: { '1B': '베이스 안쪽 모서리를 밟고 송구 받을 준비를 합니다.', C: '유격수→1루 송구의 연장선, 1루 뒤 가까운 쪽으로 갑니다.', RF: '같은 연장선의 더 깊은 쪽(파울 지역)으로 갑니다.', '2B': '2루 베이스를 커버합니다.', LF: '송구가 빠지면 3루 송구도 나옵니다. 1루→3루 연장선으로 갑니다.', CF: '송구가 빠지면 다음은 2루 송구입니다. 1루→2루 연장선으로 갑니다.', '3B': '타구 쪽으로 반응한 뒤 3루로 돌아갑니다.', P: '마운드에서 타구를 확인합니다.' } },
        { t: tF, name: '포구 → 1루 송구', focus: ['SS', '1B', 'ball', 'BR'], body: '포구 후 스텝을 밟고 1루수 가슴으로 던집니다.', lines: { SS: '포구 후 발을 맞춰 1루수 가슴 높이로 송구합니다.', '1B': '베이스를 밟고 송구 쪽으로 몸을 뻗어 받습니다.' } },
        { t: th.t1, name: '1루 승부', focus: ['1B', 'BR', 'C', 'RF', 'ball'], body: '송구와 타자주자가 1루에서 만납니다.', lines: { C: '송구가 빠지면 바로 잡아 추가 진루를 막습니다.', RF: '펜스까지 튄 공은 우익수가 처리합니다.' } },
        { t: th.t1 + 0.9, name: '정리', focus: 'all', body: '핵심: 백업은 던지는 사람→베이스 연장선 위. 왼쪽 내야 땅볼의 1루 송구는 포수(가깝게)와 우익수(깊게)가 같은 선을 받치고, 빠진 뒤의 2루·3루 송구선은 중견수·좌익수가 맡습니다.', lines: {} }
      ],
      tasks: { SS: ['포구', '1루 송구'], '1B': ['1루 베이스 커버', '포구'], C: ['1루 송구 연장선 백업 (가깝게)'], RF: ['1루 송구 연장선 백업 (깊게)'], '2B': ['2루 커버'], '3B': ['3루 커버'], LF: ['1루→3루 연장선 백업 (빠진 뒤 3루 송구 대비)'], CF: ['1루→2루 연장선 백업 (빠진 뒤 2루 송구 대비)'], P: ['타구 확인'] },
      checks: { ready: [{ who: '1B', pt: GL['1B'], t: th.t1, label: '1루 커버' }] }
    });
  }

  // ===== 2. 주자 없음 1루수 땅볼: 투수 1루 커버 =====
  function s2() {
    const a = base();
    const fp = [18.4, 29.6], tF = 1.25;
    a['1B'].run(fp, 5, 0.15);
    a.P.to([0, 16.9], -0.45, 0.15).curve([[6.5, 15.4], [12.4, 15.0], [15.9, 16.6], [19.0, 19.3]], 6.6, 0.3);
    const tc = 3.0, pc = posAt(a.P.w, tc);
    const t0 = tc - D(fp, pc) / 11;
    const toss = { k: 'throw', t0, t1: tc, a: fp, b: pc, h0: 1.0, h1: 1.3, apex: 0.6 };
    a['2B'].run([23.5, 21.5], 6.5, 0.25);
    a.SS.run([-0.8, 38.2], 6, 0.3);
    a['3B'].run([-18.8, 21.3], 4, 0.4);
    // 백업: 우익수 1루수 타구, 포수 토스 연장선(가깝게), 중견수는 타구 백업할 일이 없어 바로 1루→2루, 좌익수 1루→3루
    const backs = bk(a, [{ who: 'RF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' }, { who: 'C', a: fp, b: pc, d: 6, s: 0.4, v: 6.5, t0: t0, t1: tc },
      { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, t0: tF, t1: tc, lvl: 2 }, { who: 'LF', a: GL['1B'], b: B['3B'], t0: tF, t1: tc, lvl: 2 }]);
    a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
    const tTouch = a.P.end()[0];
    return finish({
      actors: a, runners: { BR: '타자' }, T1: tTouch + 2.0, backs,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 0.9, n: 3 }), held('1B', tF, t0), toss, held('P', tc)],
      roles: { '1B': 'field', P: 'cover', '2B': 'back', RF: 'back', C: 'back', SS: 'cover', '3B': 'hold', LF: 'hold', CF: 'back' },
      say: [{ who: 'P', t0: 0.6, t1: 1.6, text: '커버!' }, { who: '1B', t0: t0 - 0.6, t1: t0 + 0.3, text: '투수!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '주자 없음, 우타자. 모두 정위치입니다.', lines: { P: '투구 후 바로 수비 자세를 잡습니다.', '1B': '정위치에 섭니다.' } },
        { t: 0, name: '타격: 1·2루간 땅볼', focus: ['ball', '1B', 'P', '2B'], body: '1·2루간으로 땅볼이 갑니다. 1루수가 베이스에서 멀어집니다.', lines: { '1B': '타구 쪽으로 움직여 포구합니다.' } },
        { t: 0.3, name: '투수 출발', focus: ['P', '1B', '2B', 'ball'], body: '타구가 1루 쪽이면 투수는 무조건 1루로 달립니다. 거의 곧장 가되, 마지막 몇 걸음은 선과 나란히 들어가 주자와 부딪히지 않게 합니다.', lines: { P: '1루로 거의 곧장 달려갑니다.', '2B': '1루 쪽 토스가 빠질 때를 대비해 뒤로 갑니다.', C: '토스가 빠지는 쪽(1루 파울 지역)으로 갑니다.', RF: '1루수 뒤, 타구 길로 백업을 갑니다.', CF: '타구 백업할 일이 없으니 바로 1루→2루 연장선으로 갑니다.', SS: '2루 베이스를 커버합니다.' } },
        { t: tF, name: '1루수 포구', focus: ['1B', 'P', 'ball'], body: '1루수는 포구한 뒤 달려오는 투수를 봅니다.', lines: { '1B': '포구 후 투수 쪽으로 몸을 돌립니다.' } },
        { t: t0, name: '언더 토스', focus: ['1B', 'P', 'ball', 'BR'], body: '투수가 베이스 몇 걸음 앞에 왔을 때, 가슴 높이로 부드럽게 토스합니다.', lines: { '1B': '"투수!"라고 외치고 가슴 높이로 언더 토스합니다.', P: '선과 나란히 달리며 토스를 받습니다.' } },
        { t: tc + 0.2, name: '베이스 터치', focus: ['P', 'BR', '1B', 'ball'], body: '투수는 베이스 안쪽 모서리를 밟고 타자주자와 부딪히지 않게 안쪽으로 빠집니다.', lines: { P: '베이스 안쪽 모서리를 밟고 안쪽으로 빠집니다.' } },
        { t: tTouch + 1.0, name: '정리', focus: 'all', body: '핵심: 1루 쪽 땅볼이면 투수는 무조건 1루로 간다. 거의 곧장 가되 마지막은 선과 나란히.', lines: {} }
      ],
      tasks: { P: ['1루로 거의 곧장 달려가기', '마지막에 선과 나란히 들어가 토스 받고 베이스 밟기'], '1B': ['포구', '투수 가슴 높이로 언더 토스'], '2B': ['1루 쪽 토스 백업'], C: ['토스 연장선 백업 (가깝게)'], RF: ['1루수 타구 백업'], SS: ['2루 커버'], '3B': ['3루 지킴'], LF: ['1루→3루 연장선 백업'], CF: ['1루→2루 연장선 백업'] },
      checks: {}
    });
  }

  // ===== 3~5. 주자 1루 단타 → 3루 승부 =====
  function single1(dir, o = {}) {
    const two = !!o.two, r3 = !!o.r3;
    const cfg = {
      L: { fp: [-36, 50], of: 'LF', tF: 3.0, rel: 15 },
      C: { fp: [1, 64], of: 'CF', tF: 3.2, rel: 21 },
      R: { fp: [33, 57], of: 'RF', tF: 3.1, rel: 30 }
    }[dir];
    const start = two ? { '1B': HOLD1B } : { '1B': HOLD1B, '2B': DP['2B'], SS: DP.SS };
    const a = base(start);
    const { fp, of, tF } = cfg, tR = tF + 0.3, tgt = GL['3B'];
    const out = BTM.relayKeystone(fp, '3B', DP['2B'], DP.SS), other = out === '2B' ? 'SS' : '2B';
    const relayPt = along(fp, tgt, cfg.rel);
    const p3back = beyond(fp, tgt, 11);
    // 처리하는 외야수
    a[of].run(along(DEF[of], fp, Math.max(0, D(DEF[of], fp) - 1.2)), 6.5, 0.25).to(fp, tF - 0.4, tF).to(along(fp, tgt, 1.4), tR, tR + 0.5);
    // 키스톤: 공 쪽으로 출발해 일직선 중계 위치
    a[out].run(relayPt, 6.8, 0.25);
    a[other].run([other === 'SS' ? -0.8 : 0.9, 38.1], 6, 0.3);
    a['3B'].run(tgt, 6, 0.25);
    a.P.to([0, 16.9], -0.45, 0.15).run(p3back, 6.6, 0.45);
    a.C.to([0, -0.5], 0.1, 0.6).to([0, 0.4], 3.4, 4.2);
    if (dir === 'R') a['1B'].run([15.6, 24.0], 6, 0.2).run([18.3, 20.7], 5.5, 1.6).to([19.2, 19.7], 5.0, 5.6);
    else a['1B'].run([17.6, 21.6], 4.5, 0.3).to([19.2, 19.7], 5.0, 5.6);
    // 외야 백업 (설계서 8 표)
    const behind = (pt) => [pt[0] + unit([0, 0], pt)[0] * 10, pt[1] + unit([0, 0], pt)[1] * 10];
    let back, extra = {};
    if (dir === 'L') { back = 'CF'; a.CF.run(behind(fp), 7.4, 0.2); a.RF.run([18, 52], 6.5, 0.4); extra = { RF: ['2루 쪽 백업 준비'] }; }
    if (dir === 'C') { back = 'LF'; a.LF.run(behind(fp), 7.4, 0.2); a.RF.run([20, 68], 6, 0.4); extra = { RF: ['중견수 쪽으로 따라가기'] }; }
    if (dir === 'R') { back = 'CF'; a.CF.run(behind(fp), 7.4, 0.2); a.LF.run([-32, 34], 6.8, 0.35); extra = { LF: ['3루 쪽 2차 백업'] }; }
    const th = throwTo(fp, tgt, tR, 25, { apex: 1.2, h1: 1.0 });
    const tA = th.t1;
    a['3B'].to([-17.6, 20.1], tA, tA + 0.25);
    a.R1 = plan(leadOf('R1', two)).run(B['2B'], two ? 7.6 : 7.4, two ? 0 : 0.15).run([-19.6, 19.5], two ? 7.2 : 6.95, 0);
    if (r3) scoreR3(a, two);
    a.BR = plan(LEAD.BR).run(B['1B'], 6.3, 0.3).run([22.6, 24.2], 5, 4.6);
    const remaining = POS.filter((k) => ![of, out, other, '3B', 'P', 'C', '1B', back].includes(k));
    const tasks = {
      [of]: ['달려 나오며 포구', '중계맨 머리 높이로 3루에 낮게 송구'],
      [out]: [`${ofName[of]}–3루 일직선 중계 위치 + "여기!" 콜`, '3루수 콜에 따라 통과 또는 커트'],
      [other]: ['2루 베이스 커버'],
      '3B': ['3루 커버', '커트·통과 콜 후 태그'],
      '1B': [dir === 'R' ? '타구 추격, 빠지면 즉시 1루 복귀' : '타자주자 진로 비키고 1루 커버'],
      P: ['3루 뒤 송구 연장선 백업'],
      C: ['홈 지킴, 콜 참여'],
      [back]: [`${ofName[of]} 백업`, '송구 방향 콜 ("3루!")'],
      ...extra
    };
    for (const k of remaining) if (!tasks[k]) tasks[k] = ['정위치 유지'];
    const roles = { [of]: 'field', [out]: 'cut', [other]: 'cover', '3B': 'cover', '1B': 'cover', P: 'back', C: 'hold', [back]: 'back' };
    for (const k of POS) if (!roles[k]) roles[k] = 'back';
    const lines0 = two ? { '1B': '1루 베이스에 붙어 견제에 대비합니다.', '2B': '2사라 병살 위치 대신 정위치에 섭니다.', SS: '2사라 병살 위치 대신 정위치에 섭니다.' } : { '1B': '1루 베이스에 붙어 견제에 대비합니다.', '2B': '병살 위치: 평소보다 2루 쪽, 조금 앞에 섭니다.', SS: '병살 위치: 평소보다 2루 쪽, 조금 앞에 섭니다.' };
    const sit1 = `${outsKo(two)} ${r3 ? '1·3루' : '1루'}, 우타자. ${two ? '2사라 주자가 타격과 동시에 뜁니다.' : '병살을 노리는 내야 배치입니다.'}${r3 ? ' 3루 주자의 득점은 막기 어려우니, 1루 주자의 3루 진루를 막는 것이 목표입니다.' : ''}`;
    const note1 = two ? ' 2사에는 주자 스타트가 빨라 3루 승부가 더 빠듯합니다. 늦으면 무리하지 말고 잘라서 타자주자를 1루에 묶습니다.' : '';
    return finish({
      actors: a, runners: r3 ? { R1: '주자', R3: '주자', BR: '타자' } : { R1: '주자', BR: '타자' }, T1: tA + 2.6,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF), held(of, tF, tR), th, held('3B', tA)],
      roles,
      say: [
        { who: 'P', t0: 0.7, t1: 1.9, text: '3루 백업!' },
        { who: other, t0: 1.0, t1: 2.0, text: '2루 커버' },
        { who: out, t0: tF - 1.0, t1: tR, text: '여기! 여기!' },
        { who: back, t0: tF - 0.5, t1: tR, text: '3루! 3루!' },
        { who: '3B', t0: tR + 0.3, t1: tR + 1.4, text: '노 컷!' },
        { who: '3B', t0: tA + 0.1, t1: tA + 1.2, text: '태그!' }
      ],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: sit1, lines: lines0 },
        { t: 0, name: `타격: ${dirKo[dir]} 안타`, focus: ['ball', out, '1B', of], body: `땅볼이 내야를 빠져 ${ofName[of]} 앞으로 갑니다.`, lines: { [out]: '3루 송구의 중계맨이므로 공을 따라 외야 쪽으로 나갑니다.', [of]: '짧게 전진하며 포구 자세를 잡습니다.' } },
        { t: 0.4, name: '첫 반응', focus: 'all', body: '공이 외야로 빠지는 순간 9명 모두에게 할 일이 생깁니다.', lines: { [out]: `${ofName[of]} 쪽으로 이동합니다.`, [other]: '2루 베이스를 커버합니다.', '3B': '3루 베이스로 갑니다.', P: '3루 뒤 파울 지역, 송구 연장선으로 갑니다.', [back]: `${ofName[of]} 뒤쪽으로 전력으로 달립니다.`, '1B': dir === 'R' ? '타구를 쫓다가 빠지면 바로 1루로 돌아갑니다.' : '타자주자 진로를 비키고 1루 쪽에 남습니다.', C: '홈을 지킵니다.' } },
        { t: tF - 1.0, name: '중계 라인 만들기', focus: [out, '3B', of, back, 'ball'], body: `중계맨은 ${ofName[of]}와 3루를 잇는 일직선 위에 섭니다.`, lines: { [out]: `${ofName[of]}–3루 일직선에 서서 두 팔을 들고 "여기!"를 외칩니다.`, [back]: `내야 흐름을 보고 ${ofName[of]}에게 "3루!"를 외칩니다.`, '3B': '베이스 앞 내야 쪽에서 송구 받을 준비를 합니다.' } },
        { t: tF, name: '포구 → 3루 송구', focus: [of, out, '3B', 'ball', 'R1'], body: '3루로 던지되 중계맨 머리 높이로 낮게 던져, 중간에 자를 수 있게 합니다.', lines: { [of]: '중계맨 머리 높이를 지나 3루에 닿도록 낮게 송구합니다.', P: '3루 뒤 송구 연장선에 도착해 있습니다.' } },
        { t: tR + 0.3, name: '커트 판단 콜', focus: ['3B', out, 'R1', 'BR', 'ball'], body: '승부가 되면 통과, 늦으면 중계맨이 잘라 타자주자를 막습니다.', lines: { '3B': '승부가 되면 "노 컷!", 늦으면 "커트! 2루!"를 외칩니다.', [out]: '3루수 콜에 따라 통과시키거나 잘라서 2루로 던집니다.', C: '그라운드 전체를 보며 콜에 함께합니다.' } },
        { t: tA, name: '3루 태그 승부', focus: ['3B', 'R1', 'P', 'ball'], body: '송구와 주자가 3루에서 만납니다.', lines: { '3B': '슬라이딩 쪽 베이스 앞에 글러브를 내려 태그합니다.', P: '송구가 빠지면 바로 잡아 추가 진루를 막습니다.', '1B': '타자주자 귀루에 대비해 1루에 붙습니다.' } },
        { t: tA + 0.9, name: '정리', focus: 'all', body: `핵심: ① 3루 송구 중계는 유격수가 기본, 우중간부터 2루수 ② 중계맨은 외야수–3루 일직선 ③ ${POS_KO[other]}는 2루, 투수는 3루 뒤.${note1}`, lines: {} }
      ],
      tasks,
      checks: {
        relays: [{ who: out, a: fp, b: tgt, t: tR, label: `${ofName[of]}–3루` }],
        ready: [{ who: out, pt: relayPt, t: tR, label: '중계 위치' }, { who: 'P', pt: p3back, t: tA, label: '3루 뒤 백업' }],
        keystone: { fieldPt: fp, out, t: tF, target: '3B' }
      }
    });
  }

  // ===== 6~8. 주자 2루 단타 → 홈 승부 =====
  function single2(dir, o = {}) {
    const two = !!o.two, r1 = !!o.r1, r3 = !!o.r3;
    const cfg = {
      L: { fp: [-36, 52], of: 'LF', tF: 3.0, cut: '3B' },
      C: { fp: [1.5, 64], of: 'CF', tF: 3.15, cut: '1B' },
      R: { fp: [32, 56], of: 'RF', tF: 3.1, cut: '1B' }
    }[dir];
    const a = base(r1 ? (two ? { '1B': [20.6, 23.2] } : { '1B': [20.6, 23.2], '2B': DP['2B'], SS: DP.SS }) : {});
    const { fp, of, tF, cut } = cfg, tR = tF + 0.3, tgt = GL.H;
    const out = nearKey(DEF['2B'], DEF.SS, fp), other = out === '2B' ? 'SS' : '2B';
    const cutPt = along(tgt, fp, 13);
    const aim = tgt;
    const relay2 = along(fp, aim, Math.min(20, D(fp, aim) * 0.33));
    const pBack = beyond(fp, tgt, 10);
    a[of].run(along(DEF[of], fp, Math.max(0, D(DEF[of], fp) - 1.2)), 6.5, 0.25).to(fp, tF - 0.4, tF).to(along(fp, tgt, 1.4), tR, tR + 0.5);
    const th = throwTo(fp, tgt, tR, 25, { apex: 1.0, h1: 0.9 });
    const tA = th.t1;
    a[cut].run(cutPt, 7.0, 0.15);
    a[out].run(relay2, 6.8, 0.25);
    const after = dir === 'L' ? GL['3B'] : [18.8, 20.6];
    a[out].run(after, 6.8, tA - 0.3);
    a[other].run([other === 'SS' ? -0.8 : 0.9, 38.1], 6, 0.3);
    if (cut === '1B') a['3B'].run(GL['3B'], 6, 0.3);
    else a['1B'].run([17.8, 21.8], 4.5, 0.3).to([19.2, 19.7], 5.0, 5.6);
    const sideP = pBack[0] >= 0.5 ? 1 : -1;
    a.P.to([0, 16.9], -0.45, 0.15).run([sideP * 4.5, 3], 6.6, 0.45).run(pBack, 6.6, 0);
    a.C.to([0, -0.5], 0.1, 0.6).to(tgt, 3.4, 4.0).to([-0.5, 0.9], tA, tA + 0.25).to([0.1, 1.5], tA + 0.3, tA + 0.6);
    const th2B = throwTo([0.1, 1.5], [0.3, 38.3], tA + 0.65, 30, { apex: 1.6, h0: 1.8, h1: 0.6 });
    a[cut].run(cut === '1B' ? [7.5, 14.5] : [-7.5, 14.5], 5, tA - 0.1);
    const behind = (pt) => [pt[0] + unit([0, 0], pt)[0] * 10, pt[1] + unit([0, 0], pt)[1] * 10];
    let back, extra = {};
    if (dir === 'L') { back = 'CF'; a.CF.run(behind(fp), 7.4, 0.2); a.RF.run([18, 52], 6.5, 0.4); extra = { RF: ['2루 쪽 백업 준비'] }; }
    if (dir === 'C') { back = 'LF'; a.LF.run(behind(fp), 7.4, 0.2); a.RF.run([20, 68], 6, 0.4); extra = { RF: ['중견수 쪽으로 따라가기'] }; }
    if (dir === 'R') { back = 'CF'; a.CF.run(behind(fp), 7.4, 0.2); a.LF.run([-32, 34], 6.8, 0.35); extra = { LF: ['3루 쪽 2차 백업'] }; }
    a.R2 = plan(leadOf('R2', two)).run(B['3B'], two ? 7.5 : 7.2, two ? 0 : 0.2).run([-0.9, -0.2], two ? 7.5 : 7.2, 0);
    if (r1) a.R1 = plan(leadOf('R1', two)).run([0.6, 38.6], two ? 7.5 : 7.2, two ? 0 : 0.15).run([-19.9, 20.2], 7.0, 0);
    if (r3) scoreR3(a, two);
    a.BR = plan(LEAD.BR).run(B['1B'], 6.3, 0.3).run([21.6, 23.6], 6.3, 0, true).run([1.0, 39.0], 6.8, 0, true);
    const rset = ['1B', '2B', '3B'].filter((b) => (b === '1B' && r1) || b === '2B' || (b === '3B' && r3));
    const sitRk = rset.length === 3 ? '만루' : rset.map((b) => b[0]).join('·') + '루';
    const afterName = dir === 'L' ? '3루 커버' : '1루 커버';
    const tasks = {
      [of]: ['달려 나오며 포구', '커트맨 머리 높이로 홈에 낮게 송구'],
      [cut]: ['외야수–홈 일직선 커트 위치 (홈에서 약 13m)', '포수 콜에 따라 통과 또는 커트'],
      C: ['커트·통과 콜 후 홈 태그', '태그 후 바로 타자주자 확인, 2루 송구'],
      P: ['홈 뒤 송구 연장선 백업'],
      [out]: [`${ofName[of]}–홈 일직선 1차 중계 (타자주자 2루 진루 대비)`, `송구 뒤 ${afterName}`],
      [other]: ['2루 커버', '포수 송구 받아 타자주자 태그'],
      [back]: [`${ofName[of]} 백업`, '송구 방향 콜 ("홈!")'],
      ...extra
    };
    if (cut === '1B') tasks['3B'] = ['3루 커버']; else tasks['1B'] = ['타자주자 진로 비키고 1루 커버'];
    for (const k of POS) if (!tasks[k]) tasks[k] = ['정위치 유지'];
    const roles = { [of]: 'field', [cut]: 'cut', C: 'cover', P: 'back', [out]: 'cut', [other]: 'cover', [back]: 'back' };
    roles[cut === '1B' ? '3B' : '1B'] = 'cover';
    for (const k of POS) if (!roles[k]) roles[k] = 'back';
    return finish({
      actors: a, runners: Object.assign({}, r1 && { R1: '주자' }, { R2: '주자' }, r3 && { R3: '주자' }, { BR: '타자' }), T1: th2B.t1 + 2.0,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF), held(of, tF, tR), th, held('C', tA, th2B.t0), th2B, held(other, th2B.t1)],
      roles,
      say: [
        { who: 'P', t0: 0.7, t1: 1.9, text: '홈 백업!' },
        { who: out, t0: tF - 1.3, t1: tF - 0.1, text: '여기! 여기!' },
        { who: back, t0: tF - 0.5, t1: tR, text: '홈! 홈!' },
        { who: 'C', t0: tR + 0.3, t1: tR + 1.4, text: '노 컷!' },
        { who: 'C', t0: tA + 0.1, t1: tA + 0.6, text: '태그!' },
        { who: other, t0: tA + 0.4, t1: th2B.t1, text: '2루! 2루!' }
      ],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: `${outsKo(two)} ${sitRk}, 우타자. ${two ? '2사라 주자들이 타격과 동시에 뜁니다.' : r1 ? '병살 위치입니다.' : '내야는 정위치입니다.'}${r3 ? ' 3루 주자의 득점은 막기 어렵습니다. 2루 주자의 득점을 막는 홈 승부가 핵심입니다.' : ''}`, lines: r1 && !two ? { '1B': '1루 주자 뒤쪽에 섭니다.', '2B': '병살 위치에 섭니다.', SS: '병살 위치에 섭니다.' } : { '2B': '2루 주자를 견제합니다.', SS: '2루 주자를 견제합니다.' } },
        { t: 0, name: `타격: ${dirKo[dir]} 안타`, focus: ['ball', out, of, 'R2'], body: `땅볼이 내야를 빠져 ${ofName[of]} 앞으로 갑니다. 2루 주자는 홈을 노립니다.`, lines: { [of]: '짧게 전진하며 포구 자세를 잡습니다.', [out]: '타구와 가까운 키스톤이므로 공을 따라 외야 쪽으로 나갑니다.' } },
        { t: 0.4, name: '첫 반응', focus: 'all', body: '홈 송구에는 커트맨이, 타자주자에는 1차 중계맨이 대비합니다.', lines: { [cut]: `${ofName[of]}와 홈을 잇는 일직선, 홈에서 약 13m 지점으로 갑니다.`, [out]: `${ofName[of]}와 홈을 잇는 일직선으로 나갑니다.`, [other]: '2루 베이스를 커버합니다.', P: '홈 뒤 송구 연장선으로 갑니다.', [back]: `${ofName[of]} 뒤쪽으로 전력으로 달립니다.`, C: '홈플레이트 앞에서 송구 방향을 봅니다.' } },
        { t: tF - 1.3, name: '커트·중계 라인', focus: [cut, out, of, 'C', 'ball'], body: '외야수 어깨가 약할 수 있으니 1차 중계맨이 나가 타자주자의 2루 진루를 막습니다.', lines: { [cut]: '두 팔을 들고 외야수–홈 일직선에 섭니다.', [out]: '외야수–홈 일직선에서 "여기!"를 외칩니다.', [back]: `내야 흐름을 보고 ${ofName[of]}에게 "홈!"을 외칩니다.` } },
        { t: tF, name: '포구 → 홈 송구', focus: [of, cut, 'C', 'ball', 'R2'], body: '커트맨 머리 높이를 지나 홈에 닿도록 낮게 던집니다.', lines: { [of]: '커트맨 머리 높이로 홈에 낮게 송구합니다.', P: '홈 뒤 송구 연장선에 도착해 있습니다.' } },
        { t: tR + 0.3, name: '커트 판단 콜', focus: r1 ? ['C', cut, 'R2', 'R1', 'ball'] : ['C', cut, 'R2', 'BR', 'ball'], body: r1 ? '포수가 승부를 판단합니다. 홈이 늦으면 "커트! 3루!"로 1루 주자의 3루 진루를 막습니다.' : '포수가 승부를 판단해 통과 또는 커트를 외칩니다.', lines: { C: r1 ? '승부가 되면 "노 컷!", 늦으면 "커트! 3루!" 또는 "커트! 2루!"를 외칩니다.' : '승부가 되면 "노 컷!", 늦으면 "커트!"와 송구 베이스를 외칩니다.', [cut]: '포수 콜에 따라 통과시키거나 잘라서 던집니다.' } },
        { t: tA - 0.2, name: '홈 승부와 베이스 커버', focus: ['C', 'R2', out, 'BR', 'ball'], body: '송구가 홈으로 가면, 1차 중계를 마친 키스톤은 비어 있는 베이스로 커버를 갑니다.', lines: { C: '홈 앞에서 받아 슬라이딩 쪽으로 태그합니다.', [out]: `중계 역할이 끝났으니 ${afterName}를 갑니다.`, P: '송구가 빠지면 바로 잡습니다.' } },
        { t: tA + 0.35, name: '태그 후 후속 주자 억제', focus: ['C', 'BR', other, 'ball'], body: '홈 송구를 보고 타자주자가 2루를 노립니다. 포수는 태그 뒤 바로 일어나 타자주자를 보고, 2루로 뛰면 곧바로 2루에 던집니다.', lines: { C: '태그 후 일어나 타자주자를 보고 2루로 송구합니다.', [other]: '2루 베이스에서 포수 송구를 받아 태그합니다.', [cut]: '포수 송구 길을 비켜 줍니다.' } },
        { t: th2B.t1, name: '2루 태그', focus: [other, 'BR', 'CF', 'ball'], body: '홈과 2루, 두 번의 승부로 추가 진루까지 막습니다.', lines: { [other]: '받아서 슬라이딩 쪽으로 태그합니다.' } },
        { t: th2B.t1 + 1.0, name: '정리', focus: 'all', body: `핵심: ① 홈 송구 커트맨은 ${POS_KO[cut]} ② 가까운 키스톤은 외야수–홈 일직선 1차 중계 후 ${afterName} ③ 투수는 홈 뒤 ④ 포수는 태그 후 반드시 후속 주자의 진루를 억제.${r1 ? ' 홈이 늦으면 잘라서 앞 주자(3루로 가는 주자)를 잡습니다.' : ''}${two ? ' 2사에는 주자 스타트가 빨라 홈이 늦기 쉽습니다. 무리한 홈 송구로 뒤 주자를 더 보내지 않습니다.' : ''}`, lines: {} }
      ],
      tasks,
      checks: {
        relays: [{ who: cut, a: fp, b: tgt, t: tR, label: `${ofName[of]}–홈` }, { who: out, a: fp, b: aim, t: tR, label: `${ofName[of]}–홈` }],
        ready: [{ who: cut, pt: cutPt, t: tR, label: '커트 위치' }, { who: 'P', pt: pBack, t: tA, label: '홈 뒤 백업' }],
        keystone: { fieldPt: fp, out, t: tF, target: 'H' }
      }
    });
  }

  // ===== 9~10. 좌중간·우중간 장타 (주자 1루 / 주자 없음: 완전히 빠짐 / 주자 없음: 외야수가 끊음) =====
  function gap1(dir, variant = 'main', o = {}) {
    const s = dir === 'LC' || dir === 'LL' ? -1 : 1;
    const isLine = dir === 'LL' || dir === 'RL';
    const FO = isLine ? (s < 0 ? 'LF' : 'RF') : 'CF', FOK = ofName[FO];
    const OVL = isLine ? `${FOK}가 처리하고 중견수가 뒤를 받칩니다` : '겹치면 중견수 우선입니다';
    const OVL2 = isLine ? '중견수는 코너 외야수를 따라가 콜' : '겹치면 중견수 우선';
    const withR1 = variant === 'main', cutoff = variant === 'cut';
    const two = !!o.two, r2 = !!o.r2, r3 = !!o.r3;
    const start = withR1 ? (two || r2 ? { '1B': r2 ? [20.6, 23.2] : HOLD1B } : { '1B': HOLD1B, '2B': DP['2B'], SS: DP.SS }) : {};
    const rs = [withR1 && '1B', r2 && '2B', r3 && '3B'].filter(Boolean);
    const sitG = `${outsKo(two)} ${rs.length === 3 ? '만루' : rs.length ? rs.map((b) => b[0]).join('·') + '루' : '주자 없음'}, 우타자.`;
    const extraRun = (r2 ? ' 2루 주자' : '') + (r3 ? (r2 ? '와 3루 주자' : ' 3루 주자') : '');
    const a = base(start);
    const lead = s < 0 ? 'SS' : '2B', trail = lead === 'SS' ? '2B' : 'SS';
    const backOF = isLine ? 'CF' : s < 0 ? 'LF' : 'RF', farOF = s < 0 ? 'RF' : 'LF';
    const ofKo = '중견수';
    const behind = (pt) => [pt[0] + unit([0, 0], pt)[0] * 9, pt[1] + unit([0, 0], pt)[1] * 9];
    a.C.to([0, -0.5], 0.1, 0.6).to(GL.H, 3.4, 4.2);
    a['3B'].run(GL['3B'], 6, 0.3);
    if (s < 0) a[farOF].run([14, 50], 6.8, 0.3); else a[farOF].run([-22, 40], 6.8, 0.3);
    let ball, tasks, roles, says, beats, T1, checks;

    if (cutoff) {
      // 외야수가 갭에서 끊음 → 2루 태그 승부
      const land = [20 * s, 72], fp = [24 * s, 84], tF = 4.4, tR = tF + 0.3;
      const cover = trail, relayPt = along(fp, B['2B'], 20);
      a.CF.run(fp, 7.6, 0.2).to(along(fp, B['2B'], 1.4), tR, tR + 0.5);
      a[backOF].run(behind(fp), 7.5, 0.25);
      a[lead].run(relayPt, 7.2, 0.2);
      a[cover].run([s * -0.4, 39.3], 6.5, 0.4);
      const th = throwTo(fp, GL['2B'], tR, 24.5, { apex: 1.6, h1: 0.8 });
      a[cover].to([0.3, 38.4], th.t1 - 0.2, th.t1 + 0.1);
      a['1B'].run([17.4, 21.2], 4.5, 0.3).to([19.2, 19.7], 5.0, 5.8);
      const pBack = beyond(fp, B['2B'], 9);
      a.P.to([0, 16.9], -0.45, 0.15).run(pBack, 6.3, 0.6);
      a.BR = plan(LEAD.BR).run(B['1B'], 6.9, 0.3).run([0.9, 38.2], 6.9, 0);
      ball = [pitch(), fly([0, 0.8], land, 0.02, 2.1, 6), ground(land, fp, 2.1, tF, { hop: 0.8, n: 2, ex: 1.6 }), held('CF', tF, tR), th, held(cover, th.t1)];
      T1 = th.t1 + 2.6;
      tasks = {
        CF: ['갭에서 끊어 처리', '2루로 낮게 송구'],
        [lead]: ['중견수–2루 일직선 중계 위치', '콜에 따라 통과 또는 커트'],
        [cover]: ['2루 커버', '태그'],
        '1B': ['타자주자의 1루 터치 확인', '1루 커버'],
        P: ['2루 송구 연장선 백업'], C: ['홈 지킴'], '3B': ['3루 커버'],
        [backOF]: ['중견수 백업'], [farOF]: [s < 0 ? '2루 쪽 백업' : '2루·3루 쪽 백업']
      };
      roles = { CF: 'field', [lead]: 'cut', [cover]: 'cover', '1B': 'cover', P: 'back', C: 'hold', '3B': 'cover', [backOF]: 'back', [farOF]: 'back' };
      says = [{ who: lead, t0: tF - 1.2, t1: tR, text: '여기! 여기!' }, { who: cover, t0: tR + 0.2, t1: th.t1 - 0.3, text: '2루! 2루!' }, { who: cover, t0: th.t1 + 0.1, t1: th.t1 + 1.2, text: '태그!' }];
      beats = [
        { t: -0.9, name: '상황 확인', focus: 'infield', body: '주자 없음, 우타자. 모두 정위치입니다.', lines: {} },
        { t: 0, name: `타격: ${dirKo[dir]} 타구`, focus: ['ball', 'CF', backOF, lead], body: `${dirKo[dir]}으로 타구가 갑니다. 겹치면 중견수 우선입니다.`, lines: { CF: '갭으로 달려가 끊습니다.', [backOF]: '중견수 뒤로 백업을 갑니다.' } },
        { t: 0.5, name: '2루 승부 준비', focus: ['CF', lead, cover, 'BR', 'ball'], body: '외야수가 끊을 수 있으면 타자주자와 2루에서 승부가 됩니다.', lines: { [lead]: '중견수–2루 일직선으로 나갑니다.', [cover]: '2루 베이스로 들어갑니다.', '1B': '타자주자가 1루를 밟는지 확인합니다.', P: '2루 송구 연장선으로 갑니다.' } },
        { t: tF, name: '끊고 → 2루 송구', focus: ['CF', lead, cover, 'BR', 'ball'], body: '중견수는 중계맨 머리 높이로 2루에 낮게 던집니다.', lines: { CF: '2루로 낮게 송구합니다.', [cover]: '"2루!"를 외치며 받을 준비를 합니다.' } },
        { t: th.t1, name: '2루 태그', focus: [cover, 'BR', lead, 'ball'], body: '키스톤 콤비가 2루에서 태그 플레이를 합니다.', lines: { [cover]: '베이스 앞에서 받아 슬라이딩 쪽으로 태그합니다.', [lead]: '빠지는 공에 대비합니다.' } },
        { t: th.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 외야수가 끊으면 2루 승부. 한 명은 중계, 한 명은 2루 태그.', lines: {} }
      ];
      checks = { relays: [{ who: lead, a: fp, b: GL['2B'], t: tR, label: '중견수–2루' }], ready: [{ who: cover, pt: [s * -0.4, 39.3], t: th.t1, label: '2루 커버' }] };
    } else {
      const land = isLine ? [52 * s, 57] : [26 * s, 80], fp = isLine ? [63 * s, 69] : [30 * s, 94];
      const tL = 2.0, tF = isLine ? 5.6 : 5.2, tR = tF + 0.3;
      const tgt = withR1 ? GL.H : GL['3B'];
      const leadPt = along(fp, tgt, isLine ? 26 : 24), trailPt = along(fp, tgt, isLine ? 40 : 36);
      const th1 = throwTo(fp, leadPt, tR, 25, { apex: 1.4, h1: 1.8 });
      const tR2 = th1.t1 + 0.5;
      a[FO].run(fp, 7.6, 0.2).to(along(fp, tgt, 1.4), tR, tR + 0.5);
      a[backOF].run(isLine ? [fp[0] - 9 * s, fp[1] + 3] : [fp[0] + 8 * s, fp[1] - 2], 7.5, 0.25);
      a[lead].run(leadPt, 7.4, 0.15);
      a[trail].run(trailPt, isLine ? 8.2 : 7, 0.1);
      if (withR1) {
        const cutPt = along(GL.H, leadPt, 13);
        a[lead].to(along(leadPt, GL.H, 1.2), tR2, tR2 + 0.4);
        a['1B'].run(cutPt, 6, 0.4);
        const pBack = beyond(leadPt, GL.H, 10);
        a.P.to([0, 16.9], -0.45, 0.15).run([-15.5, 4.5], 6, 0.4).run(pBack, 6.5, tR);
        const th2 = throwTo(leadPt, cutPt, tR2, 29, { apex: 2.0, h1: 1.6 });
        a.R1 = plan(leadOf('R1', two)).run(B['2B'], two ? 7.5 : 7.2, two ? 0 : 0.15).run(B['3B'], 7.2, 0).run([-15.6, 15.6], 6, 0);
        if (r2) a.R2 = plan(leadOf('R2', two)).run(B['3B'], 7.2, two ? 0 : 0.2).run([-0.9, -0.2], 7, 0);
        if (r3) scoreR3(a, two);
        a.BR = plan(LEAD.BR).run(B['1B'], 6.6, 0.3).run([0.8, 38.6], 6.6, 0);
        ball = [pitch(), fly([0, 0.8], land, 0.02, tL, 7), ground(land, fp, tL, tF, { hop: 1.0, n: 2.5, ex: 1.5 }), held(FO, tF, tR), th1, held(lead, th1.t1, tR2), th2, held('1B', th2.t1)];
        T1 = th2.t1 + 2.4;
        tasks = {
          [FO]: ['펜스 쪽 타구 처리', '첫 중계맨에게 송구'],
          [lead]: ['외야 쪽 첫 중계 위치 + "여기!" 콜', '받아서 홈 쪽으로 송구'],
          [trail]: ['첫 중계맨 뒤 약 12m에서 받치기', '송구 방향 콜 ("홈!")'],
          '1B': ['홈 앞 커트 위치', '포수 콜에 따라 커트'],
          C: ['홈 지킴', '커트·통과 콜'],
          P: ['3루–홈 사이 파울 지역에서 기다리기', '홈 뒤 백업'],
          '3B': ['3루 커버'], [backOF]: [`${FOK} 백업`], [farOF]: [s < 0 ? '2루 쪽 백업' : '2루·3루 쪽 백업']
        };
        roles = { [FO]: 'field', [lead]: 'cut', [trail]: 'cut', '1B': 'cut', C: 'cover', P: 'back', '3B': 'cover', [backOF]: 'back', [farOF]: 'back' };
        says = [{ who: lead, t0: tF - 1.4, t1: tR, text: '여기! 여기!' }, { who: trail, t0: tR, t1: th1.t1 + 0.3, text: '홈! 홈!' }, { who: 'C', t0: th2.t0 + 0.2, t1: th2.t1 + 0.6, text: '커트!' }];
        beats = [
          { t: -0.9, name: '상황 확인', focus: 'infield', body: `${sitG} ${two ? '2사라 주자들이 타격과 동시에 뜁니다.' : r2 ? '' : '병살 위치입니다.'}${extraRun ? `${extraRun}의 득점은 막기 어렵습니다. 1루 주자의 득점을 막는 것이 목표입니다.` : ''}`, lines: r2 ? { '1B': '1루 주자 뒤쪽에 섭니다.' } : { '1B': '1루 베이스에 붙어 견제에 대비합니다.' } },
          { t: 0, name: `타격: ${dirKo[dir]} 장타`, focus: ['ball', FO, backOF, lead], body: `${isLine ? dirKo[dir] + ' 타구가 코너로 굴러갑니다' : dirKo[dir] + '을 가르는 타구가 펜스로 굴러갑니다'}. ${OVL}.`, lines: { [FO]: '끝까지 쫓아 처리합니다.', [backOF]: `${FOK} 뒤로 백업을 갑니다.` } },
          { t: 0.5, name: '이중 중계 출발', focus: [FO, lead, trail, '1B', 'ball'], body: '송구 거리가 길어 키스톤 두 명이 함께 나갑니다.', lines: { [lead]: '외야 쪽으로 깊게 나가 첫 중계맨이 됩니다.', [trail]: '첫 중계맨 뒤 약 12m에서 받칩니다.', '1B': '홈 앞 커트 위치로 갑니다.', P: '주로를 막지 않게 3루와 홈 사이 파울 지역에서 기다립니다.', '3B': '3루를 커버합니다.' } },
          { t: tF - 1.4, name: '중계 라인', focus: [lead, trail, FO, 'ball'], body: `두 중계맨과 ${FOK}, 홈이 한 줄로 섭니다.`, lines: { [lead]: '두 팔을 들고 "여기!"를 외칩니다.', [trail]: '"홈!"을 외쳐 송구 방향을 알려 줍니다.' } },
          { t: tF, name: `${FOK} → 첫 중계`, focus: [FO, lead, 'ball'], body: `${FOK}는 첫 중계맨의 글러브 쪽 가슴으로 던집니다.`, lines: { [FO]: '강하고 정확하게 송구합니다.', [lead]: '글러브 쪽으로 몸을 열어 받습니다.' } },
          { t: tR2, name: '첫 중계 → 홈 쪽', focus: [lead, '1B', 'C', 'ball', 'R1'], body: '커트맨 머리 높이로 홈 쪽에 던집니다.', lines: { [lead]: '받자마자 스텝 하나로 송구합니다.', P: '홈 뒤로 백업을 갑니다.' } },
          { t: th2.t1, name: '커트', focus: ['1B', 'C', 'R1', 'BR', 'ball'], body: '홈 송구가 빨라 주자가 3루에서 멈추면, 포수가 "커트!"를 외치고 1루수가 끊습니다.', lines: { C: '"커트!"를 외칩니다.', '1B': '공을 끊고 다음 플레이에 대비합니다.' } },
          { t: th2.t1 + 1.0, name: '정리', focus: 'all', body: `핵심: ① ${OVL2} ② 키스톤 두 명이 이중 중계, 뒤 사람이 콜 ③ 1루수는 홈 앞 커트맨.${rs.length > 1 ? ' 주자가 많을수록 반드시 중계맨을 거쳐, 실점을 막고 그다음 추가 진루를 막습니다.' : ''}`, lines: {} }
        ];
        checks = { relays: [{ who: lead, a: fp, b: GL.H, t: tR, label: `${FOK}–홈` }, { who: trail, a: fp, b: GL.H, t: tR, label: `${FOK}–홈` }], ready: [{ who: lead, pt: leadPt, t: tR, label: '첫 중계 위치' }] };
      } else {
        // 완전히 빠진 장타: 2루 승부 없음. 중계맨이 공을 들고 내야로.
        const walkIn = along(leadPt, [0, 30], 7);
        a[lead].to(walkIn, th1.t1 + 0.4, th1.t1 + 3.2);
        { const tp = a[trail].at(); a[trail].to(along(tp, [0, 30], 5), th1.t1 + 0.6, th1.t1 + 3.2); } // 2루는 1루수가 들어오므로 뒤 중계맨은 남아서 콜
        a['1B'].run([17.0, 21.3], 5, 0.3).run([16.5, 24.5], 4, 4.5).run([4.5, 34.5], 5.5, 4.9);
        a.P.to([0, 16.9], -0.45, 0.15).run([-26.5, 15.5], 6, 0.6);
        if (r2) a.R2 = plan(leadOf('R2', two)).run(B['3B'], 7.2, two ? 0 : 0.2).run([-0.9, -0.2], 7, 0);
        if (r3) scoreR3(a, two);
        a.BR = plan(LEAD.BR).run(B['1B'], 6.6, 0.3).run([0.6, 38.9], 6.6, 0);
        ball = [pitch(), fly([0, 0.8], land, 0.02, tL, 7), ground(land, fp, tL, tF, { hop: 1.0, n: 2.5, ex: 1.5 }), held(FO, tF, tR), th1, held(lead, th1.t1)];
        T1 = th1.t1 + 4.0;
        tasks = {
          [FO]: ['펜스 쪽 타구 처리', '첫 중계맨에게 송구'],
          [lead]: ['외야 쪽 첫 중계 위치 + "여기!" 콜', '받아서 내야로 들어오기 (3루를 노리면 3루 송구)'],
          [trail]: ['첫 중계맨 뒤 받치기', '타자주자를 보고 송구 방향 콜 ("3루!")'],
          '1B': ['타자주자의 1루 터치 확인', '주루를 방해하지 않게 함께 들어가 2루 커버'],
          P: ['3루 뒤 파울 지역 백업'], C: ['홈 지킴'], '3B': ['3루 커버'],
          [backOF]: [`${FOK} 백업`], [farOF]: [s < 0 ? '2루 쪽 백업' : '2루·3루 쪽 백업']
        };
        roles = { [FO]: 'field', [lead]: 'cut', [trail]: 'cut', '1B': 'cover', P: 'back', C: 'hold', '3B': 'cover', [backOF]: 'back', [farOF]: 'back' };
        says = [{ who: lead, t0: tF - 1.4, t1: tR, text: '여기! 여기!' }, { who: trail, t0: tR, t1: th1.t1 + 0.4, text: '3루 봐!' }, { who: trail, t0: th1.t1 + 0.5, t1: th1.t1 + 2.2, text: '뛰면 3루!' }];
        beats = [
          { t: -0.9, name: '상황 확인', focus: 'infield', body: `${sitG} 모두 정위치입니다.${extraRun ? `${extraRun}는 득점합니다. 타자주자를 2루에 묶는 것이 목표입니다.` : ''}`, lines: {} },
          { t: 0, name: `타격: ${dirKo[dir]} 장타`, focus: ['ball', FO, backOF, lead], body: `${isLine ? dirKo[dir] + '을 타고 코너까지 빠진' : dirKo[dir] + '을 완전히 가른'} 타구입니다. 2루 승부는 안 됩니다.`, lines: { [FO]: '끝까지 쫓아 처리합니다.', [backOF]: `${FOK} 뒤로 백업을 갑니다.` } },
          { t: 0.5, name: '중계와 1루수', focus: [FO, lead, trail, '1B', 'BR'], body: '키스톤 두 명이 중계를 나가고, 1루수는 타자주자를 확인합니다.', lines: { [lead]: '외야 쪽으로 깊게 나갑니다.', [trail]: '첫 중계맨 뒤에서 받칩니다.', '1B': '타자주자가 1루를 밟는지 확인합니다.', P: '3루 쪽으로 백업을 갑니다.' } },
          { t: 4.9, name: '1루수 함께 들어가기', focus: ['1B', 'BR', lead, 'ball'], body: '1루수는 주루를 방해하지 않게 타자주자 안쪽으로 함께 2루 쪽에 들어갑니다.', lines: { '1B': '주자와 부딪히지 않게 안쪽으로 따라갑니다.' } },
          { t: th1.t1, name: '공을 들고 내야로', focus: [lead, 'BR', '3B', 'ball'], body: '타자주자가 2루에서 멈추면, 중계맨은 공을 들고 내야로 걸어 들어옵니다. 3루를 노리면 바로 3루로 던집니다.', lines: { [lead]: '공을 들고 내야로 들어옵니다.', [trail]: '2루는 1루수가 들어와 있으니, 뒤에 남아 타자주자를 보고 송구 방향을 콜합니다.', '3B': '3루에서 송구에 대비합니다.' } },
          { t: th1.t1 + 3.0, name: '정리', focus: 'all', body: '핵심: 완전히 빠진 장타는 2루 승부가 없습니다. 1루수는 터치 확인 후 함께 들어가 2루 커버, 뒤 중계맨은 3루 진루에 대비해 콜.', lines: {} }
        ];
        checks = { relays: [{ who: lead, a: fp, b: GL['3B'], t: tR, label: `${FOK}–3루` }], ready: [{ who: lead, pt: leadPt, t: tR, label: '첫 중계 위치' }] };
      }
    }
    return finish({ actors: a, runners: Object.assign({}, withR1 && { R1: '주자' }, r2 && { R2: '주자' }, r3 && { R3: '주자' }, { BR: '타자' }), T1, ball, roles, say: says, beats, tasks, checks });
  }

  // ===== 11. 무사 1루 희생번트 =====
  function s11() {
    const a = base({ '1B': HOLD1B, '3B': [-18.5, 22.5], '2B': [6.5, 36], SS: DP.SS });
    const bunt = [-9.5, 10.5], fpt = [-9.2, 10.9], tF = 2.2, tR = 2.65;
    a['3B'].run(fpt, 6, -0.3).to(along(fpt, GL['1B'], 1.0), tR, tR + 0.4);
    a['1B'].run([9, 9.5], 6, -0.3);
    a.P.to([0, 16.9], -0.45, 0.1).run([-3, 11], 6, 0.1).run([-18.6, 20.4], 6.5, tF);
    a.C.run([-0.5, 2.5], 4, 0.1);
    a['2B'].run([19.2, 20.0], 7, -0.1);
    a.SS.run([-0.8, 38.0], 6, 0);
    a.RF.run([30, 24], 7.2, 0.2);
    a.CF.run([0, 54], 7, 0.2);
    a.LF.run([-30, 32], 6.8, 0.3);
    const th = throwTo(fpt, GL['1B'], tR, 25, { apex: 1.0 });
    a.R1 = plan(LEAD.R1).run([0.3, 38.4], 7.2, 0.15);
    a.BR = plan(LEAD.BR).run([22.5, 22.5], 6.3, 0.4);
    return finish({
      actors: a, runners: { R1: '주자', BR: '타자' }, T1: th.t1 + 2.6,
      ball: [pitch(), ground([-0.4, 1.2], bunt, 0.02, 1.9, { hop: 0.25, n: 2, ex: 1.3 }), { k: 'throw', t0: 1.9, t1: tF, a: bunt, b: fpt, h0: 0.1, h1: 0.1, apex: 0 }, held('3B', tF, tR), th, held('2B', th.t1)],
      roles: { '3B': 'field', '1B': 'hold', P: 'cover', C: 'hold', '2B': 'cover', SS: 'cover', RF: 'back', CF: 'back', LF: 'back' },
      say: [{ who: '3B', t0: 1.2, t1: 2.2, text: '내 거!' }, { who: 'C', t0: 2.0, t1: 3.0, text: '1루! 1루!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사 1루, 번트 경계. 1루수는 견제 위치, 3루수는 조금 앞에 섭니다.', lines: { '1B': '1루 베이스에 붙어 견제에 대비합니다.', '3B': '평소보다 앞에서 번트에 대비합니다.' } },
        { t: -0.45, name: '투구와 동시에 대시', focus: ['1B', '3B', 'P', 'C', 'ball'], body: '1루수와 3루수는 투구와 함께 홈 쪽으로 달려 나옵니다.', lines: { '1B': '투구와 함께 홈 쪽으로 대시합니다.', '3B': '투구와 함께 홈 쪽으로 대시합니다.', P: '투구 후 정면으로 대시합니다.', '2B': '1루 커버로 출발합니다.', SS: '2루 커버로 출발합니다.' } },
        { t: 0, name: '번트: 3루 쪽', focus: ['ball', '3B', 'P', 'C'], body: '3루 쪽으로 번트가 굴러갑니다.', lines: { '3B': '공 쪽으로 계속 달립니다.' } },
        { t: 1.2, name: '처리자 콜', focus: ['3B', 'P', 'C', '2B', 'ball'], body: '잡는 사람이 직접 "내 거!"라고 콜합니다.', lines: { '3B': '"내 거!"라고 외칩니다.', P: '3루수가 잡으니 멈춥니다.', '2B': '1루 베이스에 도착해 송구 받을 준비를 합니다.', SS: '2루 베이스를 커버합니다.', RF: '1루 뒤로 백업을 갑니다.' } },
        { t: tF, name: '포구 → 1루 송구', focus: ['3B', '2B', 'C', 'BR', 'ball'], body: '포수가 송구 방향을 콜합니다. 2루 승부가 늦으면 확실한 1루로 던집니다.', lines: { C: '"1루! 1루!"라고 송구 방향을 콜합니다.', '3B': '포구 후 1루로 송구합니다.' } },
        { t: th.t1, name: '1루 승부와 3루 커버', focus: ['2B', 'BR', 'P', 'R1', 'ball'], body: '3루수가 번트를 처리해 3루가 비었습니다. 번트를 처리하지 않은 투수가 3루를 커버합니다.', lines: { '2B': '1루에서 받아 아웃을 잡습니다.', P: '비어 있는 3루로 커버를 갑니다.' } },
        { t: th.t1 + 1.2, name: '정리', focus: 'all', body: '1루수나 투수가 번트를 처리해도 기본은 같습니다. 잡는 사람이 직접 콜하고, 포수는 송구 방향만 콜합니다. 3루가 비면 투수와 포수 중 번트를 처리하지 않은 사람이 커버합니다.', lines: {} }
      ],
      tasks: { '3B': ['투구와 함께 대시 후 "내 거!" 콜', '포구 후 1루 송구'], '1B': ['투구와 함께 대시'], P: ['투구 후 정면 대시', '3루수가 처리하면 3루 커버'], C: ['송구 방향 콜 ("1루!")'], '2B': ['1루 커버'], SS: ['2루 커버'], RF: ['1루 뒤 백업'], CF: ['2루 뒤 백업'], LF: ['3루 쪽 이동'] },
      checks: { ready: [{ who: '2B', pt: [19.2, 20.0], t: th.t1, label: '1루 커버' }] }
    });
  }

  // ===== 12. 주자 1루 2루 도루 =====
  function s12() {
    const a = base({ '1B': HOLD1B, '2B': DP['2B'], SS: DP.SS });
    const cGlove = [0.2, -0.4], tag = [0.5, 38.2], tR = 0.75;
    a.C.to([0, -0.6], -0.2, 0).to([0.2, -0.3], 0.2, 0.7);
    a['2B'].run([0.4, 39.0], 6.8, -0.8);
    a.SS.run([-2.5, 44], 6.5, -0.7);
    a.CF.run([0.3, 56], 7.2, -0.6);
    a.P.to([0, 16.9], -0.45, 0.1).to([-1.4, 16.6], 0.2, 0.6);
    a['1B'].to([20.6, 21.4], -0.2, 0.4);
    const th = throwTo(cGlove, tag, tR, 30, { apex: 0.9, h1: 0.6 });
    a['2B'].to([0.5, 38.5], th.t1, th.t1 + 0.2);
    a.R1 = plan(LEAD.R1).run([0.8, 38.4], 7.0, -1.0);
    return finish({
      actors: a, runners: { R1: '주자' }, T0: -1.4, T1: th.t1 + 2.4,
      ball: [pitch(), held('C', 0, tR), th, held('2B', th.t1)],
      roles: { C: 'field', '2B': 'cover', SS: 'back', CF: 'back', P: 'hold', '1B': 'hold', '3B': 'hold', LF: 'hold', RF: 'hold' },
      say: [{ who: '1B', t0: -1.0, t1: -0.1, text: '뛴다!' }, { who: '2B', t0: th.t1 + 0.1, t1: th.t1 + 1.1, text: '태그!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '주자 1루, 우타자. 우타자는 당겨 치기 때문에 유격수는 자리를 지키고 2루수가 도루를 커버합니다.', lines: { '1B': '1루 베이스에 붙어 주자를 봅니다.', '2B': '도루가 나오면 2루로 갈 준비를 합니다.' } },
        { t: -1.0, name: '"뛴다!" 콜', focus: ['1B', 'R1', '2B', 'SS'], body: '주자가 스타트하면 보이는 선수 모두가 외치고, 1루수의 콜이 가장 먼저입니다.', lines: { '1B': '"뛴다!"라고 크게 외칩니다.', '2B': '2루 베이스로 출발합니다.', SS: '2루 뒤 백업으로 출발합니다.', CF: '2루 뒤로 전진합니다.' } },
        { t: 0, name: '포구 → 2루 송구', focus: ['C', 'P', '2B', 'ball', 'R1'], body: '투수는 투구 후 몸을 숙여 송구 길을 비킵니다.', lines: { C: '포구 즉시 2루로 송구합니다.', P: '몸을 숙여 송구 길을 비킵니다.' } },
        { t: th.t1, name: '2루 태그', focus: ['2B', 'R1', 'SS', 'CF', 'ball'], body: '2루수는 베이스를 다리 사이에 두고 받아 슬라이딩 쪽으로 태그합니다.', lines: { '2B': '베이스를 다리 사이에 두고 받아 태그합니다.', SS: '송구가 빠지면 잡습니다.', CF: '더 크게 빠지는 공에 대비합니다.' } },
        { t: th.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 우타자면 2루수 커버·유격수 백업. 좌타자면 반대로 유격수가 커버하고 2루수가 백업합니다.', lines: {} }
      ],
      tasks: { '2B': ['2루 커버', '태그'], SS: ['2루 뒤 백업'], C: ['포구 후 2루 송구'], P: ['투구 후 몸 숙여 송구 길 비키기'], '1B': ['"뛴다!" 콜'], CF: ['2루 뒤 전진 백업'], '3B': ['3루 지킴'], LF: ['정위치'], RF: ['정위치'] },
      checks: { ready: [{ who: '2B', pt: [0.4, 39.0], t: th.t1, label: '2루 커버' }] }
    });
  }

  // ===== 13. 1·3루 더블스틸 (대응 4가지) =====
  const DS_VARIANTS = [['direct', 'C 2루 직접 송구'], ['cut', '중간 커트'], ['pitcher', '투수 커트'], ['third', '포수 3루 견제']];
  function s13(v = 'direct') {
    const a = base({ '1B': HOLD1B, '3B': [-19.5, 23.5], '2B': DP['2B'], SS: DP.SS });
    const cGlove = [0.2, -0.4], tR = 0.75;
    a.C.to([0, -0.6], -0.2, 0).to([0.2, -0.3], 0.2, 0.7);
    a.P.to([0, 16.9], -0.45, 0.1).to([-1.4, 16.6], 0.2, 0.6);
    a['1B'].to([20.6, 21.4], -0.2, 0.4);
    a.CF.run([0.3, 56], 7.2, -0.6);
    a.LF.run([-30, 26], 6.5, -0.2);
    a.R1 = plan(LEAD.R1).run([0.8, 38.4], 7.0, -1.0);
    let ball, roles, tasks, say, beats, T1, body;
    const common0 = { t: -1.6, name: '상황 확인', focus: 'infield', body: '1·3루, 우타자. 1루 주자가 뛰면 3루 주자도 홈을 노릴 수 있습니다.', lines: { '3B': '3루 주자를 보며 베이스 가까이 섭니다.', '1B': '1루 베이스에 붙어 주자를 봅니다.' } };
    const call = { t: -1.0, name: '"뛴다!" 콜', focus: ['1B', 'R1', 'R3', '2B', 'SS'], body: '1루 주자가 스타트합니다. 1루수의 콜이 가장 먼저입니다.', lines: { '1B': '"뛴다!"라고 외칩니다.' } };
    let looks = [];
    if (v === 'direct') {
      const rcv = [0.4, 36.6];
      a['2B'].run(rcv, 6.8, -0.8);
      a.SS.run([-2.5, 44], 6.5, -0.7);
      const th = throwTo(cGlove, rcv, tR, 30, { apex: 0.9, h1: 1.2 });
      const tH = th.t1 + 0.35, th2 = throwTo(rcv, GL.H, tH, 28, { apex: 1.0, h1: 0.8 });
      a.C.to(GL.H, tR + 0.3, tR + 1.0);
      const tFake = tR + D(cGlove, [0, 16.9]) / 30;
      a.P.to([-1.0, 17.1], tFake - 0.1, tFake + 0.25);
      a['3B'].run(GL['3B'], 4, 0.5);
      a.R3 = plan(LEAD.R3).run([-0.9, -0.2], 7, tR + 0.15);
      ball = [pitch(), held('C', 0, tR), th, held('2B', th.t1, tH), th2, held('C', th2.t1)];
      T1 = th2.t1 + 2.2;
      roles = { C: 'field', '2B': 'cover', SS: 'back', P: 'hold', '3B': 'hold', '1B': 'hold', CF: 'back', LF: 'back', RF: 'hold' };
      tasks = { C: ['포구 후 2루로 송구', '3루 주자가 뛰면 홈에서 태그'], '2B': ['2루 앞으로 나와 받기', '3루 주자가 뛰면 바로 홈 송구'], SS: ['2루 뒤 백업'], P: ['마운드에 남기', '공이 지날 때 잡는 척 3루 페이크'], '3B': ['3루 지킴'], '1B': ['"뛴다!" 콜'], CF: ['2루 뒤 백업'], LF: ['3루 쪽 백업'], RF: ['정위치'] };
      say = [{ who: 'P', t0: tFake - 0.1, t1: tFake + 0.9, text: '(3루 페이크)' }, { who: '1B', t0: -1.0, t1: -0.1, text: '뛴다!' }, { who: '3B', t0: tR + 0.3, t1: tR + 1.3, text: '홈 간다!' }, { who: 'C', t0: th2.t1 + 0.1, t1: th2.t1 + 1.1, text: '태그!' }];
      body = [
        { t: 0, name: '포구 → 2루 송구', focus: ['C', '2B', 'R3', 'ball'], body: '포수는 2루로 바로 던집니다. 2루수는 베이스 앞으로 나와 받습니다.', lines: { P: '마운드에 남아, 공이 지나갈 때 잡는 척하며 3루로 던지는 척해 3루 주자를 묶습니다.', C: '2루로 송구합니다.', '2B': '베이스 앞으로 나와 받을 준비를 합니다.', P: '몸을 숙여 송구 길을 비킵니다.' } },
        { t: tR + 0.3, name: '3루 주자 홈 쇄도', focus: ['R3', '2B', 'C', '3B', 'ball'], body: '송구가 2루로 가는 순간 3루 주자가 홈으로 뜁니다.', lines: { '3B': '"홈 간다!"라고 외칩니다.', '2B': '받자마자 홈으로 던질 준비를 합니다.' } },
        { t: th.t1, name: '2루수 홈 송구', focus: ['2B', 'C', 'R3', 'ball'], body: '2루수가 받자마자 홈으로 던집니다.', lines: { '2B': '스텝 하나로 홈에 송구합니다.', C: '홈 앞에서 받아 태그합니다.' } }
      ];
    } else if (v === 'cut') {
      const cutAt = [0.2, 30.5];
      a.SS.run([0.2, 39.2], 6.5, -0.8);
      a['2B'].run(cutAt, 6.8, -0.8);
      const tPass = tR + D(cGlove, cutAt) / 30;
      const th = { k: 'throw', t0: tR, t1: tPass, a: cGlove, b: cutAt, h0: 1.8, h1: 1.6, apex: 0.8 };
      const tH = tPass + 0.35, th2 = throwTo(cutAt, GL.H, tH, 28, { apex: 0.9, h1: 0.8 });
      a.C.to(GL.H, tR + 0.3, tR + 1.0);
      const tFake = tR + D(cGlove, [0, 16.9]) / 30;
      a.P.to([-1.0, 17.1], tFake - 0.1, tFake + 0.25);
      a['3B'].run(GL['3B'], 4, 0.5);
      a.R3 = plan(LEAD.R3).run([-0.9, -0.2], 7, tR + 0.25);
      ball = [pitch(), held('C', 0, tR), th, held('2B', tPass, tH), th2, held('C', th2.t1)];
      T1 = th2.t1 + 2.2;
      roles = { C: 'field', '2B': 'cut', SS: 'cover', P: 'hold', '3B': 'hold', '1B': 'hold', CF: 'back', LF: 'back', RF: 'hold' };
      tasks = { C: ['2루 방향으로 송구', '홈에서 태그'], '2B': ['2루 앞 약 8m, 송구 선 위에서 커트 준비', '3루 주자가 뛰면 커트 후 홈 송구'], SS: ['2루 커버'], P: ['마운드에 남기', '공이 지날 때 잡는 척 3루 페이크'], '3B': ['3루 지킴'], '1B': ['"뛴다!" 콜'], CF: ['2루 뒤 백업'], LF: ['3루 쪽 백업'], RF: ['정위치'] };
      say = [{ who: 'P', t0: tFake - 0.1, t1: tFake + 0.9, text: '(3루 페이크)' }, { who: '1B', t0: -1.0, t1: -0.1, text: '뛴다!' }, { who: 'C', t0: tR + 0.3, t1: tPass + 0.2, text: '커트!' }, { who: 'C', t0: th2.t1 + 0.1, t1: th2.t1 + 1.1, text: '태그!' }];
      body = [
        { t: 0, name: '커트 위치 잡기', focus: ['2B', 'SS', 'C', 'ball'], body: '유격수가 2루를 커버하고, 2루수는 2루 앞 약 8m, 송구 선 위에 섭니다.', lines: { SS: '2루 베이스를 커버합니다.', '2B': '2루 앞 송구 선 위에서 커트를 준비합니다.' } },
        { t: tR, name: '송구와 3루 주자', focus: ['C', '2B', 'R3', 'P', 'ball'], body: '3루 주자가 뛰면 포수가 "커트!"를 외칩니다. 투수는 마운드에서 공을 잡는 척하며 3루 페이크로 주자를 묶습니다.', lines: { P: '공이 지나갈 때 잡는 척하며 3루로 던지는 척합니다.', C: '3루 주자가 뛰면 "커트!"를 외칩니다.', '2B': '콜을 듣고 공을 끊습니다.' } },
        { t: tPass, name: '커트 → 홈 송구', focus: ['2B', 'C', 'R3', 'ball'], body: '2루수가 끊어서 홈으로 던집니다. 3루 주자가 안 뛰면 통과시켜 2루에서 승부합니다.', lines: { '2B': '끊어서 홈으로 송구합니다.', C: '홈 앞에서 받아 태그합니다.' } }
      ];
    } else if (v === 'pitcher') {
      const pc = [0.3, 17.3];
      a['2B'].run([0.4, 39.0], 6.8, -0.8);
      a.SS.run([-2.5, 44], 6.5, -0.7);
      a.P.to(pc, 0.6, 1.0);
      const th = throwTo(cGlove, pc, tR, 26, { apex: 0.6, h1: 1.5 });
      a.P.to([-0.8, 17.0], th.t1 + 0.1, th.t1 + 0.5);
      looks = [{ who: 'P', t0: th.t1, t1: th.t1 + 1.3, at: [-17.0, 17.6] }];
      a['3B'].run(GL['3B'], 4, 0.5);
      a.R3 = plan(LEAD.R3).to([-14.8, 14.8], 0.3, 0.9).run([-19.8, 19.2], 6.5, th.t1 + 0.1);
      ball = [pitch(), held('C', 0, tR), th, held('P', th.t1)];
      T1 = th.t1 + 2.8;
      roles = { C: 'field', P: 'cut', '2B': 'cover', SS: 'back', '3B': 'cover', '1B': 'hold', CF: 'back', LF: 'back', RF: 'hold' };
      tasks = { C: ['투수에게 송구'], P: ['공 받고 3루 주자 묶기'], '2B': ['2루 커버'], SS: ['2루 뒤 백업'], '3B': ['3루 커버'], '1B': ['"뛴다!" 콜'], CF: ['2루 뒤 백업'], LF: ['3루 쪽 백업'], RF: ['정위치'] };
      say = [{ who: '1B', t0: -1.0, t1: -0.1, text: '뛴다!' }, { who: '3B', t0: th.t1, t1: th.t1 + 1.2, text: '3루!' }];
      body = [
        { t: 0, name: '포구 → 투수에게', focus: ['C', 'P', 'R3', 'ball'], body: '포수는 2루가 아니라 투수에게 던집니다. 3루 주자가 홈으로 뛸 틈을 주지 않습니다.', lines: { C: '투수 가슴 높이로 송구합니다.', P: '마운드 앞에서 받습니다.' } },
        { t: th.t1, name: '3루 주자 묶기', focus: ['P', 'R3', '3B', 'ball'], body: '투수가 공을 잡고 3루 주자를 봅니다. 주자는 3루로 돌아갑니다.', lines: { P: '받자마자 3루 주자 쪽으로 몸을 돌립니다.', '3B': '3루 베이스에서 견제 송구를 받을 준비를 합니다.' } }
      ];
    } else {
      a['2B'].run([0.4, 39.0], 6.8, -0.8);
      a.SS.run([-6.5, 33], 6, -0.6);
      a['3B'].to(GL['3B'], -0.2, 0.3);
      const tQ = 0.55, th = throwTo(cGlove, GL['3B'], tQ, 28, { apex: 0.7, h1: 0.6 });
      a.R3 = plan(LEAD.R3).to([-16.3, 16.3], 0, 0.3).run([-20.1, 18.8], 6.5, tQ + 0.1);
      a['3B'].to([-19.0, 20.0], th.t1, th.t1 + 0.2);
      ball = [pitch(), held('C', 0, tQ), th, held('3B', th.t1)];
      T1 = th.t1 + 2.6;
      roles = { C: 'field', '3B': 'cover', LF: 'back', SS: 'back', '2B': 'cover', P: 'hold', '1B': 'hold', CF: 'back', RF: 'hold' };
      tasks = { C: ['3루로 빠르게 견제 송구'], '3B': ['3루 베이스에서 받아 태그'], LF: ['3루 뒤 백업'], SS: ['3루 쪽 백업'], '2B': ['2루 커버'], P: ['투구 후 몸 숙이기'], '1B': ['"뛴다!" 콜'], CF: ['2루 뒤 백업'], RF: ['정위치'] };
      say = [{ who: '1B', t0: -1.0, t1: -0.1, text: '뛴다!' }, { who: '3B', t0: th.t1, t1: th.t1 + 1.1, text: '태그!' }];
      body = [
        { t: 0, name: '포구 → 3루 견제', focus: ['C', '3B', 'R3', 'ball'], body: '2루는 내주고 리드가 큰 3루 주자를 노립니다.', lines: { C: '포구 즉시 3루로 송구합니다.', '3B': '베이스로 들어가 받습니다.', LF: '3루 뒤로 백업을 갑니다.' } },
        { t: th.t1, name: '3루 태그', focus: ['3B', 'R3', 'ball'], body: '귀루하는 주자에게 베이스 앞에서 태그합니다.', lines: { '3B': '베이스 앞에 글러브를 내려 태그합니다.' } }
      ];
    }
    beats = [common0, call, ...body, { t: T1 - 1.0, name: '정리', focus: 'all', body: '선택 기준(표준): 아웃카운트가 필요하면 2루 직접 송구, 3루 주자를 묶으면서 2루도 노리면 중간 커트, 홈 쇄도를 확실히 막으려면 투수 커트, 3루 주자 리드가 크면 3루 견제.', lines: {} }];
    return finish({ actors: a, runners: { R1: '주자', R3: '주자' }, T0: -1.4, T1, ball, roles, say, beats, tasks, checks: {}, looks });
  }

  // ===== 14. 1·2루 간 협공 (송구 4번, 1루 쪽으로 몰 때 태그) =====
  function s14() {
    const a = base({ '1B': [19.7, 19.0], '2B': DP['2B'], SS: DP.SS });
    const u = [-0.7071, 0.7071], at = (sv, off = 0) => [B['1B'][0] + u[0] * sv + 0.7071 * off, B['1B'][1] + u[1] * sv + 0.7071 * off];
    const pHand = [0.4, 18.3], tP = -0.2, g1 = [19.2, 19.4];
    const pk = throwTo(pHand, g1, tP, 24, { apex: 0.5, h0: 1.7, h1: 0.6 });
    // 주자: 2루로 → 1루로 → 2루로 → 1루로 몰리다 태그
    const r1 = plan(at(4.2));
    r1.to(at(4.2), pk.t1 - 0.1, pk.t1).run(at(13.4), 6.3, pk.t1).run(at(6.2), 6.0, 2.1).run(at(14.8), 5.8, 3.4).run(at(3.4), 5.5, 4.95);
    a.R1 = r1;
    // ① 1루수 → 유격수(2루 앞)
    const ssA = at(24, -1.2), t1 = 0.95;
    a.SS.run(ssA, 6.8, -0.1);
    const th1 = throwTo(g1, ssA, t1, 24, { apex: 0.9 });
    a['1B'].run([14, 31], 6.5, t1 + 0.15).run([8, 41], 6.5, 0).run([-1.8, 42], 6, 0);
    // ② 유격수가 1루 쪽으로 몰고 → 투수(1루 앞)
    const ssB = at(16.3, -1.2), t2 = 3.0, pRcv = at(3.5, -1.0);
    a.SS.to(ssB, th1.t1 + 0.05, t2);
    a.P.run(pRcv, 6.8, 0.1);
    const th2 = throwTo(ssB, pRcv, t2, 16, { apex: 0.5 });
    const ssEnd = at(3.0, 1.2);
    a.SS.run([12, 22.5], 7, t2 + 0.15).run(ssEnd, 6, 0);
    // ③ 투수가 2루 쪽으로 몰고 → 2루수(2루 앞)
    const pB = at(9.3, -1.0), t3 = 4.6, k2 = at(24.5, 1.2);
    a.P.to(pB, th2.t1 + 0.05, t3);
    a['2B'].run([0.6, 38.6], 6, 0).to(k2, 4.2, 4.8);
    const th3 = throwTo(pB, k2, t3, 16, { apex: 0.5 });
    a.P.run(at(11.5, 3.6), 5, t3 + 0.2);
    // ④ 2루수가 1루 쪽으로 몰고 → 유격수(1루 앞) 태그
    const kB = at(22, 1.2), t4 = th3.t1 + 0.45;
    a['2B'].to(kB, th3.t1 + 0.05, t4);
    const th4 = throwTo(kB, ssEnd, t4, 18, { apex: 0.5 });
    a.SS.to(at(3.6, 0.6), th4.t1, th4.t1 + 0.2);
    // 백업: 견제(투수→1루) 연장선 = 포수(가깝게)·우익수(깊게), 빠지면 1루→2루 = 중견수, 1루→3루 = 좌익수
    const bRF = beyond(pHand, g1, 12), bC = beyond(pHand, g1, 5), bCF = beyond(g1, B['2B'], 15), bLF = beyond(g1, B['3B'], 10);
    bkRun(a.RF, bRF, 7.5, -1.0, th4.t1);
    bkRun(a.CF, bCF, 7, -0.6, th4.t1);
    bkRun(a.LF, bLF, 7, -0.6, th4.t1);
    bkRun(a.C, bC, 6.5, -0.1, th4.t1);
    a['3B'].run([-18.8, 21.0], 4, 0.3);
    return finish({
      actors: a, runners: { R1: '주자' }, T0: -1.2, T1: th4.t1 + 2.4, ballStart: pHand,
      backs: [{ who: 'RF', a: pHand, b: g1, to: bRF, t0: tP, t1: th4.t1, lvl: 1 }, { who: 'C', a: pHand, b: g1, to: bC, t0: tP, t1: th4.t1, lvl: 1 }, { who: 'CF', a: g1, b: B['2B'], to: bCF, t0: tP, t1: th4.t1, lvl: 2 }, { who: 'LF', a: g1, b: B['3B'], to: bLF, t0: tP, t1: th4.t1, lvl: 2 }],
      ball: [pk, held('1B', pk.t1, t1), th1, held('SS', th1.t1, t2), th2, held('P', th2.t1, t3), th3, held('2B', th3.t1, t4), th4, held('SS', th4.t1)],
      roles: { P: 'field', '1B': 'field', SS: 'field', '2B': 'field', C: 'back', RF: 'back', CF: 'back', LF: 'back', '3B': 'hold' },
      say: [{ who: 'SS', t0: 0.5, t1: 1.5, text: '던져!' }, { who: 'P', t0: t2 - 0.7, t1: t2 + 0.1, text: '지금!' }, { who: '2B', t0: t3 - 0.6, t1: t3 + 0.1, text: '지금!' }, { who: 'SS', t0: t4 - 0.6, t1: t4 + 0.1, text: '지금!' }, { who: 'SS', t0: th4.t1 + 0.1, t1: th4.t1 + 1.2, text: '태그!' }],
      beats: [
        { t: -1.2, name: '상황 확인', focus: 'infield', body: '주자 1루, 리드가 큽니다. 투수가 1루로 견제합니다.', lines: { '1B': '1루에 붙어 견제를 받을 준비를 합니다.' } },
        { t: tP, name: '투수 견제', focus: ['P', '1B', 'R1', 'ball', 'RF', 'CF', 'LF'], body: '주자가 1·2루 사이에 걸립니다. 견제가 빠지면 공은 1루 뒤로 가고, 다음 송구는 2루 또는 3루입니다.', lines: { P: '1루로 빠르게 견제합니다.', RF: '투수→1루 연장선, 1루 뒤 깊은 쪽을 받칩니다.', C: '같은 선의 가까운 쪽을 받칩니다.', CF: '1루→2루 연장선, 2루 뒤를 받칩니다.', LF: '1루→3루 연장선, 3루 뒤를 받칩니다.' } },
        { t: t1, name: '① 1루수 → 유격수', focus: 'infield', body: '공을 주자 앞쪽(2루 쪽)으로 보내 주자를 1루 쪽으로 몹니다.', lines: { '1B': '송구 후 주자 길을 피해 2루 쪽으로 가서 줄을 섭니다.', SS: '2루에서 몇 걸음 나와 서서 받습니다.', P: '1루 앞으로 나옵니다.', '2B': '2루를 커버합니다.' } },
        { t: th1.t1, name: '② 1루 쪽으로 몰기', focus: 'infield', body: '공을 가진 선수는 주자를 향해 전력으로 달려 1루 쪽으로 몹니다.', lines: { SS: '주자를 1루 쪽으로 몰고, "지금!" 소리에 투수에게 던집니다.', P: '1루 앞에서 서서 기다리다 "지금!"을 외칩니다.' } },
        { t: th2.t1, name: '③ 다시 2루 쪽으로', focus: 'infield', body: '주자가 방향을 바꾸면 받은 선수가 다시 몰고, 던진 선수는 오른쪽으로 돌아 빠지며 달려가던 방향 끝에 줄을 섭니다.', lines: { P: '주자를 2루 쪽으로 몰고 2루수에게 던집니다.', SS: '송구 후 1루 쪽 끝으로 가서 줄을 섭니다.', '2B': '2루 앞으로 나와 받습니다.' } },
        { t: th3.t1, name: '④ 1루 쪽으로 몰아 태그', focus: 'infield', body: '마지막은 주자를 1루 쪽으로 몰아 1루 앞에서 아웃시킵니다.', lines: { '2B': '주자를 1루 쪽으로 몰고 유격수에게 던집니다.', SS: '1루 앞에서 받아 태그합니다.', RF: '1루 뒤에서 백업합니다.', CF: '2루 뒤에서 백업합니다.' } },
        { t: th4.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: ① 송구는 적을수록 좋다 ② 받는 사람은 베이스에서 나와 서서 받는다 ③ 던진 사람은 오른쪽으로 돌아 빠지며 달려가던 방향 끝에 줄을 선다 ④ 가능하면 1루 쪽으로 몰아 아웃.', lines: {} }
      ],
      tasks: { P: ['1루 견제', '1루 앞에서 받아 2루 쪽으로 몰고 송구'], '1B': ['견제 받기', '유격수에게 송구 후 2루 쪽 끝에 줄 서기'], SS: ['2루 앞에서 받아 1루 쪽으로 몰고 송구', '1루 쪽 끝에 줄 서서 받아 태그'], '2B': ['2루 커버', '받아서 1루 쪽으로 몰고 송구'], C: ['견제 연장선 백업 (가깝게)'], RF: ['견제 연장선 백업 (깊게)'], CF: ['1루→2루 연장선 백업'], '3B': ['3루 지킴'], LF: ['1루→3루 연장선 백업'] },
      checks: { ready: [{ who: 'P', pt: pRcv, t: th2.t1, label: '1루 앞 받는 위치' }, { who: 'SS', pt: ssEnd, t: th4.t1, label: '1루 쪽 끝 줄 서기' }] }
    });
  }

  // ===== 15. 무사 1루 병살 6-4-3 =====
  function s15(o = {}) {
    const r2 = !!o.r2, r3 = !!o.r3;
    const a = base({ '1B': r2 ? [20.6, 23.2] : HOLD1B, '2B': DP['2B'], SS: DP.SS, ...(r3 ? { '3B': [-19.8, 22.5] } : {}) });
    const fp = [-7.9, 33.6], tF = 1.25, tR = 1.6, rcv = [0.3, 38.4];
    a.SS.run(fp, 4, 0.15).to(along(fp, rcv, 1.0), tR, tR + 0.3);
    a['2B'].run(rcv, 6.5, 0.25);
    const th1 = throwTo(fp, rcv, tR, 20, { apex: 0.5 });
    const tP = th1.t1 + 0.38, pv = [1.9, 39.8];
    a['2B'].to(pv, th1.t1 + 0.05, tP);
    const th2 = throwTo(pv, GL['1B'], tP, 27, { apex: 1.0 });
    a['1B'].run(GL['1B'], 4, 0.15);
    // 백업: 유격수 타구 = 좌익수 → 2루 포구 뒤 1루→3루, 2루 송구(유격수→2루) = 중견수 → 1루→2루, 1루 송구(2루→1루) = 우익수
    const backs = bk(a, [{ who: 'LF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' }, { who: 'LF', a: GL['1B'], b: B['3B'], s: tF, t0: th1.t1, t1: th2.t1, lvl: 2 },
      { who: 'CF', a: fp, b: rcv, d: 10, t0: tR, t1: th1.t1 }, { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, s: th1.t1, t0: th1.t1, t1: th2.t1, lvl: 2 },
      { who: 'RF', a: pv, b: GL['1B'], d: 10, v: 7.5, t0: th1.t1, t1: th2.t1 }]);
    a.P.to([0, 16.9], -0.45, 0.1).to([3, 16.2], 0.4, 1.4);
    a['3B'].run([-18.8, 21.0], 4, 0.4);
    a.C.to([0, -0.5], 0.1, 0.6);
    a.R1 = plan(LEAD.R1).run([0.4, 37.8], 7, 0.1);
    if (r2) a.R2 = plan(LEAD.R2).run([-19.9, 20.2], 7, 0.15);
    if (r3) a.R3 = plan(LEAD.R3).run([-0.9, -0.2], 6.8, 0.1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.3, 0.3);
    const rs = ['1B', r2 && '2B', r3 && '3B'].filter(Boolean);
    const sitD = `${o.outs || '무사'} ${rs.length === 3 ? '만루' : rs.map((b) => b[0]).join('·') + '루'}, 우타자. 병살 위치입니다.${r3 ? ' 3루 주자의 득점은 내주고 아웃 두 개를 잡습니다.' : ''}`;
    const endD = o.end || '참고: 유격수가 앞으로 달려 나오며 잡으면, 2루수는 오른발로 2루를 밟고 마운드 쪽으로 나오며 던집니다.';
    return finish({
      backs,
      actors: a, runners: Object.assign({ R1: '주자' }, r2 && { R2: '주자' }, r3 && { R3: '주자' }, { BR: '타자' }), T1: th2.t1 + 2.4,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('SS', tF, tR), th1, held('2B', th1.t1, tP), th2, held('1B', th2.t1)],
      roles: { SS: 'field', '2B': 'cover', '1B': 'cover', RF: 'back', CF: 'back', LF: 'back', P: 'hold', C: 'hold', '3B': 'cover' },
      say: [],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: sitD, lines: { '2B': '병살 위치: 2루 쪽, 조금 앞에 섭니다.', SS: '병살 위치: 2루 쪽, 조금 앞에 섭니다.', '1B': r2 ? '1루 주자 뒤쪽에 섭니다.' : '1루 베이스에 붙어 견제에 대비합니다.' } },
        { t: 0, name: '타격: 유격수 땅볼', focus: ['ball', 'SS', '2B'], body: '유격수 기본 위치로 땅볼이 갑니다.', lines: { SS: '기본 위치에서 포구를 준비합니다.', '2B': '2루 베이스로 출발합니다.' } },
        { t: tF, name: '포구 → 2루', focus: ['SS', '2B', 'R1', 'ball'], body: '2루까지 5m가 넘으면 송구, 5m 이내면 언더 토스입니다. 여기서는 5m가 넘어 송구합니다.', lines: { SS: '2루수 가슴 높이로 송구합니다.', '2B': '왼발로 2루를 밟고 받습니다.', CF: '유격수 뒤쪽으로 타구 백업을 갑니다.', LF: '3루 백업을 갑니다.' } },
        { t: th1.t1, name: '피벗 → 1루', focus: ['2B', 'R1', '1B', 'ball'], body: '유격수가 기본 위치에서 잡았으므로, 2루수는 우익수 쪽으로 빠지며 던져 슬라이딩을 피합니다.', lines: { '2B': '우익수 쪽으로 빠지며 1루로 송구합니다.', '1B': '베이스를 밟고 받습니다.', RF: '1루 뒤로 백업을 갑니다.' } },
        { t: th2.t1, name: '1루 승부', focus: ['1B', 'BR', 'CF', 'ball'], body: '병살이 만들어지면 중견수는 1루에서 2루로 다시 던질 때를 대비해 2루 뒤 1루 쪽으로 옮깁니다.', lines: { CF: '2루 뒤 1루 쪽으로 옮겨 백업합니다.', P: '빈 베이스가 있는지 확인합니다.' } },
        { t: th2.t1 + 1.2, name: '정리', focus: 'all', body: endD, lines: {} }
      ],
      tasks: { SS: ['포구', '2루로 송구 (5m 이내면 언더 토스)'], '2B': ['왼발로 2루 밟고 받기', '우익수 쪽으로 빠지며 1루 송구'], '1B': ['1루 베이스 커버'], RF: ['1루 송구(2루→1루) 연장선 백업'], CF: ['2루 송구(유격수→2루) 연장선 백업', '2루 포구 뒤 1루→2루 연장선 백업'], LF: ['유격수 타구 백업', '2루 포구 뒤 1루→3루 연장선 백업'], P: ['정위치, 빈 베이스 확인'], C: ['홈 지킴 (주자 있음)'], '3B': ['3루 커버'] },
      checks: { ready: [{ who: '2B', pt: rcv, t: th1.t1, label: '2루 피벗 위치' }] }
    });
  }

  // ===== 목록 =====
  const CATALOG = [
    { no: 1, id: 's1', stage: '기초', title: '주자 없음 유격수 땅볼: 1루 송구와 백업', outs: '무사·1사', runners: [], type: 'grounder', hit: '유격수 땅볼', build: s1 },
    { no: 2, id: 's2', stage: '기초', title: '주자 없음 1루수 땅볼: 투수 1루 커버', outs: '무사·1사', runners: [], type: 'grounder', hit: '1루수 땅볼', build: s2 },
    { no: 3, id: 's3', stage: '단타 중계', title: '주자 1루 좌전 안타: 3루 승부', outs: '무사·1사', runners: ['1B'], type: 'single', dir: 'L', family: 'single1', hit: '좌전 안타', build: () => single1('L') },
    { no: 4, id: 's4', stage: '단타 중계', title: '주자 1루 중전 안타: 3루 승부', outs: '무사·1사', runners: ['1B'], type: 'single', dir: 'C', family: 'single1', hit: '중전 안타', build: () => single1('C') },
    { no: 5, id: 's5', stage: '단타 중계', title: '주자 1루 우전 안타: 3루 승부', outs: '무사·1사', runners: ['1B'], type: 'single', dir: 'R', family: 'single1', hit: '우전 안타', build: () => single1('R') },
    { no: 6, id: 's6', stage: '단타 중계', title: '주자 2루 좌전 안타: 홈 승부', outs: '무사·1사', runners: ['2B'], type: 'single', dir: 'L', family: 'single2', hit: '좌전 안타', build: () => single2('L') },
    { no: 7, id: 's7', stage: '단타 중계', title: '주자 2루 중전 안타: 홈 승부', outs: '무사·1사', runners: ['2B'], type: 'single', dir: 'C', family: 'single2', hit: '중전 안타', build: () => single2('C') },
    { no: 8, id: 's8', stage: '단타 중계', title: '주자 2루 우전 안타: 홈 승부', outs: '무사·1사', runners: ['2B'], type: 'single', dir: 'R', family: 'single2', hit: '우전 안타', build: () => single2('R') },
    { no: 9, id: 's9', stage: '장타', title: '주자 1루 좌중간 장타: 이중 중계', outs: '무사·1사', runners: ['1B'], type: 'gap', dir: 'LC', family: 'gap1', hit: '좌중간 장타', variants: [['main', '주자 1루'], ['none', '주자 없음 · 완전히 빠짐'], ['cut', '주자 없음 · 외야수가 끊음']], build: (v) => gap1('LC', v) },
    { no: 10, id: 's10', stage: '장타', title: '주자 1루 우중간 장타: 이중 중계', outs: '무사·1사', runners: ['1B'], type: 'gap', dir: 'RC', family: 'gap1', hit: '우중간 장타', variants: [['main', '주자 1루'], ['none', '주자 없음 · 완전히 빠짐'], ['cut', '주자 없음 · 외야수가 끊음']], build: (v) => gap1('RC', v) },
    { no: 11, id: 's11', stage: '작전 대응', title: '무사 1루 희생번트', outs: '무사', runners: ['1B'], type: 'bunt', hit: '3루 쪽 번트', build: s11 },
    { no: 12, id: 's12', stage: '작전 대응', title: '주자 1루 2루 도루', outs: '무사·1사', runners: ['1B'], type: 'steal', hit: '도루', build: s12 },
    { no: 13, id: 's13', stage: '작전 대응', title: '주자 1·3루 더블스틸', outs: '무사·1사', runners: ['1B', '3B'], type: 'steal', hit: '더블스틸', variants: DS_VARIANTS, build: (v) => s13(v || 'direct') },
    { no: 14, id: 's14', stage: '작전 대응', title: '주자 1루 견제 후 1·2루 간 협공', outs: '무사·1사', runners: ['1B'], type: 'steal', hit: '견제 후 협공', build: s14 },
    { no: 15, id: 's15', stage: '내야', title: '무사 1루 병살 (6-4-3)', outs: '무사', runners: ['1B'], type: 'grounder', hit: '유격수 땅볼', build: s15 }
  ];
  const STAGES = ['기초', '단타 중계', '장타', '작전 대응', '내야'];
  const cache = {};
  function get(id, v) {
    const c = CATALOG.find((x) => x.id === id); if (!c) return null;
    const key = id + ':' + (v || '');
    if (!cache[key]) { const sc = c.build(v); sc.meta = c; sc.variant = v || (c.variants ? c.variants[0][0] : null); cache[key] = sc; }
    return cache[key];
  }
  Object.assign(BTM, { CATALOG, STAGES, getScenario: get, dirKo });
  BTM._b = { cutAt, bk, bkRun, base, finish, ofName, dirKo, nearKey, outsKo, runKo, leadOf, scoreR3, single1, single2, gap1, s1, s2, s11, s12, s15 };
})();
