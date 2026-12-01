/* 야구 전술 교본 — 번트·도루 확장, 전체 목록 */
(function () {
  const BTM = window.BTM;
  const { B, GL, DEF, DP, HOLD1B, LEAD, POS, POS_KO, D, along, beyond, plan, pitch, ground, held, throwTo } = BTM;
  const { base, finish, single1, single2, gap1, s15 } = BTM._b;
  const M = BTM._m;
  const old = {};
  for (const c of BTM.CATALOG) old[c.id] = c;

  // ===== 주자 없음 기습번트 =====
  function bu0() {
    const a = base({ '3B': [-19.6, 23.6], '1B': [20.4, 23.4] });
    const bunt = [-8.6, 10.2], fpt = [-8.4, 10.6], tF = 2.55, tR = tF + 0.3;
    a['3B'].run(fpt, 7.2, 0.05).to(along(fpt, GL['1B'], 0.8), tR, tR + 0.35);
    a.P.to([0, 16.9], -0.45, 0.1).run([-4.2, 13.4], 5.5, 0.15);
    a.C.run([-0.6, 2.8], 4, 0.15);
    a['1B'].run([18.4, 21.4], 5, 0.1).to(GL['1B'], 0.9, 1.6);
    a['2B'].run([22.6, 24.4], 6.5, 0.25);
    a.SS.run([-18.6, 21.2], 6.8, 0.15);
    a.LF.run([-29, 28], 7, 0.3); a.CF.run([-1, 54], 7, 0.3); a.RF.run([30, 24], 7, 0.3);
    const th = throwTo(fpt, GL['1B'], tR, 27, { apex: 1.0 });
    a.BR = plan(LEAD.BR).run([23, 23], 6.5, 0.2);
    const tasks = { '3B': ['대시해 맨손 또는 글러브로 포구', '달리며 1루 송구'], P: ['정면으로 나가다 3루수 콜에 멈춤'], C: ['송구 방향 콜 ("1루!")'], '1B': ['1루 커버'], '2B': ['1루 뒤 백업'], SS: ['비어 있는 3루 커버'], LF: ['3루 뒤 백업'], CF: ['2루 쪽 이동'], RF: ['1루 뒤 백업'] };
    const roles = { '3B': 'field', P: 'hold', C: 'hold', '1B': 'cover', '2B': 'back', SS: 'cover', LF: 'back', CF: 'back', RF: 'back' };
    return finish({
      actors: a, runners: { BR: '타자' }, T1: th.t1 + 2.3,
      ball: [pitch(), ground([-0.4, 1.0], bunt, 0.02, 1.9, { hop: 0.2, n: 2, ex: 1.3 }), { k: 'throw', t0: 1.9, t1: tF, a: bunt, b: fpt, h0: 0.08, h1: 0.1, apex: 0 }, held('3B', tF, tR), th, held('1B', th.t1)],
      roles, say: [{ who: '3B', t0: 1.4, t1: 2.4, text: '내 거!' }, { who: 'C', t0: 2.3, t1: 3.2, text: '1루! 1루!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '주자 없음, 발 빠른 타자. 3루수는 기습번트를 생각해 정위치보다 앞에 섭니다.', lines: { '3B': '기습번트에 대비해 앞에 섭니다.' } },
        { t: 0, name: '기습번트: 3루 쪽', focus: ['ball', '3B', 'P', 'C'], body: '3루 선상으로 번트가 굴러갑니다. 가장 먼저 닿는 3루수가 대시합니다.', lines: { '3B': '공 쪽으로 전력 대시합니다.', P: '정면으로 나갑니다.', '1B': '1루로 돌아갑니다.' } },
        { t: 0.5, name: '빈 베이스 채우기', focus: ['SS', '2B', '1B', 'RF'], body: '3루수가 나가면 3루가 빕니다. 유격수가 3루를, 2루수와 우익수가 1루 뒤를 맡습니다.', lines: { SS: '비어 있는 3루로 갑니다.', '2B': '1루 뒤로 백업을 갑니다.', RF: '1루 뒤로 백업을 갑니다.' } },
        { t: 1.4, name: '처리자 콜', focus: ['3B', 'P', 'ball'], body: '잡는 사람이 "내 거!"를 외치면 다른 사람은 멈춥니다.', lines: { '3B': '"내 거!"를 외칩니다.', P: '멈추고 길을 비킵니다.' } },
        { t: tF, name: '포구 → 달리며 송구', focus: ['3B', '1B', 'BR', 'ball'], body: '멈춘 공은 맨손으로 집어 달리던 방향 그대로 던집니다. 굴러가는 공은 글러브로 잡습니다.', lines: { '3B': '달리던 힘 그대로 1루로 송구합니다.', C: '"1루!"를 외칩니다.' } },
        { t: th.t1, name: '1루 승부', focus: ['1B', 'BR', '2B', 'ball'], body: '송구와 타자주자가 1루에서 만납니다.', lines: { '2B': '빠지는 공에 대비합니다.' } },
        { t: th.t1 + 0.45, name: '다음 플레이', focus: ['2B', 'RF', 'SS', 'BR'], body: '다음 플레이: 송구가 빠지면 1루 뒤의 2루수·우익수가 바로 잡아 타자주자를 1루에 묶고, 3루를 채운 유격수는 타자주자가 3루까지 노리는지 봅니다.', lines: { '2B': '빠진 공을 잡아 2루 쪽으로 던질 준비를 합니다.', SS: '3루에서 타자주자를 봅니다.' } },
        { t: th.t1 + 1.4, name: '정리', focus: 'all', body: '핵심: 기습번트는 3루수 대시가 먼저. 투수나 포수가 더 가까우면 그 사람이 잡고, 3루가 비면 유격수가 채웁니다.', lines: {} }
      ],
      tasks, checks: { ready: [{ who: '1B', pt: GL['1B'], t: th.t1, label: '1루 커버' }] }
    });
  }

  // ===== 무사 2루 희생번트: 1루수 대시 =====
  function bu2() {
    const a = base({ '1B': [18.2, 21.6], '3B': [-19.4, 22.8], SS: [-5.8, 36.2], '2B': [6.5, 35.5] });
    const bunt = [7.8, 10.6], fpt = [7.5, 11.0], tF = 2.0, tR = tF + 0.45;
    a['1B'].run(fpt, 6.6, -0.35).to(along(fpt, GL['1B'], 0.8), tR, tR + 0.35);
    a['2B'].run([19.2, 20.0], 7.2, -0.2);
    a['3B'].to([-19.8, 23.4], -0.4, 0.2).to([-18.8, 21.0], 0.6, 1.3);
    a.SS.run([-0.8, 38.0], 5, -0.2);
    a.P.to([0, 16.9], -0.45, 0.1).run([-5.2, 11.8], 6, 0.1);
    a.C.run([0.6, 2.8], 4, 0.1);
    a.RF.run([29, 24], 7.2, 0.1); a.CF.run([1, 53], 7, 0.2); a.LF.run([-29, 27], 7, 0.2);
    const th = throwTo(fpt, [19.2, 20.0], tR, 22, { apex: 0.8 });
    a.R2 = plan(LEAD.R2).run([-19.9, 20.2], 7, 0.1);
    a.BR = plan(LEAD.BR).run([22.5, 22.5], 6.3, 0.3);
    const tasks = { '1B': ['투구와 함께 대시해 포구', '3루가 늦으면 1루 송구'], '2B': ['1루 커버'], '3B': ['3루 베이스 지킴'], P: ['3루 쪽 번트 맡기'], C: ['송구 방향 콜'], SS: ['2루 주자 견제 후 2루 커버'], RF: ['1루 뒤 백업'], CF: ['2루 뒤 백업'], LF: ['3루 뒤 백업'] };
    const roles = { '1B': 'field', '2B': 'cover', '3B': 'cover', P: 'hold', C: 'hold', SS: 'cover', RF: 'back', CF: 'back', LF: 'back' };
    return finish({
      actors: a, runners: { R2: '주자', BR: '타자' }, T1: th.t1 + 2.2,
      ball: [pitch(), ground([0.4, 1.2], bunt, 0.02, 1.7, { hop: 0.25, n: 2, ex: 1.3 }), { k: 'throw', t0: 1.7, t1: tF, a: bunt, b: fpt, h0: 0.08, h1: 0.1, apex: 0 }, held('1B', tF, tR), th, held('2B', th.t1)],
      roles, say: [{ who: '1B', t0: 1.1, t1: 2.0, text: '내 거!' }, { who: 'C', t0: 2.0, t1: 2.9, text: '1루! 1루!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사 2루, 번트 경계. 3루수가 베이스를 비우면 2루 주자가 3루를 쉽게 얻으므로, 3루수는 3루를 지키고 1루수와 투수가 번트를 맡습니다.', lines: { '3B': '3루 가까이에 섭니다.', '1B': '평소보다 앞에 섭니다.', SS: '2루 주자 리드를 줄이도록 붙어 섭니다.' } },
        { t: -0.45, name: '투구와 동시에 대시', focus: ['1B', '2B', 'P', 'SS'], body: '1루수는 투구와 함께 홈 쪽으로 대시하고, 2루수는 1루로 갑니다.', lines: { '1B': '투구와 함께 대시합니다.', '2B': '1루 커버로 출발합니다.', SS: '주자를 견제한 뒤 2루로 갑니다.' } },
        { t: 0, name: '번트: 1루 쪽', focus: ['ball', '1B', 'P', 'C'], body: '1루 쪽으로 번트가 굴러갑니다. 3루 쪽 번트였다면 투수가 맡습니다.', lines: { '1B': '공 쪽으로 계속 달립니다.', P: '3루 쪽 번트에 대비해 그쪽으로 나갑니다.', '3B': '3루 베이스로 돌아갑니다.' } },
        { t: tF, name: '포구 → 3루냐 1루냐', focus: ['1B', 'C', 'R2', 'ball'], body: '포수가 주자를 보고 송구 베이스를 정해 줍니다. 3루가 늦으면 확실한 1루입니다.', lines: { C: '3루가 되면 "3루!", 늦으면 "1루!"를 외칩니다.', '1B': '포수 콜대로 던집니다.' } },
        { t: th.t1, name: '1루 아웃', focus: ['2B', 'BR', 'RF', 'ball'], body: '1루 커버에 들어간 2루수가 받아 아웃을 잡습니다.', lines: { '2B': '1루 베이스를 밟고 받습니다.', RF: '빠지는 공에 대비합니다.' } },
        { t: th.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 주자 2루 번트는 3루수가 3루를 지키고, 1루수·투수가 대시합니다. 2루수는 1루 커버.', lines: {} }
      ],
      tasks, checks: { ready: [{ who: '2B', pt: [19.2, 20.0], t: th.t1, label: '1루 커버' }, { who: '3B', pt: [-18.8, 21.0], t: th.t1, label: '3루 지킴' }] }
    });
  }

  // ===== 투수 처리 번트: 무사 2루(3루 태그 / 1루) · 무사 1·2루 100% 작전(3루 포스→1루 / 1루→3루 대비) =====
  function buntP(r1, mode) {
    const a = base(r1 ? { '1B': [18.2, 21.6], '3B': [-18.8, 22.6], SS: [-4.8, 36.0], '2B': [6.0, 35.0], CF: [-2, 70] } : { '1B': [18.2, 21.6], '3B': [-19.4, 22.8], SS: [-5.8, 36.2], '2B': [6.5, 35.5] });
    const to3 = mode === '3';
    const bunt = to3 ? [-5.6, 10.2] : [-6.4, 12.2], fpt = to3 ? [-5.4, 10.8] : [-6.2, 12.8];
    const tStop = to3 ? 1.7 : 2.05, tF = to3 ? 1.95 : 2.3, tR = tF + 0.35;
    const c3who = r1 ? 'SS' : '3B', c3 = r1 ? GL['3B'] : [-18.8, 21.0], b1 = [19.2, 20.0];
    if (r1) {
      a['3B'].run([-12.6, 14.6], 6.8, -0.4);
      a['1B'].run([9.0, 9.8], 6.6, -0.4);
      a.SS.run(c3, 7.4, -0.55);
      a['2B'].run(b1, 7, -0.45);
      a.CF.run([0.4, 39.4], 7.5, -0.3);
      a.LF.run([-30, 23], 7, 0.1); a.RF.run([30, 24], 7, 0.2);
    } else {
      a['1B'].run([9.0, 9.8], 6.6, -0.35);
      a['2B'].run(b1, 7.2, -0.2);
      a['3B'].to([-19.8, 23.4], -0.4, 0.2).to(c3, 0.6, 1.3);
      a.SS.run([-0.8, 38.0], 5, -0.2);
      a.RF.run([29, 24], 7.2, 0.1); a.CF.run([1, 53], 7, 0.2); a.LF.run([-30, 23], 7, 0.2);
    }
    a.C.run([-0.4, 2.6], 4, 0.15);
    const first = to3 ? c3 : b1;
    a.P.to([0, 16.9], -0.45, 0.1).run(fpt, 6, 0.05).to(along(fpt, first, 0.8), tR, tR + 0.35);
    const th1 = throwTo(fpt, first, tR, 24, { apex: 0.8 });
    let th2 = null, rc2 = null;
    if (to3) {
      if (r1) {
        a.SS.to([-18.6, 21.0], th1.t1, th1.t1 + 0.2);
        th2 = throwTo([-18.6, 21.0], b1, th1.t1 + 0.4, 28, { apex: 1.2 }); rc2 = '2B';
        a.R2 = plan(LEAD.R2).run([-19.9, 20.4], 7, 0.15);
      } else {
        a['3B'].to([-18.7, 20.6], th1.t1, th1.t1 + 0.2);
        a.R2 = plan(LEAD.R2).run([-19.0, 19.9], 7, 0.1);
      }
    } else {
      const turn = [-15.6, 15.2];
      a.R2 = plan(LEAD.R2).run([-19.6, 19.6], 7, r1 ? 0.15 : -0.2).run(turn, 6, 0).run([-19.7, 19.9], 5, th1.t1 + 0.15);
      th2 = throwTo(b1, c3, th1.t1 + 0.45, 28, { apex: 1.2 }); rc2 = c3who;
      a['2B'].to(along(b1, c3, 0.6), th1.t1 + 0.1, th1.t1 + 0.45);
    }
    if (r1) a.R1 = plan(LEAD.R1).run([0.6, 39.0], 7, 0.15);
    a.BR = plan(LEAD.BR).run([22.5, 22.5], 6.0, 0.3);
    const ball = [pitch(), ground([-0.4, 1.2], bunt, 0.02, tStop, { hop: 0.25, n: 2, ex: 1.3 }), { k: 'throw', t0: tStop, t1: tF, a: bunt, b: fpt, h0: 0.08, h1: 0.1, apex: 0 }, held('P', tF, tR), th1, held(to3 ? c3who : '2B', th1.t1, th2 ? th2.t0 : 99)];
    if (th2) ball.push(th2, held(rc2, th2.t1));
    const T1 = (th2 ? th2.t1 : th1.t1) + 2.0;
    const sit = r1 ? '무사 1·2루, 번트가 확실한 장면(100% 작전).' : '무사 2루, 번트 경계. 3루수는 3루를 지킵니다.';
    const tasks = r1
      ? { P: ['3루 쪽 번트 포구', to3 ? '3루 송구' : '1루 송구'], SS: ['투구와 함께 3루 커버', to3 ? '3루 밟고 1루로 송구' : '3루에서 송구 받기'], '3B': ['투구와 함께 대시'], '1B': ['투구와 함께 대시'], '2B': ['1루 커버', to3 ? '받고 바로 3루 확인' : '포스아웃 후 3루 송구'], CF: ['비어 있는 2루 커버'], C: [to3 ? '송구 방향 콜 ("3루!")' : '송구 방향 콜 ("1루!")'], LF: ['3루 뒤 백업'], RF: ['1루 뒤 백업'] }
      : { P: ['3루 쪽 번트 포구', to3 ? '3루 송구' : '1루 송구'], '3B': ['3루 지킴', to3 ? '태그' : '송구 받아 주자 확인'], '1B': ['투구와 함께 대시'], '2B': ['1루 커버', to3 ? '1루 지킴' : '포스아웃 후 3루 송구'], SS: ['2루 주자 견제 후 2루 커버'], C: [to3 ? '송구 방향 콜 ("3루!")' : '송구 방향 콜 ("1루!")'], RF: ['1루 뒤 백업'], CF: ['2루 뒤 백업'], LF: ['3루 뒤 백업'] };
    const roles = r1
      ? { P: 'field', SS: 'cover', '3B': 'hold', '1B': 'hold', '2B': 'cover', CF: 'cover', C: 'hold', LF: 'back', RF: 'back' }
      : { P: 'field', '3B': 'cover', '1B': 'hold', '2B': 'cover', SS: 'cover', C: 'hold', RF: 'back', CF: 'back', LF: 'back' };
    const beats = [
      { t: -1.4, name: r1 ? '상황 확인: 100% 작전' : '상황 확인', focus: 'infield', body: sit + (r1 ? ' 앞 주자를 3루에서 잡기 위해 내야 전체가 투구와 함께 한 칸씩 돕니다.' : ''), lines: r1 ? { SS: '2루 주자에게 붙어 섭니다.', '3B': '앞에 섭니다.', '1B': '앞에 섭니다.' } : { '3B': '3루 가까이에 섭니다.', SS: '2루 주자에게 붙어 섭니다.' } },
      { t: -0.5, name: '투구와 동시에 출발', focus: r1 ? ['SS', '3B', '1B', '2B', 'CF'] : ['1B', '2B', '3B', 'SS'], body: r1 ? '3루수·1루수는 대시, 유격수는 3루, 2루수는 1루, 중견수는 2루로 들어옵니다.' : '1루수는 대시, 2루수는 1루 커버, 3루수는 3루로 돌아갑니다.', lines: r1 ? { SS: '3루로 달립니다.', '2B': '1루로 달립니다.', CF: '비는 2루로 들어옵니다.' } : { '1B': '홈 쪽으로 대시합니다.', '2B': '1루 커버로 출발합니다.', '3B': '3루 베이스로 돌아갑니다.' } },
      { t: 0, name: '번트: 3루 쪽', focus: ['ball', 'P', 'C'], body: '3루 쪽으로 번트가 굴러갑니다. 투수가 처리합니다.', lines: { P: '투구 후 3루 쪽으로 나가 공을 잡으러 갑니다.' } },
      { t: tF, name: to3 ? '포수 콜: "3루!"' : '포수 콜: "1루!"', focus: ['P', 'C', 'R2', 'ball'], body: to3 ? '3루 승부가 되니 포수가 "3루!"를 외칩니다.' : '2루 주자 스타트가 좋아 3루가 늦습니다. 포수가 "1루!"를 외쳐 아웃 하나를 확실히 올립니다.', lines: { C: to3 ? '"3루! 3루!"를 외칩니다.' : '"1루! 1루!"를 외칩니다.', P: to3 ? '3루로 송구합니다.' : '1루로 송구합니다.' } },
      { t: th1.t1, name: to3 ? (r1 ? '3루 포스아웃' : '3루 태그') : '1루 포스아웃', focus: to3 ? [c3who, 'R2', 'LF', 'ball'] : ['2B', 'BR', 'R2', 'ball'], body: to3 ? (r1 ? '3루를 밟은 유격수가 받아 앞 주자를 잡습니다(포스).' : '1루가 비어 있어 2루 주자는 포스가 아닙니다. 3루수가 태그해야 합니다.') : '1루에서 아웃을 잡은 뒤에는 무조건 3루를 봅니다. 앞 주자가 크게 돌았으면 바로 3루로 던집니다.', lines: to3 ? (r1 ? { SS: '3루를 밟고 받습니다.' } : { '3B': '받아서 슬라이딩 쪽으로 태그합니다.' }) : { '2B': '포스아웃 후 바로 3루를 보고 송구합니다.', [c3who]: '3루에서 송구를 받을 준비를 합니다.' } }
    ];
    if (th2) beats.push({ t: th2.t1, name: to3 ? '1루까지 병살' : '3루 송구', focus: to3 ? ['2B', 'BR', 'RF', 'ball'] : [c3who, 'R2', 'LF', 'ball'], body: to3 ? '유격수는 3루를 밟은 뒤 1루로 던져 병살을 노립니다. 1루를 받은 2루수는 바로 3루 쪽을 봅니다.' : '주자가 돌아가도 이 송구로 더 이상의 진루를 막습니다.', lines: to3 ? { '2B': '1루를 밟고 받은 뒤 바로 3루 쪽을 봅니다.' } : { [c3who]: '3루에서 받아 주자를 묶습니다.' } });
    beats.push({ t: T1 - 0.9, name: '정리', focus: 'all', body: r1 ? '핵심: 100% 작전은 투구와 함께 모두가 한 칸씩 돕니다. 3루가 되면 3루, 늦으면 1루. 1루에서 잡으면 무조건 3루를 신경 씁니다.' : '핵심: 투수가 번트를 잡으면 포수 콜에 따라 3루 태그 또는 1루. 1루에서 잡으면 무조건 3루를 신경 씁니다.', lines: {} });
    M.fill(tasks, roles);
    return finish({
      actors: a, runners: r1 ? { R1: '주자', R2: '주자', BR: '타자' } : { R2: '주자', BR: '타자' }, T0: -1.2, T1,
      ball, roles, say: [{ who: 'P', t0: 1.2, t1: 2.0, text: '내 거!' }, { who: 'C', t0: tF - 0.1, t1: tF + 0.8, text: to3 ? '3루! 3루!' : '1루! 1루!' }],
      beats, tasks,
      checks: { ready: [{ who: c3who, pt: c3, t: to3 ? th1.t1 : th2.t1, label: '3루 커버' }, { who: '2B', pt: b1, t: th1.t1 + (to3 && !r1 ? 0.5 : 0), label: '1루 커버' }] }
    });
  }

  const P100 = '100% 작전: 희생번트의 목적(주자 진루)을 완전히 지우는 작전입니다. 결과와 상관없이 무조건 앞 주자를 잡으러 던지고, 늦으면 바로 1루로 던집니다.';
  const P50 = '50% 작전: 상황에 맞는 플레이입니다. 앞 주자를 잡을 수 있으면 앞 주자, 아니면 포수 콜이나 직접 판단으로 확실한 아웃 하나를 잡고 다음 진루를 막습니다.';
  // ===== 번트 작전: 100%(앞 주자 승부) · 50%(상황 판단, 1루 아웃) + 다음 플레이 =====
  // rs: '1' 주자 1루, '2' 주자 2루, '12' 주자 1·2루 / pl: '100' | '50' / res: 'out' | 'safe' (100%) / fl: 'P' | '1B' / call: '3' | '1' (50%·주자 2루)
  function buntX(o) {
    const { rs, pl } = o, is100 = pl === '100', res = o.res || 'out', fl = is100 ? 'P' : o.fl || '1B', call = is100 ? (rs === '1' ? '2' : '3') : o.call || '1';
    const both = is100 && res === 'all';
    const r1 = rs !== '2', r2 = rs !== '1', safe = is100 && (res === 'safe' || both), late = safe || (!is100 && fl === 'P' && call === '1');
    const c3 = GL['3B'], c2 = [-0.2, 38.5], b1 = [19.2, 20.0];
    const start = rs === '1' ? { '1B': HOLD1B, '3B': [-18.8, 23.0], '2B': [6.5, 36], SS: DP.SS }
      : rs === '2' ? { '1B': [18.2, 21.6], '3B': [-19.4, 22.8], SS: [-5.8, 36.2], '2B': [6.5, 35.5], CF: [-2, 70] }
      : { '1B': [18.2, 21.6], '3B': [-18.8, 22.6], SS: [-4.8, 36.0], '2B': [6.0, 35.0], CF: [-2, 70] };
    const a = base(start);
    const tgtBase = is100 ? (rs === '1' ? '2B' : '3B') : call === '3' ? '3B' : '1B';
    const rcv1 = is100 ? 'SS' : call === '3' ? '3B' : '2B';
    const p1 = tgtBase === '2B' ? c2 : tgtBase === '3B' ? c3 : b1;
    // 공
    const byP = fl === 'P';
    const bunt = byP ? [-5.6, 10.2] : [7.8, 10.6], fpt = byP ? [-5.4, 10.8] : [7.5, 11.0];
    const tStop = late ? 1.9 : 1.7, tF = late ? 2.1 : byP ? 1.95 : 2.0, tR = tF + 0.3;
    // 투구와 동시에
    if (is100) {
      a['1B'].run([8.6, 10.2], 6.6, -0.4);
      a['3B'].run([-11.6, 12.6], 6.8, -0.4);
      a.SS.run(rs === '1' ? c2 : c3, rs === '1' ? 6.8 : 7.4, -0.55);
      a['2B'].run(b1, 7, -0.45);
      if (r2) a.CF.run([0.6, 39.8], 7.5, -0.3); else a.CF.run([0, 52], 7, -0.2);
    } else {
      if (fl === '1B') a['1B'].run(fpt, 6.2, -0.35); else a['1B'].run([11.5, 13.0], 5.5, -0.35);
      if (rs === '2') a['3B'].to([-19.8, 23.4], -0.4, 0.2).to([-18.8, 21.0], 0.6, 1.3);
      else a['3B'].run([-14.6, 16.6], 5.5, -0.35);
      if (rs === '1') a.SS.run(c2, 6, -0.4); else a.SS.run([-0.8, 38.0], 5, -0.1);
      a['2B'].run(b1, 7, -0.3);
      a.CF.run([1, 53], 7, -0.2);
    }
    a.LF.run([-30, 23], 7, 0.1); a.RF.run([30, 24], 7.2, 0.1);
    a.C.run([-0.4, 2.6], 4, 0.15).to([0, 0.6], tR + 0.4, tR + 1.0);
    // 처리자
    const pDone = tR + 0.6;
    if (byP) a.P.to([0, 16.9], -0.45, 0.1).run(fpt, 6, 0.05).to(along(fpt, p1, 0.8), tR, tR + 0.35);
    else a.P.to([0, 16.9], -0.45, 0.1).run([1.5, 12.8], 5, 0.1);
    const pBack = r2 ? [-2.0, -6.6] : [-23.5, 15.5];
    if (r2) a.P.run([-4.6, 3.2], 6, pDone).run(pBack, 6, 0); else a.P.run(pBack, 6, pDone);
    if (fl === '1B') a['1B'].to(along(fpt, b1, 0.8), tR, tR + 0.35);
    const th1 = throwTo(fpt, p1, tR, 24, { apex: 0.8 });
    let th2 = null;
    if (is100 && (rs !== '2' || safe)) {
      const from = rs === '1' ? [0.2, 38.3] : [-18.6, 21.0];
      a.SS.to(from, th1.t1, th1.t1 + 0.15);
      th2 = throwTo(from, b1, th1.t1 + (both ? 0.4 : 0.2), 30, { apex: 1.1 });
    }
    if (rcv1 === '3B') a['3B'].to([-18.7, 20.6], th1.t1, th1.t1 + 0.2);
    // 50%·안전: 대시했던 3루수는 3루로 복귀 (주자 1루, 1·2루)
    if (!is100 && rs !== '2') a['3B'].run([-18.9, 21.2], 6, tR + 0.2);
    if (is100 && rs === '1') a['3B'].run([-18.9, 21.2], 6.5, tR + 0.4);
    const tLast = th2 ? th2.t1 : th1.t1;
    const tN = tLast + 0.25;
    a['2B'].to(along(b1, r2 && !both ? [0, 0] : c2, 1.2), tLast + 0.15, tLast + 0.55);
    // 주자
    if (r2) {
      const arr = late ? -0.3 : is100 ? 0.15 : 0.05;
      a.R2 = plan(LEAD.R2).run(rcv1 === 'SS' || rcv1 === '3B' ? [-19.4, 19.8] : [-19.6, 19.8], late ? 7.2 : 7, arr);
      const r2Out = (is100 && !safe) || (!is100 && call === '3');
      if (!r2Out) a.R2.run([-15.4, 15.2], 5, tN).run([-19.6, 19.8], 5, tN + 0.9);
    }
    if (r1) {
      const r1Out = is100 && rs === '1' && !safe;
      a.R1 = plan(LEAD.R1).run([0.6, 38.9], r1Out ? 6.8 : 7.2, r1Out ? 0.3 : safe ? -0.2 : 0.1);
      if (!r1Out && rs === '1') a.R1.run([-4.2, 35.0], 5, tN).run([-0.6, 38.9], 5, tN + 0.9);
    }
    a.BR = both ? plan(LEAD.BR).run([19.7, 19.3], 6.4, 0.3).run([22.4, 23.2], 4, 0).run([17.2, 26.6], 4.5, tN - 0.1).run([19.7, 19.9], 4.5, tN + 0.8) : plan(LEAD.BR).run([22.5, 22.5], 5.6, 0.5);
    // 볼
    const ball = [pitch(), ground(byP ? [-0.4, 1.2] : [0.4, 1.2], bunt, 0.02, tStop, { hop: 0.25, n: 2, ex: 1.3 }), { k: 'throw', t0: tStop, t1: tF, a: bunt, b: fpt, h0: 0.08, h1: 0.1, apex: 0 }, held(fl, tF, tR), th1, held(rcv1, th1.t1, th2 ? th2.t0 : 99)];
    if (th2) ball.push(th2, held('2B', th2.t1));
    const T1 = tN + 2.4;
    const ducks = byP && tgtBase === '3B' && is100 ? [{ who: '3B', t0: tR - 0.25, t1: th1.t1 }] : [];
    // 글
    const RS = { '1': '무사 1루', '2': '무사 2루', '12': '무사 1·2루' }[rs];
    const leadKo = rs === '1' ? '1루 주자(2루)' : '2루 주자(3루)';
    const nextTxt = r2
      ? '다음 플레이: 1루를 받은 2루수는 바로 3루 주자를 봅니다. 3루로 던지는 것이 아니라 홈을 파고들지 못하게 견제하고, 뛰면 홈으로 던집니다. 투수는 홈 뒤를 받칩니다.'
      : '다음 플레이: 1루를 받은 2루수는 바로 2루 주자를 봅니다. 3루가 비었다고 뛰지 못하게 견제하고, 3루수는 3루로 돌아갑니다.';
    const sitTxt0 = is100
      ? `${RS}, 번트가 확실한 장면입니다. 100% 작전: 희생번트의 효과를 없애기 위해 공을 잡은 사람은 무조건 ${tgtBase === '2B' ? '2루' : '3루'}로 던집니다.${rs === '2' ? ' 주자 2루만 있으면 포스가 아니니 3루는 태그 플레이입니다.' : ''}`
      : `${RS}, 번트 경계. 50% 작전: 정해진 베이스 없이 포수 콜이나 직접 판단으로 확실한 아웃 하나를 잡고, 그다음 주자를 막습니다.`;
    const sitTxt = is100 ? `${RS}, 번트가 확실한 장면. ${P100}${rs === '2' ? ' 주자 2루만 있으면 포스가 아니니 3루는 태그 플레이입니다.' : ''}` : `${RS}, 번트 경계. ${P50}`;
    const beats = [
      { t: -1.4, name: is100 ? '상황 확인: 100% 작전' : '상황 확인: 50% 작전', focus: 'infield', body: sitTxt, lines: is100 ? { SS: rs === '1' ? '투구 동작이 시작되면 바로 2루로 달릴 준비를 합니다.' : '투구 동작이 시작되면 바로 3루로 달릴 준비를 합니다.', '1B': '앞에 섭니다.', '3B': '앞에 섭니다.' } : { '1B': '앞에 섭니다.', '3B': rs === '2' ? '3루 가까이에 섭니다.' : '반쯤 앞에 섭니다.' } },
      { t: -0.5, name: '투구와 동시에 출발', focus: is100 ? ['SS', '3B', '1B', '2B', 'CF'] : ['1B', '3B', '2B', 'SS'], body: is100 ? `투구 동작과 함께 1루수·3루수는 대시, 유격수는 ${rs === '1' ? '2루' : '3루'}로 최대한 빨리, 2루수는 1루${r2 ? ', 중견수는 2루' : ''}로 들어갑니다.` : `1루수는 대시, ${rs === '2' ? '3루수는 3루를 지키고' : '3루수는 반쯤 나오고'}, 2루수는 1루 커버, 유격수는 2루로 갑니다.`, lines: is100 ? { SS: `${rs === '1' ? '2루' : '3루'}로 전력으로 달립니다.`, '2B': '1루로 달립니다.', '1B': '홈 쪽으로 대시합니다.', '3B': '홈 쪽으로 대시합니다.' } : { '1B': '홈 쪽으로 대시합니다.', '2B': '1루 커버로 출발합니다.' } },
      { t: 0, name: `번트: ${byP ? '3루 쪽' : '1루 쪽'}`, focus: ['ball', fl, 'C'], body: `${byP ? '3루 쪽' : '1루 쪽'}으로 번트가 굴러갑니다. 누구든 가장 먼저 닿는 사람이 잡습니다.`, lines: { [fl]: '공으로 달려가 잡습니다.' } },
      { t: tF, name: `포수 콜: "${call === '2' ? '2루' : call === '3' ? '3루' : '1루'}!"`, focus: [fl, 'C', rcv1, 'ball'], body: is100 ? `100%이므로 결과와 상관없이 ${tgtBase === '2B' ? '2루' : '3루'}로 던집니다.${ducks.length ? ' 송구 길에 있는 3루수는 바로 엎드려 공간을 비킵니다.' : ''}` : call === '3' ? '3루 승부가 되니 포수가 "3루!"를 외칩니다.' : (late ? '2루 주자 스타트가 좋아 3루가 늦습니다. ' : '') + '포수가 "1루!"를 외쳐 확실한 아웃 하나를 올립니다.', lines: Object.assign({ C: `"${call === '2' ? '2루' : call === '3' ? '3루' : '1루'}!"를 외칩니다.`, [fl]: `${tgtBase === '2B' ? '2루' : tgtBase === '3B' ? '3루' : '1루'}로 송구합니다.` }, ducks.length ? { '3B': '송구 길에 있으니 바로 엎드립니다.' } : {}) },
      { t: th1.t1, name: tgtBase === '1B' ? '1루 아웃' : safe ? `${tgtBase === '2B' ? '2루' : '3루'} 세이프` : `${tgtBase === '2B' ? '2루' : '3루'} 아웃`, focus: [rcv1, r2 ? 'R2' : r1 ? 'R1' : 'BR', 'ball'], body: tgtBase === '1B' ? '1루 커버에 들어간 2루수가 받아 아웃을 잡습니다.' : safe ? `한발 늦어 ${leadKo}가 세이프입니다. 받은 사람은 지체 없이 1루로 던져 타자주자를 잡습니다.` : rs === '2' ? '3루수가 태그해 앞 주자를 잡습니다. 1루는 포기합니다.' : `베이스를 1루수처럼 밟고 받아 ${leadKo}를 포스아웃합니다.`, lines: { [rcv1]: tgtBase === '1B' ? '1루를 밟고 받습니다.' : safe ? '받자마자 1루로 송구합니다.' : rs === '2' ? '받아서 태그합니다.' : '베이스를 밟고 몸을 뻗어 받습니다.' } }
    ];
    if (th2) beats.push({ t: th2.t1, name: both ? '1루도 세이프' : safe ? '1루 아웃' : '1루까지 병살', focus: ['2B', 'BR', 'RF', 'ball'], body: both ? '타자주자도 세이프. 여기서 끝이 아니라 다음 플레이가 더 중요합니다.' : safe ? '앞 주자는 살렸지만 타자주자는 잡습니다.' : '여유가 있으면 1루까지 던져 병살을 노립니다.', lines: { '2B': '1루를 밟고 받습니다.', RF: '빠지는 공에 대비합니다.' } });
    const hasNext = r2 ? !((is100 && !safe) || (!is100 && call === '3')) : rs === '1' && !(is100 && !safe);
    if (both) beats.push({ t: tN, name: '다음 플레이', focus: ['C', '2B', 'BR', 'R2', 'CF'], body: '다음 플레이: 1루도 세이프면 무사 1·3루가 됩니다. 포수는 "2루!"를 외쳐 타자주자의 2루 진루를 막고, 2루수는 타자주자와 3루 주자를 함께 보며 2루 쪽으로 몸을 돌립니다. 중견수는 2루에서 송구를 기다립니다.', lines: { C: '"2루!"를 외치며 홈을 지킵니다.', '2B': '받자마자 2루 쪽으로 돌아 타자주자를 묶고, 3루 주자도 함께 봅니다.', CF: '2루에서 송구를 기다립니다.', P: '홈 뒤로 백업을 갑니다.' } });
    else if (hasNext) beats.push({ t: tN, name: '다음 플레이', focus: r2 ? ['2B', 'R2', 'C', 'P'] : ['2B', 'R1', '3B', 'SS'], body: nextTxt, lines: r2 ? { '2B': '바로 3루 주자를 보고 홈 쪽으로 한 걸음 나와 견제합니다. 뛰면 홈으로 송구합니다.', C: '홈으로 돌아가 송구를 기다립니다.', P: '홈 뒤로 백업을 갑니다.' } : { '2B': '바로 2루 주자를 보고 견제합니다.', '3B': '3루로 돌아가 베이스를 채웁니다.' } });
    else beats.push({ t: tN, name: '다음 플레이', focus: ['2B', 'C', 'BR'], body: r1 && rs === '12' ? '병살 뒤에도 남은 주자가 있으면 1루를 받은 2루수는 바로 그 주자를 봅니다.' : '앞 주자를 잡았으니, 1루에 간 타자주자가 크게 돌지 못하게 1루를 받은 2루수가 봅니다.', lines: { '2B': '남은 주자를 확인합니다.' } });
    beats.push({ t: T1 - 0.8, name: '정리', focus: 'all', body: is100 ? `핵심: 100%는 희생번트의 목적을 지우는 작전이라 결과와 상관없이 앞 주자부터. ${rs === '2' ? '3루는 태그, 1루는 포기.' : '늦으면 바로 1루로.'} 송구 길에 있는 수비수는 엎드립니다.` : '핵심: 50%는 상황에 맞는 플레이. 잡을 수 있는 아웃을 확실히 잡고, 그다음 남은 주자의 진루를 막는 것까지가 한 플레이입니다.', lines: {} });
    const nx = r2 ? '받은 뒤 3루 주자 홈 견제' : rs === '1' ? '받은 뒤 2루 주자 견제' : '받은 뒤 남은 주자 확인';
    const tasks = {
      [fl]: [`${byP ? '3루' : '1루'} 쪽 번트 처리`, `${tgtBase === '2B' ? '2루' : tgtBase === '3B' ? '3루' : '1루'} 송구`],
      C: [`송구 방향 콜 ("${call === '2' ? '2루' : call === '3' ? '3루' : '1루'}!")`, '홈으로 돌아가 다음 플레이'],
      '2B': ['1루 커버', nx],
      SS: is100 ? [`투구와 함께 ${rs === '1' ? '2루' : '3루'} 커버`, th2 ? (safe ? '받자마자 1루 송구' : '밟고 받아 1루 송구') : '태그'] : ['주자 견제 후 2루 커버'],
      CF: [is100 && r2 ? '비어 있는 2루 커버' : '2루 뒤 백업'], LF: ['3루 뒤 백업'], RF: ['1루 뒤 백업']
    };
    if (fl !== '1B') tasks['1B'] = ['투구와 함께 대시'];
    if (fl !== 'P') tasks.P = ['정면으로 나가기', r2 ? '홈 뒤 백업' : '3루 쪽 백업'];
    else if (r2) tasks.P[1] += ' → 홈 뒤 백업';
    tasks['3B'] = is100 ? (rs === '1' ? ['투구와 함께 대시', '3루로 복귀'] : ['투구와 함께 대시', '송구 길이면 엎드리기']) : rs === '2' ? ['3루 지킴', call === '3' ? '태그' : '주자 확인'] : ['반쯤 대시', '3루로 복귀'];
    const roles = { [fl]: 'field', C: 'hold', '2B': 'cover', SS: 'cover', CF: is100 && r2 ? 'cover' : 'back', LF: 'back', RF: 'back', '3B': rcv1 === '3B' ? 'cover' : 'hold', '1B': fl === '1B' ? 'field' : 'hold', P: fl === 'P' ? 'field' : 'back' };
    M.fill(tasks, roles);
    const checks = { ready: [{ who: rcv1, pt: p1, t: th1.t1, label: '송구 받는 베이스' }] };
    if (th2) checks.ready.push({ who: '2B', pt: b1, t: th2.t1, label: '1루 커버' });
    return finish({
      actors: a, runners: Object.assign({}, r1 && { R1: '주자' }, r2 && { R2: '주자' }, { BR: '타자' }), T0: -1.2, T1, ducks,
      ball, roles, say: [...(both ? [{ who: 'C', t0: tN, t1: tN + 1.0, text: '2루!' }] : []), ...ducks.map((d) => ({ who: d.who, t0: d.t0, t1: d.t1 + 0.3, text: '(엎드림)' })), { who: 'C', t0: tF - 0.1, t1: tF + 0.8, text: `${call === '2' ? '2루' : call === '3' ? '3루' : '1루'}!` }],
      beats, tasks, checks
    });
  }

  // ===== 3루 도루 (주자 2루 / 1·2루 더블스틸) =====
  function steal3(r1) {
    const a = base(r1 ? { '1B': [20.6, 23.2] } : {});
    const tag = [-18.9, 20.4], tR = 0.8;
    a.C.to([0, -0.6], -0.2, 0).to([-0.6, -0.5], 0.2, 0.75);
    a['3B'].run([-19.0, 21.0], 6.5, -0.7);
    a.SS.run([-13.5, 29.5], 6, -0.6);
    a['2B'].run([0.9, 38.0], 6, -0.6);
    const th = throwTo([-0.6, -0.4], tag, tR, 30, { apex: 0.8, h1: 0.5 });
    const cHand = [-0.6, -0.4], bLF = beyond(cHand, tag, 10), bP = beyond(bLF, [0, 0], 7);
    BTM._b.bkRun(a.LF, bLF, 7.4, -0.8, th.t1);
    a.CF.run(r1 ? [-2, 56] : [-26, 58], 7, -0.4);
    a.RF.run(r1 ? [12, 52] : [26, 48], 6.5, -0.3);
    a.P.to([0, 16.9], -0.45, 0.1).to([1.4, 16.6], 0.2, 0.6);
    if (!r1) BTM._b.bkRun(a.P, bP, 6.5, 0.9, th.t1);
    if (r1) a['1B'].run(GL['1B'], 5, -0.4);
    a['3B'].to([-18.7, 20.6], th.t1, th.t1 + 0.2);
    a.R2 = plan(LEAD.R2).run([-19.0, 19.6], 7.3, -1.0);
    if (r1) a.R1 = plan(LEAD.R1).run([0.6, 38.6], 7.3, -1.0);
    const tasks = { C: ['포구 즉시 3루 송구'], '3B': ['3루 커버', '태그'], SS: ['3루 쪽 송구 백업'], '2B': [r1 ? '2루 커버 (뒤 주자)' : '2루 커버'], LF: ['3루 송구 연장선 백업'], CF: [r1 ? '2루 뒤 백업' : '좌익수 쪽 이동'], P: r1 ? ['몸을 숙여 송구 길 비키기'] : ['몸을 숙여 송구 길 비키기', '빠지면 좌익수→홈 송구 연장선, 홈 뒤 백업'], RF: [r1 ? '2루 쪽 이동' : '2루 쪽 이동'] };
    if (r1) tasks['1B'] = ['1루 커버'];
    const roles = { C: 'field', '3B': 'cover', SS: 'back', '2B': 'cover', LF: 'back', CF: 'back', P: 'hold', RF: 'back', '1B': 'hold' };
    M.fill(tasks, roles);
    return finish({
      actors: a, runners: r1 ? { R1: '주자', R2: '주자' } : { R2: '주자' }, T0: -1.4, T1: th.t1 + 2.2,
      backs: [{ who: 'LF', a: cHand, b: tag, to: bLF, t0: tR, t1: th.t1, lvl: 1 }].concat(r1 ? [] : [{ who: 'P', a: bLF, b: [0, 0], to: bP, t0: tR, t1: th.t1, lvl: 2 }]),
      ball: [pitch(), held('C', 0, tR), th, held('3B', th.t1)],
      roles, say: [{ who: 'SS', t0: -1.0, t1: -0.1, text: '뛴다!' }, { who: '3B', t0: th.t1 + 0.1, t1: th.t1 + 1.1, text: '태그!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: r1 ? '무사·1사 주자 1·2루, 우타자. 두 주자가 함께 뛰면 앞 주자(3루)를 잡습니다.' : '무사·1사 주자 2루, 우타자. 3루수는 도루에 대비해 베이스에 너무 멀지 않게 섭니다.', lines: { SS: '2루 주자 리드를 줄이도록 견제합니다.', '3B': '3루에 들어갈 수 있는 거리에 섭니다.' } },
        { t: -1.0, name: '"뛴다!" 콜', focus: ['SS', 'R2', '3B', 'LF'], body: '2루 주자가 스타트하면 유격수와 2루수가 먼저 외칩니다.', lines: { SS: '"뛴다!"를 외치고 3루 쪽 백업으로 갑니다.', '3B': '3루 베이스로 들어갑니다.', LF: '3루 뒤로 백업을 갑니다.', '2B': '2루 베이스로 들어갑니다.' } },
        { t: 0, name: '포구 → 3루 송구', focus: ['C', 'P', '3B', 'ball', 'R2'], body: '우타자일 때 포수는 타자 앞쪽으로 한 걸음 나와 3루로 던집니다.', lines: { C: '포구 즉시 3루로 송구합니다.', P: '몸을 숙여 송구 길을 비킵니다.' } },
        { t: th.t1, name: '3루 태그', focus: ['3B', 'R2', 'LF', 'ball'], body: '3루수는 베이스 앞에서 받아 슬라이딩 쪽으로 태그합니다.', lines: { '3B': '받아서 바로 태그합니다.', LF: '빠지는 공을 잡아 추가 진루를 막습니다.' } },
        { t: th.t1 + 1.2, name: '정리', focus: 'all', body: r1 ? '핵심: 더블스틸은 앞 주자를 잡습니다. 3루가 늦으면 던지지 않는 것도 판단입니다.' : '핵심: 3루 도루는 3루수 커버, 좌익수 백업. 유격수는 3루 쪽 송구를 받칩니다.', lines: {} }
      ],
      tasks, checks: { ready: [{ who: '3B', pt: [-19.0, 21.0], t: th.t1, label: '3루 커버' }] }
    });
  }

  // ===== 전체 목록 =====
  const fam = (fid, rk, label, f, extra = {}) => ['L', 'C', 'R'].map((d) => ({ id: fid + d, stage: '단타 중계', title: `${label} ${BTM.dirKo[d]} 안타${extra.tail || ''}`, outs: '무사·1사', runners: rk, type: 'single', dir: d, family: fid, hit: BTM.dirKo[d] + ' 안타', two: true, build: (v, t) => f(d, t) }));
  const reuse = (id, over) => Object.assign({}, old[id], over);
  const S = [];
  // 기초
  S.push(reuse('s1', { stage: '기초' }));
  S.push({ id: 'g3b', stage: '기초', title: '주자 없음 3루수 땅볼: 대시와 1루 송구', outs: '무사·1사', runners: [], type: 'grounder', hit: '3루수 땅볼', build: M.g3b });
  S.push({ id: 'g2b', stage: '기초', title: '주자 없음 2루수 땅볼: 투수는 1루 쪽으로', outs: '무사·1사', runners: [], type: 'grounder', hit: '2루수 땅볼', build: M.g2b });
  S.push(reuse('s2', { stage: '기초' }));
  // 단타
  S.push(...fam('sg0', [], '주자 없음', (d, t) => M.single0(d, { two: t }), { tail: ': 2루 송구' }));
  for (const [id, d] of [['s3', 'L'], ['s4', 'C'], ['s5', 'R']]) S.push(reuse(id, { two: true, build: (v, t) => single1(d, { two: t }) }));
  S.push(...fam('sg13', ['1B', '3B'], '주자 1·3루', (d, t) => single1(d, { r3: 1, two: t }), { tail: ': 3루 승부' }));
  for (const [id, d] of [['s6', 'L'], ['s7', 'C'], ['s8', 'R']]) S.push(reuse(id, { two: true, build: (v, t) => single2(d, { two: t }) }));
  S.push(...fam('sg12', ['1B', '2B'], '주자 1·2루', (d, t) => single2(d, { r1: 1, two: t }), { tail: ': 홈 승부' }));
  S.push(...fam('sg23', ['2B', '3B'], '주자 2·3루', (d, t) => single2(d, { r3: 1, two: t }), { tail: ': 홈 승부' }));
  S.push(...fam('sg123', ['1B', '2B', '3B'], '만루', (d, t) => single2(d, { r1: 1, r3: 1, two: t }), { tail: ': 홈 승부' }));
  // 장타
  S.push({ id: 'gl1LL', stage: '장타', title: '주자 1루 좌선상 장타: 이중 중계', outs: '무사·1사', runners: ['1B'], type: 'gap', dir: 'LL', family: 'gap1', hit: '좌선상 장타', two: true, variants: [['main', '주자 1루'], ['none', '주자 없음 · 완전히 빠짐']], build: (v, t) => gap1('LL', v || 'main', { two: t }) });
  for (const [id, d] of [['s9', 'LC'], ['s10', 'RC']]) S.push(reuse(id, { two: true, build: (v, t) => gap1(d, v || 'main', { two: t }) }));
  S.push({ id: 'gl1RL', stage: '장타', title: '주자 1루 우선상 장타: 이중 중계', outs: '무사·1사', runners: ['1B'], type: 'gap', dir: 'RL', family: 'gap1', hit: '우선상 장타', two: true, variants: [['main', '주자 1루'], ['none', '주자 없음 · 완전히 빠짐']], build: (v, t) => gap1('RL', v || 'main', { two: t }) });
  const GAPS = [['gp2', ['2B'], '주자 2루', 'none', { r2: 1 }], ['gp3', ['3B'], '주자 3루', 'none', { r3: 1 }], ['gp12', ['1B', '2B'], '주자 1·2루', 'main', { r2: 1 }], ['gp13', ['1B', '3B'], '주자 1·3루', 'main', { r3: 1 }], ['gp23', ['2B', '3B'], '주자 2·3루', 'none', { r2: 1, r3: 1 }], ['gp123', ['1B', '2B', '3B'], '만루', 'main', { r2: 1, r3: 1 }]];
  for (const [fid, rk, label, v, o] of GAPS) for (const d of ['LL', 'LC', 'RC', 'RL']) S.push({ id: fid + d, stage: '장타', title: `${label} ${BTM.dirKo[d]} 장타: ${v === 'main' ? '이중 중계, 홈 승부' : '이중 중계, 타자주자 묶기'}`, outs: '무사·1사', runners: rk, type: 'gap', dir: d, family: fid, hit: BTM.dirKo[d] + ' 장타', two: true, build: (vv, t) => gap1(d, v, { ...o, two: t }) });
  // 내야 땅볼
  S.push({ id: 'gr2', stage: '내야 땅볼', title: '주자 2루 유격수 땅볼: 주자 묶고 1루', outs: '무사·1사', runners: ['2B'], type: 'grounder', hit: '유격수 땅볼', freeze: true, build: M.gr2 });
  const IN_V = [['in', '전진 수비: 홈 승부'], ['back', '정위치: 주자 묶고 1루']];
  S.push({ id: 'gr3', stage: '내야 땅볼', title: '주자 3루 유격수 땅볼: 정위치, 주자 묶고 1루', outs: '무사·1사', runners: ['3B'], type: 'grounder', hit: '유격수 땅볼', freeze: true, build: () => M.grIn(0, 'back') });
  S.push({ id: 'gr23', stage: '내야 땅볼', title: '주자 2·3루 유격수 땅볼: 정위치, 주자 묶고 1루', outs: '무사·1사', runners: ['2B', '3B'], type: 'grounder', hit: '유격수 땅볼', freeze: true, build: () => M.grIn(1, 'back') });
  S.push(reuse('s15', { stage: '내야 땅볼', title: '주자 1루 유격수 땅볼: 병살 6-4-3', outs: '무사·1사', build: () => s15() }));
  S.push({ id: 'g463', stage: '내야 땅볼', title: '주자 1루 2루수 땅볼: 병살 4-6-3', outs: '무사·1사', runners: ['1B'], type: 'grounder', hit: '2루수 땅볼', build: M.g463 });
  S.push({ id: 'g31', stage: '내야 땅볼', title: '주자 1루 1루수 땅볼: 3-6-3 · 3-6-1 · 1루 먼저 밟기', outs: '무사·1사', runners: ['1B'], type: 'grounder', hit: '1루수 땅볼', variants: [['363', '3-6-3'], ['361', '3-6-1'], ['tag', '1루 먼저 밟기']], build: (v) => M.g31(v || '363') });
  S.push({ id: 'gr12', stage: '내야 땅볼', title: '주자 1·2루 3루수 땅볼: 병살', outs: '무사·1사', runners: ['1B', '2B'], type: 'grounder', hit: '3루수 땅볼', variants: [['543', '5-4-3'], ['s3', '3루 밟고 1루']], build: (v) => (v === 's3' ? M.gr12s3() : M.gr12()) });
  S.push({ id: 'gr2b', stage: '내야 땅볼', title: '주자 2루 3루수 땅볼: 주자 묶고 1루, 유격수 3루 커버', outs: '무사·1사', runners: ['2B'], type: 'grounder', hit: '3루수 땅볼', freeze: true, build: M.gr2b });
  S.push({ id: 'gr13', stage: '내야 땅볼', title: '주자 1·3루 유격수 땅볼: 1점 주고 병살', outs: '무사·1사', runners: ['1B', '3B'], type: 'grounder', hit: '유격수 땅볼', build: () => s15({ r3: 1, outs: '무사·1사', end: '핵심: 1·3루 병살 위치에서는 3루 주자의 득점을 내주고 아웃 두 개를 잡습니다. 후반 접전처럼 1점이 승부를 가르면 전진 수비(주자 3루 장면)를 씁니다. 2사라면 가장 쉬운 아웃 하나만 확실히 잡습니다.' }) });
  S.push({ id: 'gr123', stage: '내야 땅볼', title: '만루 유격수 땅볼: 병살 위치, 1점 주고 6-4-3', outs: '무사·1사', runners: ['1B', '2B', '3B'], type: 'grounder', hit: '유격수 땅볼', build: () => s15({ r2: 1, r3: 1, outs: '무사·1사', end: '핵심: 병살 위치는 점수와 아웃 두 개를 맞바꾸는 선택입니다. 1사에서 병살이면 세 번째 아웃이 포스아웃이라 득점도 인정되지 않습니다. 1점도 줄 수 없으면 전진 수비(작전 대응)를 씁니다.' }) });
  // 작전 대응
  S.push({ id: 'bu0', stage: '작전 대응', title: '주자 없음 기습번트: 3루수 대시', outs: '무사·1사', runners: [], type: 'bunt', hit: '3루 쪽 기습번트', build: bu0 });
  const RES = [['out', '앞 주자 아웃'], ['safe', '앞 주자 세이프']];
  S.push({ id: 'bu1h', purpose: P100, stage: '작전 대응', title: '무사 1루 번트: 100% 작전 (2루 승부)', outs: '무사', runners: ['1B'], type: 'bunt', hit: '3루 쪽 번트', variants: RES, build: (v) => buntX({ rs: '1', pl: '100', res: v }) });
  S.push(reuse('s11', { purpose: P50, stage: '작전 대응', title: '무사 1루 번트: 50% 작전 (상황에 맞는 플레이)', hit: '1루 쪽 번트', build: () => buntX({ rs: '1', pl: '50' }) }));
  S.push({ id: 'bu2h', purpose: P100, stage: '작전 대응', title: '무사 2루 번트: 100% 작전 (3루 태그 승부)', outs: '무사', runners: ['2B'], type: 'bunt', hit: '3루 쪽 번트', variants: [...RES, ['all', '앞 주자·타자 모두 세이프']], build: (v) => buntX({ rs: '2', pl: '100', res: v }) });
  S.push({ id: 'bu2', purpose: P50, stage: '작전 대응', title: '무사 2루 번트: 50% 작전 (상황에 맞는 플레이)', outs: '무사', runners: ['2B'], type: 'bunt', hit: '번트', variants: [['b1', '1루수 처리 → 1루'], ['p3', '투수 처리: "3루!"'], ['p1', '투수 처리: "1루!"']], build: (v) => buntX({ rs: '2', pl: '50', fl: v === 'b1' || !v ? '1B' : 'P', call: v === 'p3' ? '3' : '1' }) });
  S.push({ id: 'bu12', purpose: P100, stage: '작전 대응', title: '무사 1·2루 번트: 100% 작전 (3루 승부)', outs: '무사', runners: ['1B', '2B'], type: 'bunt', hit: '3루 쪽 번트', variants: RES, build: (v) => buntX({ rs: '12', pl: '100', res: v }) });
  S.push({ id: 'bu12f', purpose: P50, stage: '작전 대응', title: '무사 1·2루 번트: 50% 작전 (상황에 맞는 플레이)', outs: '무사', runners: ['1B', '2B'], type: 'bunt', hit: '1루 쪽 번트', build: () => buntX({ rs: '12', pl: '50' }) });
  const I = BTM._i, D4 = [['SS', '유격수 땅볼'], ['2B', '2루수 땅볼'], ['3B', '3루수 땅볼'], ['1B', '1루수 땅볼']], D5 = [['SS', '유격수 땅볼'], ['2B', '2루수 땅볼'], ['3B', '3루수 땅볼'], ['1B', '1루수 땅볼'], ['C', '포수 앞 땅볼']];
  const PIN = '전진 수비 목적: 이 1점을 막기 위해 홈에서 승부합니다. 송구 뒤 모든 내야수가 베이스를 점령하고, 포수는 후속 주자의 진루를 억제합니다.';
  S.push({ id: 'if3', purpose: PIN, stage: '작전 대응', title: '주자 3루 전진 수비: 홈 승부', outs: '무사·1사', runners: ['3B'], type: 'ifin', hit: '내야 땅볼', variants: D4, build: (v) => I.ifIn({ rs: '3', dir: v || 'SS' }) });
  S.push({ id: 'if23', purpose: PIN, stage: '작전 대응', title: '주자 2·3루 전진 수비: 홈 승부', outs: '무사·1사', runners: ['2B', '3B'], type: 'ifin', hit: '내야 땅볼', variants: D4, build: (v) => I.ifIn({ rs: '23', dir: v || 'SS' }) });
  S.push({ id: 'if13a', purpose: '무사 전진 수비 목적: 1점도 줄 수 없는 장면이라 키스톤까지 전원 앞으로 나와 홈에서 승부합니다. 1루 주자의 무관심 도루는 그냥 보내고, 1루 주자는 진루 억제만 합니다.', stage: '작전 대응', title: '주자 1·3루 전진 수비 (무사: 내야 전원)', outs: '무사', runners: ['1B', '3B'], type: 'ifin', hit: '내야 땅볼', variants: D4, build: (v) => I.ifIn({ rs: '13', dir: v || 'SS' }) });
  S.push({ id: 'if13b', purpose: '1사 전진 수비 목적: 1·3루수와 투수만 앞으로 나와 홈을 막고, 키스톤은 병살 위치에서 병살로 이닝을 끝냅니다(병살이면 득점 무효). 포수 앞 타구는 3루 주자를 묶고 1루 하나.', stage: '작전 대응', title: '주자 1·3루 전진 수비 (1사: 1·3루수와 투수만)', outs: '1사', runners: ['1B', '3B'], type: 'ifin', hit: '내야 땅볼', variants: D5, build: (v) => I.ifIn({ rs: '13', out1: 1, dir: v || 'SS' }) });
  S.push({ id: 'if123a', purpose: '무사 만루 전진 수비 목적: 1점도 줄 수 없는 장면이라 키스톤까지 전원 앞으로 나옵니다. 홈은 포스라 밟고 받은 뒤 1루까지 병살을 노립니다.', stage: '작전 대응', title: '만루 전진 수비 (무사: 내야 전원)', outs: '무사', runners: ['1B', '2B', '3B'], type: 'ifin', hit: '내야 땅볼', variants: D4, build: (v) => I.ifIn({ rs: '123', dir: v || 'SS' }) });
  S.push({ id: 'if123b', purpose: '1사 만루 전진 수비 목적: 1·3루수와 투수만 앞으로 나와 홈을 막고, 키스톤 쪽 타구는 병살로 이닝을 끝냅니다. 포수 앞 타구는 직접 홈을 밟고 1루로 던져 병살.', stage: '작전 대응', title: '만루 전진 수비 (1사: 1·3루수와 투수만)', outs: '1사', runners: ['1B', '2B', '3B'], type: 'ifin', hit: '내야 땅볼', variants: D5, build: (v) => I.ifIn({ rs: '123', out1: 1, dir: v || 'SS' }) });
  const K = BTM._k;
  S.push({ id: 'pk2', purpose: '목적: 사인 → 확인 → 박자로 투수와 키스톤이 같은 순간 2루에 모입니다. 주자가 걸리면 런다운에서 모두가 어디로 움직이는지가 핵심입니다.', stage: '작전 대응', title: '주자 2루 견제: 카운트 플레이', outs: '무사·1사', runners: ['2B'], type: 'steal', hit: '2루 견제', variants: [['cs', '카운트 · 유격수'], ['c2', '카운트 · 2루수'], ['dl', '데이라이트']], build: (v) => K.pk2(v || 'cs') });
  S.push({ id: 'pk12', purpose: '목적: 뒤로 빠진 1루수와 투수가 호흡을 맞춰 방심한 1루 주자를 잡습니다. 런다운 틈에 앞 주자가 뛰면 앞 주자가 먼저, 그리고 남은 주자까지.', stage: '작전 대응', title: '주자 1·2루 1루 견제 후 런다운', outs: '무사·1사', runners: ['1B', '2B'], type: 'steal', hit: '1루 견제', build: () => K.pk12() });
  S.push(reuse('s12', { stage: '작전 대응', title: '주자 1루 2루 도루' }));
  S.push({ id: 'st2', stage: '작전 대응', title: '주자 2루 3루 도루', outs: '무사·1사', runners: ['2B'], type: 'steal', hit: '3루 도루', build: () => steal3(false) });
  S.push({ id: 'st12', stage: '작전 대응', title: '주자 1·2루 더블스틸: 앞 주자를 3루에서', outs: '무사·1사', runners: ['1B', '2B'], type: 'steal', hit: '더블스틸', build: () => steal3(true) });
  S.push(reuse('s13', { stage: '작전 대응' }));
  S.push(reuse('s14', { stage: '작전 대응' }));

  // ===== 작전 목적 (장면 제목 아래 초록 상자) =====
  const GAPV = { none: '목적: 타자주자를 2루에 묶는 것. 송구 거리가 길어 반드시 이중 중계를 거쳐 3루 진루를 막습니다.', cut: '목적: 외야수가 갭에서 끊으면 타자주자와 2루에서 승부합니다. 한 명은 중계, 한 명은 2루 태그.' };
  const PUR = {
    s1: '목적: 내야 땅볼 하나에도 9명 모두 할 일이 있습니다. 송구가 가는 베이스 뒤에는 반드시 백업이 있어야 합니다.',
    g3b: '목적: 가장 먼 송구를 대시로 줄여 1루 아웃을 만들고, 유격수가 3루수 뒤를 받칩니다.',
    g2b: '목적: 1루 쪽 타구면 투수가 무조건 1루 쪽으로 출발하는 습관을 만듭니다.',
    s2: '목적: 1루수가 끌려 나가면 투수가 1루를 채워 아웃을 완성합니다.',
    gr2: '목적: 앞 주자를 먼저 묶어 진루를 막고, 그다음 확실한 1루 아웃을 잡습니다.',
    gr2b: '목적: 앞 주자를 먼저 묶어 진루를 막고, 그다음 확실한 1루 아웃을 잡습니다. 3루수가 나가면 유격수가 3루를 채웁니다.',
    gr3: '정위치 목적: 1점은 주고 아웃을 확실히 잡습니다. 주자를 묶어 큰 이닝을 막습니다. 1점도 줄 수 없으면 전진 수비(작전 대응)를 씁니다.',
    gr23: '정위치 목적: 1점은 주고 아웃을 확실히 잡습니다. 주자들을 묶어 큰 이닝을 막습니다. 1점도 줄 수 없으면 전진 수비(작전 대응)를 씁니다.',
    s15: '목적: 아웃 두 개로 이닝의 흐름을 끊는 병살입니다.', g463: '목적: 아웃 두 개로 이닝의 흐름을 끊는 병살입니다.', gr12: '목적: 모든 주자가 포스인 점을 이용해 아웃 두 개를 잡습니다.',
    g31: (v) => (v === 'tag' ? '목적: 베이스가 가까우면 1루를 먼저 밟아 확실한 아웃 하나, 포스가 풀린 2루는 태그로 하나 더.' : '목적: 멀리서 잡으면 앞 주자(2루)부터 잡고, 1루는 돌아갈 수 있는 사람이 채워 병살을 완성합니다.'),
    gr13: '목적: 3루 주자의 1점은 주고 아웃 두 개를 잡아 큰 이닝을 막습니다.',
    gr123: '병살 위치 목적: 점수와 아웃 두 개를 맞바꿉니다. 1사에서 병살이면 득점도 인정되지 않습니다. 1점도 줄 수 없으면 전진 수비(작전 대응)를 씁니다.',
    bu0: '목적: 기습번트를 대시로 막아 1루에서 잡고, 비는 3루는 즉시 채웁니다.',
    s12: '목적: 1루 주자의 2루 도루를 막고, 송구가 빠져도 추가 진루가 없도록 백업합니다.',
    st2: '목적: 3루 도루를 막고, 송구가 빠지면 바로 홈이니 좌익수 백업이 필수입니다.',
    st12: '목적: 두 주자가 함께 뛰면 앞 주자부터 잡습니다. 늦으면 던지지 않는 것도 판단입니다.',
    s13: '목적: 최우선은 3루 주자가 홈에 들어오지 못하게 하는 것입니다. 상황에 따라 1루 주자의 도루를 잡지만, 그때도 반드시 홈 쇄도를 억제합니다.',
    s14: '목적: 최소한의 송구로, 주자를 뒤 베이스 쪽으로 몰아 아웃을 잡습니다.'
  };
  const FAMP = {
    sg0: '목적: 주자가 없어도 타자주자의 2루 진루를 막는 것. 가까운 키스톤이 따라 나가 중계합니다.',
    single1: '목적: 1루 주자의 3루 진루를 막는 것. 승부가 안 되면 잘라서 타자주자를 1루에 묶습니다.',
    sg13: '목적: 3루 주자의 득점은 내주더라도, 1루 주자의 3루 진루를 막아 다음 실점을 줄입니다.',
    single2: '목적: 2루 주자의 득점을 막는 것. 늦으면 잘라서 타자주자를 묶고, 홈 태그 뒤에는 포수가 후속 주자의 진루를 억제합니다.',
    sg12: '목적: 2루 주자의 득점을 막는 것. 늦으면 잘라서 1루 주자의 3루 진루를 막고, 홈 태그 뒤에는 포수가 후속 주자의 진루를 억제합니다.',
    sg23: '목적: 3루 주자의 득점은 내주더라도 2루 주자의 득점을 막고, 태그 뒤에는 포수가 후속 주자의 진루를 억제합니다.',
    sg123: '목적: 3루 주자는 내주더라도 2루 주자의 득점을 막고, 늦으면 앞 주자를 잡아 큰 이닝을 막습니다.'
  };
  const mainP = '목적: 1루 주자의 득점을 막는 것. 송구 거리가 길어 반드시 이중 중계를 거치고, 1루수가 홈 앞에서 커트합니다.';
  for (const c of S) {
    if (c.purpose) continue;
    if (PUR[c.id]) c.purpose = PUR[c.id];
    else if (c.type === 'gap') c.purpose = c.variants ? (v) => (v === 'none' || v === 'cut' ? GAPV[v] : mainP) : c.runners.includes('1B') ? mainP + (c.runners.length > 1 ? ' 주자가 많을수록 실점, 추가 진루, 앞 주자 순서로 막습니다.' : '') : GAPV.none + (c.runners.length ? ' 앞 주자들의 득점은 막기 어렵습니다.' : '');
    else if (FAMP[c.family]) c.purpose = FAMP[c.family];
  }

  const STAGES = ['기초', '단타 중계', '장타', '내야 땅볼', '작전 대응'];
  const cache = {};
  function get(id, v, t) {
    const c = S.find((x) => x.id === id); if (!c) return null;
    t = !!(t && c.two);
    const vv = v && c.variants && c.variants.some((x) => x[0] === v) ? v : c.variants ? c.variants[0][0] : undefined;
    const key = id + ':' + (vv || '') + ':' + (t ? 2 : 0);
    if (!cache[key]) { const sc = c.build(vv, t); sc.meta = c; sc.variant = vv || null; sc.two = t; cache[key] = sc; }
    return cache[key];
  }
  BTM.CATALOG = S; BTM.STAGES = STAGES; BTM.getScenario = get;
})();
