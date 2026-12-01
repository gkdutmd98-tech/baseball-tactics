/* 야구 전술 교본 — 확장 상황: 모든 주자 상황, 2사, 땅볼·병살, 번트, 도루
   scenarios.js의 생성기(BTM._b)를 재사용합니다. */
(function () {
  const BTM = window.BTM;
  const { B, GL, DEF, DP, HOLD1B, LEAD, POS, POS_KO, D, along, beyond, unit, plan, posAt, pitch, ground, fly, held, throwTo } = BTM;
  const { bk, bkRun, base, finish, ofName, dirKo, single1, single2, gap1, s1, s2, s11, s12, s15 } = BTM._b;
  const old = {};
  for (const c of BTM.CATALOG) old[c.id] = c;
  const NOTE2 = ' 2사라면 가장 쉬운 아웃 하나만 확실히 잡습니다.';
  const T3 = '전진 수비 기준(7이닝 아마추어): 1~4회 초반이거나 3점 이상 앞서면 정위치에서 아웃을 확실히 잡고 1점은 줍니다. 5회 이후 동점·1점 차처럼 이 1점이 승부를 가르면 전진 수비로 홈을 막습니다. 그 밖에는 팀 사정에 따라 정합니다.';
  const fill = (tasks, roles) => { for (const k of POS) { if (!tasks[k]) tasks[k] = ['정위치 유지']; if (!roles[k]) roles[k] = 'hold'; } };

  // ===== 주자 없음 단타: 2루 송구, 1루수 터치 확인 =====
  function single0(dir, o = {}) {
    const two = !!o.two;
    const cfg = { L: { fp: [-36, 50], of: 'LF', tF: 3.0 }, C: { fp: [1, 64], of: 'CF', tF: 3.2 }, R: { fp: [33, 57], of: 'RF', tF: 3.1 } }[dir];
    const a = base();
    const { fp, of, tF } = cfg, tR = tF + 0.3, tgt = GL['2B'];
    const out = BTM.relayKeystone(fp, '2B', DEF['2B'], DEF.SS), other = out === '2B' ? 'SS' : '2B';
    const relayPt = along(fp, tgt, D(fp, tgt) * 0.45);
    a[of].run(along(DEF[of], fp, Math.max(0, D(DEF[of], fp) - 1.2)), 6.5, 0.25).to(fp, tF - 0.4, tF).to(along(fp, tgt, 1.4), tR, tR + 0.5);
    a[out].run(relayPt, 6.6, 0.25);
    a[other].run([other === 'SS' ? -0.8 : 0.9, 38.1], 6, 0.3);
    const th = throwTo(fp, relayPt, tR, 21, { apex: 1.0, h1: 1.3 });
    a[out].to(along(relayPt, [0, 30], 6), th.t1 + 0.4, th.t1 + 2.6);
    a['3B'].run(GL['3B'], 5, 0.3);
    a['1B'].run([16.6, 22.6], 5, 0.25).to([17.4, 21.6], 3.6, 4.2);
    const pB = beyond(fp, tgt, 8);
    a.P.to([0, 16.9], -0.45, 0.15).run(pB, 6, 0.5);
    const behind = (pt) => [pt[0] + unit([0, 0], pt)[0] * 10, pt[1] + unit([0, 0], pt)[1] * 10];
    let back, extra = {};
    if (dir === 'L') { back = 'CF'; a.CF.run(behind(fp), 7.4, 0.2); a.RF.run([18, 52], 6.5, 0.4); extra = { RF: ['2루 쪽 백업 준비'] }; }
    if (dir === 'C') { back = 'LF'; a.LF.run(behind(fp), 7.4, 0.2); a.RF.run([20, 68], 6, 0.4); extra = { RF: ['중견수 쪽으로 따라가기'] }; }
    if (dir === 'R') { back = 'CF'; a.CF.run(behind(fp), 7.4, 0.2); a.LF.run([-30, 40], 6.5, 0.4); extra = { LF: ['2루 쪽으로 이동'] }; }
    a.BR = plan(LEAD.BR).run(B['1B'], 6.3, 0.3).run([23.5, 25.6], 5, 0).run([19.6, 19.8], 3.5, tR + 0.4);
    const tasks = {
      [of]: ['달려 나오며 포구', `${POS_KO[out]} 가슴으로 송구`],
      [out]: [`${ofName[of]}–2루 일직선 중계 위치`, '받아서 공을 들고 내야로'],
      [other]: ['2루 커버'], '1B': ['타자주자의 1루 터치 확인', '1루 커버'], C: ['홈 지킴'],
      P: ['2루 송구 연장선 백업'], '3B': ['3루 커버'], [back]: [`${ofName[of]} 백업`], ...extra
    };
    const roles = { [of]: 'field', [out]: 'cut', [other]: 'cover', '1B': 'cover', C: 'hold', P: 'back', '3B': 'cover', [back]: 'back' };
    for (const k of POS) if (!roles[k]) roles[k] = 'back';
    fill(tasks, roles);
    return finish({
      actors: a, runners: { BR: '타자' }, T1: th.t1 + 2.8,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF), held(of, tF, tR), th, held(out, th.t1)],
      roles,
      say: [{ who: out, t0: tF - 1.0, t1: tR, text: '여기! 여기!' }, { who: back, t0: tF - 0.5, t1: tR, text: '2루! 2루!' }, { who: '1B', t0: 3.3, t1: 4.3, text: '밟았다!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: `${two ? '2사' : '무사·1사'} 주자 없음, 우타자. 모두 정위치입니다.`, lines: {} },
        { t: 0, name: `타격: ${dirKo[dir]} 안타`, focus: ['ball', out, of], body: `땅볼이 내야를 빠져 ${ofName[of]} 앞으로 갑니다. 타자주자의 2루 진루를 막는 것이 목표입니다.`, lines: { [out]: '가까운 키스톤이므로 공을 따라 외야 쪽으로 나갑니다.', [of]: '짧게 전진하며 포구 자세를 잡습니다.' } },
        { t: 0.4, name: '첫 반응', focus: 'all', body: '주자가 없어도 2루 쪽 송구 라인과 1루 확인은 빠지지 않습니다.', lines: { [other]: '2루 베이스를 커버합니다.', '1B': '타자주자 진로를 비키고 1루 베이스를 밟는지 봅니다.', P: '2루 송구 연장선으로 갑니다.', [back]: `${ofName[of]} 뒤로 백업을 갑니다.` } },
        { t: tF - 1.0, name: '중계 라인', focus: [out, other, of, 'ball'], body: `중계맨은 ${ofName[of]}와 2루를 잇는 일직선에 섭니다.`, lines: { [out]: '두 팔을 들고 "여기!"를 외칩니다.', [back]: `${ofName[of]}에게 "2루!"를 외칩니다.` } },
        { t: tF, name: '포구 → 중계맨', focus: [of, out, 'BR', 'ball'], body: '외야수는 공을 오래 들지 않고 중계맨 가슴으로 바로 던집니다.', lines: { [of]: '중계맨 가슴으로 송구합니다.' } },
        { t: th.t1, name: '공을 들고 내야로', focus: [out, 'BR', '1B', 'ball'], body: '타자주자가 1루로 돌아가면 중계맨이 공을 들고 내야로 들어옵니다.', lines: { [out]: '타자주자를 보며 공을 들고 들어옵니다.', '1B': '돌아오는 타자주자에 대비해 베이스에 붙습니다.' } },
        { t: th.t1 + 1.8, name: '정리', focus: 'all', body: '핵심: 주자가 없어도 가까운 키스톤은 외야로 따라 나가고, 1루수는 타자주자의 1루 터치를 확인합니다.', lines: {} }
      ],
      tasks,
      checks: { relays: [{ who: out, a: fp, b: tgt, t: tR, label: `${ofName[of]}–2루` }], ready: [{ who: out, pt: relayPt, t: tR, label: '중계 위치' }], keystone: { fieldPt: fp, out, t: tF, target: '2B' } }
    });
  }

  // 외야 공통 백업(내야 땅볼)
  function ofBack(a, mode) {
    if (mode === '1B') { a.RF.run([29, 25], 7, 0.3); a.CF.run([-2, 56], 7, 0.3); a.LF.run([-26, 34], 6.5, 0.4); }
    if (mode === '3B') { a.LF.run([-29, 30], 7, 0.3); a.CF.run([-4, 56], 7, 0.3); a.RF.run([28, 27], 7, 0.3); }
  }

  // ===== 주자 없음 3루수 땅볼 =====
  function g3b() {
    const a = base();
    const fp = [-17.6, 28.2], tF = 1.15, tR = tF + 0.45;
    a['3B'].run(fp, 5.5, 0.1).to(along(fp, GL['1B'], 1.0), tR, tR + 0.35);
    a.SS.run([-15.5, 33.6], 6, 0.15);
    a['1B'].run(GL['1B'], 6, 0.25);
    a['2B'].run([1.2, 37.4], 6, 0.3);
    a.P.to([0, 16.9], -0.45, 0.15).to([-1.8, 16.1], 0.4, 1.2);
    const th = throwTo(fp, GL['1B'], tR, 29, { apex: 1.2 });
    const backs = bk(a, [{ who: 'C', a: fp, b: GL['1B'], d: 6, s: 0.4, v: 6.5, t0: tR, t1: th.t1 }, { who: 'RF', a: fp, b: GL['1B'], d: 13, v: 8, t0: tR, t1: th.t1 },
      { who: 'LF', a: GL['1B'], b: B['3B'], t0: tR, t1: th.t1, lvl: 2 }, { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, t0: tR, t1: th.t1, lvl: 2 }]);
    a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
    const tasks = { '3B': ['대시하며 포구', '1루 송구'], SS: ['3루수 뒤 백업'], '1B': ['1루 커버'], C: ['1루 송구 연장선 백업 (가깝게)'], RF: ['1루 송구 연장선 백업 (깊게)'], '2B': ['2루 커버'], LF: ['1루→3루 연장선 백업 (3루가 비어 있음)'], CF: ['1루→2루 연장선 백업'], P: ['타구 확인'] };
    const roles = { '3B': 'field', SS: 'back', '1B': 'cover', C: 'back', RF: 'back', '2B': 'cover', LF: 'back', CF: 'back', P: 'hold' };
    return finish({
      actors: a, runners: { BR: '타자' }, T1: th.t1 + 1.8, backs,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('3B', tF, tR), th, held('1B', th.t1)],
      roles, say: [{ who: 'C', t0: 0.8, t1: 1.9, text: '백업 간다!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '주자 없음, 우타자. 3루수는 기습번트도 생각해 정위치보다 반 걸음 앞에 섭니다.', lines: {} },
        { t: 0, name: '타격: 3루수 땅볼', focus: ['ball', '3B', 'SS'], body: '3루수 앞으로 땅볼이 갑니다. 3루수는 기다리지 않고 대시해 바운드를 맞춥니다.', lines: { '3B': '앞으로 대시하며 포구합니다.', SS: '3루수 뒤로 백업을 갑니다.' } },
        { t: 0.4, name: '첫 반응', focus: 'all', body: '송구 거리가 가장 긴 땅볼이라 1루 뒤 백업이 특히 중요합니다.', lines: { '1B': '1루 베이스로 갑니다.', C: '3루수→1루 송구 연장선, 가까운 쪽으로 갑니다.', RF: '같은 선의 깊은 쪽으로 갑니다.', '2B': '2루 베이스를 커버합니다.', LF: '3루수가 대시해 3루가 비었습니다. 1루→3루 연장선으로 갑니다.', CF: '1루→2루 연장선으로 갑니다.' } },
        { t: tF, name: '포구 → 1루 송구', focus: ['3B', '1B', 'BR', 'ball'], body: '발을 1루 쪽으로 맞추고 강하게 던집니다.', lines: { '3B': '스텝을 밟고 1루수 가슴으로 송구합니다.' } },
        { t: th.t1, name: '1루 승부', focus: ['1B', 'BR', 'C', 'RF', 'ball'], body: '송구와 타자주자가 1루에서 만납니다.', lines: { C: '빠지는 공에 대비합니다.', RF: '빠지는 공에 대비합니다.' } },
        { t: th.t1 + 0.9, name: '정리', focus: 'all', body: '핵심: 3루수 땅볼은 대시로 시간을 벌고, 유격수는 3루수 뒤를 받칩니다.', lines: {} }
      ],
      tasks, checks: { ready: [{ who: '1B', pt: GL['1B'], t: th.t1, label: '1루 커버' }] }
    });
  }

  // ===== 주자 없음 2루수 땅볼: 투수는 1루 쪽으로 출발 =====
  function g2b() {
    const a = base();
    const fp = [10.5, 33.2], tF = 1.2, tR = tF + 0.4;
    a['2B'].run(fp, 5, 0.15).to(along(fp, GL['1B'], 0.8), tR, tR + 0.3);
    a['1B'].run(GL['1B'], 5, 0.2);
    const th = throwTo(fp, GL['1B'], tR, 22, { apex: 0.8 });
    a.P.to([0, 16.9], -0.45, 0.15).curve([[6.5, 15.6], [12.5, 15.2]], 6.4, 0.3);
    a.SS.run([-0.8, 38.2], 6, 0.3);
    // ① 포구 전: 우익수·중견수 타구 백업 ② 2루수가 잡으면 1루 송구 기준으로 전환: 우익수 1루 연장선(깊게), 중견수 1루→2루, 좌익수 1루→3루. 1루 포구 순간 멈춤
    const hitU = unit([0, 0], fp), side = [hitU[1], -hitU[0]];
    const hRF = [fp[0] + hitU[0] * 10 + side[0] * 3, fp[1] + hitU[1] * 10 + side[1] * 3], hCF = [fp[0] + hitU[0] * 14 - side[0] * 3, fp[1] + hitU[1] * 14 - side[1] * 3];
    const bC = beyond(fp, GL['1B'], 6), bRF = beyond(fp, GL['1B'], 13), bCF = beyond(GL['1B'], B['2B'], 9), bLF = beyond(GL['1B'], B['3B'], 10);
    bkRun(a.RF, hRF, 7, 0.25, tF); bkRun(a.RF, bRF, 7.5, tF, th.t1);
    bkRun(a.CF, hCF, 7, 0.3, tF); bkRun(a.CF, bCF, 7, tF, th.t1);
    bkRun(a.LF, bLF, 7, 0.3, th.t1);
    a['3B'].run([-18.8, 21.3], 4, 0.4);
    bkRun(a.C, bC, 6.5, 0.4, th.t1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
    const tasks = { '2B': ['포구', '1루 송구'], '1B': ['1루 커버'], P: ['1루 쪽으로 출발 (1루수가 들어가면 멈춤)'], SS: ['2루 커버'], RF: ['2루수 타구 백업', '포구 뒤 1루 송구 연장선 백업 (깊게)'], CF: ['2루수 타구 백업 (깊게)', '포구 뒤 1루→2루 연장선 백업'], C: ['1루 송구 연장선 백업 (가깝게)'], LF: ['1루→3루 연장선 백업 (빠진 뒤 3루 송구 대비)'], '3B': ['3루 커버'] };
    const roles = { '2B': 'field', '1B': 'cover', P: 'cover', SS: 'cover', RF: 'back', CF: 'back', C: 'back', LF: 'back', '3B': 'cover' };
    return finish({
      actors: a, runners: { BR: '타자' }, T1: th.t1 + 1.8,
      backs: [{ who: 'RF', a: [0, 0.6], b: fp, to: hRF, t0: 0, t1: tF, kind: 'hit', lvl: 1 }, { who: 'CF', a: [0, 0.6], b: fp, to: hCF, t0: 0, t1: tF, kind: 'hit', lvl: 1 },
        { who: 'C', a: fp, b: GL['1B'], to: bC, t0: tF, t1: th.t1, lvl: 1 }, { who: 'RF', a: fp, b: GL['1B'], to: bRF, t0: tF, t1: th.t1, lvl: 1 }, { who: 'CF', a: GL['1B'], b: B['2B'], to: bCF, t0: tF, t1: th.t1, lvl: 2 }, { who: 'LF', a: GL['1B'], b: B['3B'], to: bLF, t0: tF, t1: th.t1, lvl: 2 }],
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('2B', tF, tR), th, held('1B', th.t1)],
      roles, say: [{ who: 'P', t0: 0.5, t1: 1.5, text: '1루!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '주자 없음, 우타자. 모두 정위치입니다.', lines: {} },
        { t: 0, name: '타격: 2루수 땅볼', focus: ['ball', '2B', '1B', 'P'], body: '2루수 앞으로 땅볼이 갑니다.', lines: { '2B': '타구 쪽으로 움직여 포구합니다.', '1B': '1루 베이스로 돌아갑니다.' } },
        { t: 0.3, name: '투수 출발', focus: ['P', '1B', 'RF', 'ball'], body: '타구가 1루 쪽(1·2루간 포함)이면 투수는 일단 1루 쪽으로 출발합니다. 1루수가 베이스에 들어가면 멈춥니다.', lines: { P: '1루 쪽으로 출발해 1루수가 베이스에 들어가는지 봅니다.', RF: '2루수 뒤, 타구 길로 백업을 갑니다.', CF: '2루수가 놓칠 공을 대비해 더 깊게 받칩니다.', C: '2루수→1루 송구의 연장선, 1루 뒤로 갑니다.', LF: '빠진 뒤 3루 송구선(1루→3루 연장선)으로 갑니다.', SS: '2루를 커버합니다.' } },
        { t: tF, name: '포구 → 1루 송구', focus: ['2B', '1B', 'BR', 'ball'], body: '가까운 거리라 세게 던지기보다 정확하게 던집니다.', lines: { '2B': '1루수 가슴으로 정확하게 송구합니다.', P: '1루수가 베이스에 있으니 멈춥니다.', RF: '공이 잡혔으니 이제 1루 송구 연장선(깊게)으로 방향을 바꿉니다.', CF: '공이 잡혔으니 1루→2루 연장선으로 옮깁니다.' } },
        { t: th.t1, name: '1루 승부', focus: ['1B', 'BR', 'C', 'ball'], body: '송구와 타자주자가 1루에서 만납니다.', lines: { C: '빠지는 공에 대비합니다.' } },
        { t: th.t1 + 0.9, name: '정리', focus: 'all', body: '핵심: 공이 잡히기 전엔 타구 백업, 잡힌 뒤엔 1루 송구 기준 백업으로 바뀝니다. 1루 송구선은 포수(가깝게)·우익수(깊게), 빠진 뒤 2루·3루 송구선은 중견수·좌익수.', lines: {} }
      ],
      tasks, checks: {}
    });
  }

  // ===== 주자 2루 유격수 땅볼: 주자 묶고 1루 =====
  function gr2() {
    const a = base();
    const fp = [-10.2, 34.6], tF = 1.2, tLook = tF + 0.15, tR = tF + 0.75;
    a.SS.run(fp, 4.5, 0.15).to([-10.0, 34.4], tLook, tLook + 0.3).to(along(fp, GL['1B'], 1.0), tR, tR + 0.35);
    a['3B'].run([-19.2, 21.6], 5, 0.2);
    a['2B'].run([0.8, 38.0], 6, 0.3);
    a['1B'].run(GL['1B'], 6, 0.25);
    a.P.to([0, 16.9], -0.45, 0.15).run([-15.5, 4.5], 6, 0.5);
    a.C.to([0, -0.5], 0.1, 0.6);
    const th = throwTo(fp, GL['1B'], tR, 28, { apex: 1.0 });
    const backs = bk(a, [{ who: 'RF', a: fp, b: GL['1B'], d: 12, v: 8, t0: tR, t1: th.t1 }, { who: 'CF', a: [0, 0.6], b: fp, d: 12, t1: tF, kind: 'hit' },
      { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, s: tF, t0: tF, t1: th.t1, lvl: 2 }, { who: 'LF', a: GL['1B'], b: B['3B'], t0: tR, t1: th.t1, lvl: 2 }]);
    a.R2 = plan(LEAD.R2).to([-4.6, 34.3], 0.05, 0.55).to([-3.4, 35.4], tLook, tLook + 0.45).run(B['3B'], 7, th.t0 + 0.05);
    a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
    const tasks = { SS: ['포구 후 주자를 보고 묶기', '1루 송구'], '3B': ['3루 커버'], '2B': ['2루 커버'], '1B': ['1루 커버'], P: ['3루–홈 사이 파울 지역 백업'], C: ['홈 지킴 (주자 있음)'], RF: ['1루 송구 연장선 백업'], CF: ['유격수 타구 백업', '포구 뒤 1루→2루 연장선 백업'], LF: ['1루→3루 연장선 백업 (주자가 3루로)'] };
    const roles = { SS: 'field', '3B': 'cover', '2B': 'cover', '1B': 'cover', P: 'back', C: 'hold', RF: 'back', CF: 'back', LF: 'back' };
    return finish({
      actors: a, runners: { R2: '주자', BR: '타자' }, T1: th.t1 + 2.2, backs, looks: [{ who: 'SS', t0: tF, t1: tR - 0.15, at: [-3.4, 35.4] }],
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('SS', tF, tR), th, held('1B', th.t1)],
      roles, say: [{ who: '3B', t0: tF - 0.4, t1: tF + 0.6, text: '봐! 봐!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 2루, 우타자. 2루 주자는 포스가 아니라 땅볼에 무조건 뛰지 않습니다.', lines: { SS: '2루 주자 쪽으로 반 걸음 붙어 섭니다.' } },
        { t: 0, name: '타격: 유격수 땅볼', focus: ['ball', 'SS', 'R2'], body: '유격수 정면, 3루로 가려는 2루 주자 앞쪽으로 땅볼이 갑니다.', lines: { SS: '포구를 준비합니다.', '3B': '3루 베이스로 돌아갑니다.' } },
        { t: tF, name: '주자 묶기', focus: ['SS', 'R2', '3B', 'ball'], body: '주자 묶기: 유격수는 포구 후 2루 주자를 한 번 쳐다봐 귀루시키거나 멈춰 세웁니다.', lines: { SS: '주자 묶기: 공을 든 채 2루 주자를 쳐다봅니다.', '3B': '"봐! 봐!"로 주자 위치를 알려 줍니다.' } },
        { t: tR, name: '1루 송구', focus: ['SS', '1B', 'BR', 'ball'], body: '주자가 멈추면 1루로 던져 아웃을 잡습니다. 주자가 크게 뛰쳐나왔으면 3루로 던집니다.', lines: { SS: '주자가 멈추면 1루로 송구합니다.' } },
        { t: th.t1, name: '1루 아웃, 주자 진루', focus: ['1B', 'R2', '3B', 'ball'], body: '송구를 보고 2루 주자가 3루로 갑니다. 1루수는 3루 송구를 준비합니다.', lines: { '1B': '아웃 후 바로 3루 쪽을 봅니다.', '3B': '베이스에서 송구를 기다립니다.' } },
        { t: th.t1 + 1.4, name: '정리', focus: 'all', body: '핵심: 앞 주자 쪽 땅볼은 주자를 묶은 뒤 1루. 주자가 뛰쳐나왔으면 앞 주자를 잡습니다.' + NOTE2, lines: {} }
      ],
      tasks, checks: { ready: [{ who: '3B', pt: [-19.2, 21.6], t: th.t1, label: '3루 커버' }] }
    });
  }

  // ===== 주자 3루 / 2·3루 땅볼: 전진 수비 홈 승부 · 정위치 주자 묶기 =====
  function grIn(r2, v) {
    const inField = v === 'in';
    const a = base(inField ? { '1B': [17.6, 21.6], '2B': [6.2, 30.5], SS: [-8.4, 30.5], '3B': [-17.6, 21.8] } : {});
    const R = r2 ? '2·3루' : '3루';
    let ball, tasks, roles, say, beats, checks, T1, backs;
    if (inField) {
      a.RF.run([28, 26], 7, 0.3); a.CF.run([-2, 54], 7, 0.3); a.LF.run([-28, 28], 7, 0.3);
      const fp = [-8.6, 28.4], tF = 0.85, tR = tF + 0.35;
      a.SS.run(fp, 4, 0.1).to(along(fp, GL.H, 0.9), tR, tR + 0.3);
      const th = throwTo(fp, [0.2, 0.9], tR, 30, { apex: 0.6, h1: 0.6 });
      a.C.to([0, -0.4], 0.1, 0.5).to([0.1, 0.5], 0.8, 1.4).to([-0.6, 0.9], th.t1, th.t1 + 0.2);
      a.P.to([0, 16.9], -0.45, 0.1).to([-0.6, 16.8], 0.3, 0.9);
      a['3B'].run([-18.4, 20.8], 4, 0.2);
      a['2B'].run([0.8, 38.0], 6.5, 0.2);
      a['1B'].run(GL['1B'], 5, 0.2);
      a.R3 = plan(LEAD.R3).run([-1.6, 1.2], 7, 0.1);
      if (r2) a.R2 = plan(LEAD.R2).run([-4.6, 34.0], 5, 0.05).run(B['3B'], 6.8, th.t1 - 0.3);
      a.BR = plan(LEAD.BR).run(B['1B'], 6.4, 0.3).run([22.5, 23], 4, 0);
      T1 = th.t1 + 2.4;
      ball = [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 0.8, n: 2 }), held('SS', tF, tR), th, held('C', th.t1)];
      tasks = { SS: ['포구 즉시 홈 송구'], C: ['홈 앞에서 받아 태그', '태그 후 다음 주자 확인'], P: ['마운드에서 빈 베이스 확인'], '3B': ['3루 베이스 점령'], '2B': ['2루 베이스 점령'], '1B': ['1루 베이스 점령'], RF: ['1루 뒤 백업'], CF: ['2루 뒤 백업'], LF: ['3루 뒤 백업'] };
      roles = { SS: 'field', C: 'cover', P: 'hold', '3B': 'cover', '2B': 'cover', '1B': 'cover', RF: 'back', CF: 'back', LF: 'back' };
      say = [{ who: 'C', t0: tF - 0.3, t1: tR + 0.4, text: '홈! 홈!' }, { who: 'C', t0: th.t1 + 0.1, t1: th.t1 + 1.1, text: '태그!' }];
      beats = [
        { t: -1.6, name: '상황 확인: 전진 수비', focus: 'infield', body: `무사·1사 주자 ${R}, 1점을 막아야 하는 장면이라 내야가 앞으로 나와 있습니다. ${T3}`, lines: { SS: '평소보다 앞, 베이스 라인 근처에 섭니다.', '2B': '평소보다 앞에 섭니다.', '1B': '평소보다 앞에 섭니다.', '3B': '3루 주자 옆, 앞쪽에 섭니다.' } },
        { t: 0, name: '타격: 유격수 땅볼', focus: ['ball', 'SS', 'R3', 'C'], body: '3루 주자가 땅볼에 홈으로 뜁니다.', lines: { C: '"홈! 홈!"을 외칩니다.', SS: '앞으로 나오며 포구합니다.' } },
        { t: tF, name: '포구 → 홈 송구', focus: ['SS', 'C', 'R3', 'ball'], body: '포구하자마자 홈으로 낮고 강하게 던집니다.', lines: { SS: '스텝 하나로 홈에 송구합니다.', P: '마운드에서 빈 베이스를 확인합니다.' } },
        { t: th.t1, name: '홈 태그', focus: ['C', 'R3', 'P', 'ball'], body: '포수가 홈 앞에서 받아 태그합니다.', lines: { C: '홈 앞에서 받아 슬라이딩 쪽으로 태그합니다.' } },
        { t: th.t1 + 0.5, name: '빈 베이스 점령', focus: ['1B', '2B', '3B', 'BR', r2 ? 'R2' : 'C'], body: '홈 송구가 실패해도 다음 플레이가 되도록, 내야수는 각자 베이스를 점령해 타자주자와 뒤 주자를 기다립니다.', lines: { '1B': '1루 베이스를 점령합니다.', '2B': '2루 베이스를 점령합니다.', '3B': r2 ? '3루로 오는 2루 주자에 대비해 베이스를 점령합니다.' : '3루 베이스를 점령합니다.', C: '태그 후 바로 일어나 다음 주자를 봅니다.' } },
        { t: th.t1 + 1.6, name: '정리', focus: 'all', body: '핵심: 전진 수비 땅볼은 홈 송구가 먼저. 송구 뒤 내야수는 모두 베이스를 점령하고, 투수는 마운드에서 빈 베이스를 확인합니다.' + NOTE2, lines: {} }
      ];
      checks = { ready: [{ who: '3B', pt: [-18.4, 20.8], t: th.t1 + 0.3, label: '3루 점령' }] };
    } else {
      const fp = [-10.4, 34.4], tF = 1.25, tLook = tF + 0.12, tR = tF + 0.8;
      a.SS.run(fp, 4.5, 0.15).to([-10.2, 34.0], tLook, tLook + 0.35).to(along(fp, GL['1B'], 1.0), tR, tR + 0.35);
      const th = throwTo(fp, GL['1B'], tR, 28, { apex: 1.0 });
      backs = bk(a, [{ who: 'RF', a: fp, b: GL['1B'], d: 12, v: 8, t0: tR, t1: th.t1 }, { who: 'CF', a: [0, 0.6], b: fp, d: 12, t1: tF, kind: 'hit' },
        { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, s: tF, t0: tF, t1: th.t1, lvl: 2 }, { who: 'LF', a: GL['1B'], b: B['3B'], t0: tR, t1: th.t1, lvl: 2 }]);
      a['3B'].run([-18.4, 21.0], 5, 0.2);
      a['2B'].run([0.8, 38.0], 6, 0.3);
      a['1B'].run(GL['1B'], 6, 0.25);
      a.C.to([0, -0.5], 0.1, 0.6).to([0, 0.5], 1.2, 1.8);
      a.P.to([0, 16.9], -0.45, 0.15).run([-4.6, 3.4], 6, 0.4).run([-2.2, -6.2], 5, 0);
      a.R3 = plan(LEAD.R3).to([-13.6, 13.4], 0.05, 0.9).to([-14.6, 14.5], tLook, tLook + 0.45).run([-1.6, 1.2], 7, th.t0 + 0.05);
      if (r2) a.R2 = plan(LEAD.R2).to([-4.6, 34.2], 0.05, 0.6).to([-3.5, 35.3], tLook, tLook + 0.45).run(B['3B'], 7, th.t0 + 0.1);
      a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
      T1 = th.t1 + 2.6;
      ball = [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('SS', tF, tR), th, held('1B', th.t1)];
      tasks = { SS: ['포구 후 3루 주자 묶기', '1루 송구'], '3B': ['3루 커버, 주자 위치 콜'], C: ['홈 지킴, 주자 위치 콜'], P: ['홈 뒤 백업'], '2B': ['2루 커버'], '1B': ['1루 커버', '아웃 후 홈 확인'], RF: ['1루 송구 연장선 백업'], CF: ['유격수 타구 백업', '포구 뒤 1루→2루 연장선 백업'], LF: ['1루→3루 연장선 백업'] };
      roles = { SS: 'field', '3B': 'cover', C: 'cover', P: 'back', '2B': 'cover', '1B': 'cover', RF: 'back', CF: 'back', LF: 'back' };
      say = [{ who: 'C', t0: tF - 0.2, t1: tF + 0.8, text: '봐! 봐!' }, { who: 'C', t0: tR + 0.1, t1: th.t1 + 0.3, text: '1루!' }];
      beats = [
        { t: -1.6, name: '상황 확인: 정위치', focus: 'infield', body: `무사·1사 주자 ${R}. 점수 여유가 있어 정위치에서 아웃을 확실히 잡습니다. ${T3}`, lines: { SS: '정위치에 섭니다.', '3B': '3루 주자 옆에 섭니다.' } },
        { t: 0, name: '타격: 유격수 땅볼', focus: ['ball', 'SS', 'R3'], body: '정위치라 홈 승부는 어렵습니다.', lines: { SS: '포구를 준비합니다.', C: '3루 주자를 봅니다.' } },
        { t: tF, name: '주자 묶기', focus: ['SS', 'R3', r2 ? 'R2' : 'C', 'ball'], body: '주자 묶기: 유격수는 공을 든 채 3루 주자를 쳐다봐 멈춰 세웁니다. 주자가 크게 뛰쳐나왔으면 그 주자를 잡으러 갑니다.', lines: { SS: '주자 묶기: 3루 주자를 쳐다봐 멈추게 합니다.', C: '"봐! 봐!"로 주자 위치를 알려 줍니다.', '3B': '베이스로 돌아가 귀루 송구를 기다립니다.' } },
        { t: tR, name: '1루 송구', focus: ['SS', '1B', 'BR', 'ball'], body: '주자가 멈추면 1루로 던져 아웃 하나를 확실히 잡습니다.', lines: { SS: '1루로 송구합니다.', C: '"1루!"를 외칩니다.' } },
        { t: th.t1, name: '1점 주고 아웃', focus: ['1B', 'R3', 'C', 'ball'], body: '송구를 보고 3루 주자가 홈으로 들어옵니다. 1점을 주는 대신 아웃 하나와 주자 묶기로 큰 이닝을 막습니다.', lines: { '1B': '아웃 후 바로 홈과 다른 주자를 봅니다.' } },
        { t: th.t1 + 1.6, name: '정리', focus: 'all', body: '핵심: 정위치 땅볼은 주자를 묶은 뒤 1루. 주자가 뛰쳐나왔으면 그 주자를 잡습니다.' + NOTE2, lines: {} }
      ];
      checks = { ready: [{ who: '3B', pt: [-18.4, 21.0], t: tR, label: '3루 커버' }] };
    }
    const looks = inField ? [] : [{ who: 'SS', t0: 1.25, t1: 1.9, at: [-14.6, 14.5] }];
    return finish({ actors: a, runners: Object.assign({}, r2 && { R2: '주자' }, { R3: '주자', BR: '타자' }), T1, ball, roles, say, beats, tasks, checks, looks, backs });
  }

  // ===== 주자 1·2루 3루수 땅볼: 5-4-3 =====
  function gr12() {
    const a = base({ '1B': [20.6, 23.2], '2B': DP['2B'], SS: DP.SS, '3B': [-19.8, 24.4] });
    const fp = [-17.4, 27.8], tF = 1.1, tR = tF + 0.35, rcv = [0.6, 38.5];
    a['3B'].run(fp, 4, 0.1).to(along(fp, rcv, 1.0), tR, tR + 0.3);
    a['2B'].run(rcv, 6.5, 0.2);
    const th1 = throwTo(fp, rcv, tR, 25, { apex: 0.8 });
    const tP = th1.t1 + 0.4, pv = [1.4, 37.0];
    a['2B'].to(pv, th1.t1 + 0.05, tP);
    const th2 = throwTo(pv, GL['1B'], tP, 27, { apex: 0.9 });
    a.SS.run([-18.6, 20.8], 7, 0.1);
    a['1B'].run(GL['1B'], 5, 0.15);
    a.P.to([0, 16.9], -0.45, 0.1).to([-2.5, 16.0], 0.4, 1.4);
    a.C.to([0, -0.5], 0.1, 0.6);
    const backs = bk(a, [{ who: 'CF', a: fp, b: rcv, d: 10, t0: tR, t1: th1.t1 }, { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, s: th1.t1, t0: th1.t1, t1: th2.t1, lvl: 2 },
      { who: 'RF', a: pv, b: GL['1B'], d: 10, v: 7.5, t0: th1.t1, t1: th2.t1 }, { who: 'LF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' }, { who: 'LF', a: GL['1B'], b: B['3B'], s: tF, t0: tF, t1: th2.t1, lvl: 2 }]);
    a.R1 = plan(LEAD.R1).run([0.6, 39.2], 7, 0.1);
    a.R2 = plan(LEAD.R2).run([-19.9, 20.2], 7, 0.1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.3, 0.3);
    const tasks = { '3B': ['포구', '2루로 송구'], '2B': ['2루에서 받기', '1루로 피벗 송구'], SS: ['비어 있는 3루 커버'], '1B': ['1루 커버'], P: ['빈 베이스 확인'], C: ['홈 지킴 (주자 있음)'], LF: ['3루수 타구 백업', '포구 뒤 1루→3루 연장선 백업'], CF: ['2루 송구 연장선 백업', '2루 포구 뒤 1루→2루 연장선 백업'], RF: ['1루 송구(2루→1루) 연장선 백업'] };
    const roles = { '3B': 'field', '2B': 'cover', SS: 'cover', '1B': 'cover', P: 'hold', C: 'hold', LF: 'back', CF: 'back', RF: 'back' };
    return finish({
      actors: a, runners: { R1: '주자', R2: '주자', BR: '타자' }, T1: th2.t1 + 2.2, backs,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('3B', tF, tR), th1, held('2B', th1.t1, tP), th2, held('1B', th2.t1)],
      roles, say: [{ who: '2B', t0: 0.6, t1: 1.4, text: '2루!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 1·2루, 우타자. 모든 주자가 포스라 어느 베이스든 밟으면 아웃입니다.', lines: { '2B': '병살 위치에 섭니다.', SS: '병살 위치에 섭니다.', '1B': '1루 주자 뒤쪽에 섭니다.' } },
        { t: 0, name: '타격: 3루수 땅볼', focus: ['ball', '3B', '2B', 'SS'], body: '3루수 앞으로 땅볼이 갑니다.', lines: { '3B': '포구를 준비합니다.', '2B': '2루 베이스로 갑니다.', SS: '3루수가 베이스를 떠났으니 3루를 커버합니다.' } },
        { t: tF, name: '포구 → 2루', focus: ['3B', '2B', 'R1', 'ball'], body: '병살이 되는 가장 빠른 길은 3루수 → 2루 → 1루(5-4-3)입니다.', lines: { '3B': '2루수 가슴으로 송구합니다.', '2B': '2루를 밟고 받습니다.' } },
        { t: th1.t1, name: '피벗 → 1루', focus: ['2B', 'R1', '1B', 'ball'], body: '3루 쪽에서 오는 공이라 2루수는 베이스를 밟은 뒤 안쪽으로 나오며 던집니다.', lines: { '2B': '베이스를 밟고 1루로 피벗 송구합니다.', '1B': '베이스를 밟고 받습니다.' } },
        { t: th2.t1, name: '병살', focus: ['1B', 'BR', 'SS', 'R2', 'ball'], body: '아웃 두 개. 2루 주자는 3루에 남고, 유격수가 3루를 지킵니다.', lines: { SS: '3루로 오는 주자에 대비합니다.' } },
        { t: th2.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 1·2루 3루수 땅볼은 5-4-3. 3루수가 베이스 가까이서 잡았으면 3루를 밟고 1루(또는 2루)로 던지는 방법도 있습니다.' + NOTE2, lines: {} }
      ],
      tasks, checks: { ready: [{ who: '2B', pt: rcv, t: th1.t1, label: '2루 받는 위치' }, { who: 'SS', pt: [-18.6, 20.8], t: th2.t1, label: '3루 커버' }] }
    });
  }

  // ===== 주자 1루 2루수 땅볼: 4-6-3 =====
  function g463() {
    const a = base({ '1B': HOLD1B, '2B': DP['2B'], SS: DP.SS });
    const fp = [8.6, 32.4], tF = 1.15, tR = tF + 0.35, rcv = [-0.3, 38.5];
    a['2B'].run(fp, 4, 0.1).to(along(fp, rcv, 0.8), tR, tR + 0.3);
    a.SS.run(rcv, 6.5, 0.2);
    const th1 = throwTo(fp, rcv, tR, 18, { apex: 0.5 });
    const tP = th1.t1 + 0.38, pv = [1.6, 38.0];
    a.SS.to(pv, th1.t1 + 0.05, tP);
    const th2 = throwTo(pv, GL['1B'], tP, 27, { apex: 1.0 });
    a['1B'].run(GL['1B'], 4, 0.15);
    a.P.to([0, 16.9], -0.45, 0.1).curve([[6, 15.8], [11, 15.4]], 6, 0.3);
    // 백업: ① 2루 송구(2루수→2루) 연장선 = 좌익수, 2루수 타구 = 중견수, 1루 송구(2루→1루) 연장선 = 우익수
    // ② 2루에서 받은 뒤(세이프여도 공은 1루로 → 다시 3루 가능): 좌익수 1루→3루, 중견수 1루→2루. 마지막 포구 순간 멈춤
    const hCF = beyond([0, 0], fp, 12), bLF1 = beyond(fp, rcv, 10), bRF = beyond(pv, GL['1B'], 10), bLF2 = beyond(GL['1B'], B['3B'], 10), bCF2 = beyond(GL['1B'], B['2B'], 9);
    bkRun(a.RF, bRF, 7.5, 0.25, th2.t1);
    bkRun(a.CF, hCF, 7, 0.3, tF); bkRun(a.CF, bCF2, 7, tF, th2.t1);
    bkRun(a.LF, bLF1, 7.5, 0.3, th1.t1); bkRun(a.LF, bLF2, 7.5, th1.t1, th2.t1);
    a['3B'].run([-18.8, 21.0], 4, 0.4);
    a.C.to([0, 0.4], 0.4, 1.2);
    a.R1 = plan(LEAD.R1).run([0.4, 37.6], 7, 0.1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.3, 0.3);
    const tasks = { '2B': ['포구', '유격수에게 송구'], SS: ['2루 커버', '1루로 피벗 송구'], '1B': ['1루 커버'], P: ['1루 쪽으로 출발'], RF: ['1루 송구(2루→1루) 연장선 백업'], CF: ['2루수 타구 백업', '포구 뒤 1루→2루 연장선 백업'], LF: ['2루 송구(2루수→2루) 연장선 백업', '2루 포구 뒤 1루→3루 연장선 백업'], '3B': ['3루 커버'], C: ['홈 지킴 (주자 있음)'] };
    const roles = { '2B': 'field', SS: 'cover', '1B': 'cover', P: 'cover', RF: 'back', CF: 'back', LF: 'back', '3B': 'cover', C: 'hold' };
    return finish({
      actors: a, runners: { R1: '주자', BR: '타자' }, T1: th2.t1 + 2.2,
      backs: [{ who: 'CF', a: [0, 0.6], b: fp, to: hCF, t0: 0, t1: tF, kind: 'hit', lvl: 1 }, { who: 'LF', a: fp, b: rcv, to: bLF1, t0: tR, t1: th1.t1, lvl: 1 },
        { who: 'RF', a: pv, b: GL['1B'], to: bRF, t0: th1.t1, t1: th2.t1, lvl: 1 }, { who: 'LF', a: GL['1B'], b: B['3B'], to: bLF2, t0: th1.t1, t1: th2.t1, lvl: 2 }, { who: 'CF', a: GL['1B'], b: B['2B'], to: bCF2, t0: tF, t1: th2.t1, lvl: 2 }],
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('2B', tF, tR), th1, held('SS', th1.t1, tP), th2, held('1B', th2.t1)],
      roles, say: [{ who: 'SS', t0: 0.6, t1: 1.4, text: '2루!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 1루, 우타자. 병살 위치입니다.', lines: { '2B': '병살 위치에 섭니다.', SS: '병살 위치에 섭니다.', '1B': '1루 베이스에 붙어 견제에 대비합니다.' } },
        { t: 0, name: '타격: 2루수 땅볼', focus: ['ball', '2B', 'SS'], body: '2루수 앞으로 땅볼이 갑니다. 유격수가 2루를 커버합니다.', lines: { '2B': '포구를 준비합니다.', SS: '2루로 달려가 "2루!"를 외칩니다.', P: '1루 쪽으로 출발합니다.', CF: '2루수 뒤, 타구 길로 백업을 갑니다.', LF: '2루수→2루 송구의 연장선(좌중간 쪽)으로 갑니다.', RF: '2루→1루 송구의 연장선, 1루 뒤로 갑니다.', C: '주자가 있으니 홈을 지킵니다.' } },
        { t: tF, name: '포구 → 2루', focus: ['2B', 'SS', 'R1', 'ball'], body: '2루까지 5m가 넘으면 몸을 돌려 송구, 5m 이내면 언더 토스입니다.', lines: { '2B': '유격수 가슴으로 송구합니다.', SS: '2루 베이스 뒤쪽에서 받을 준비를 합니다.' } },
        { t: th1.t1, name: '피벗 → 1루', focus: ['SS', 'R1', '1B', 'ball'], body: '유격수는 베이스를 밟으며 1루 쪽으로 몸을 끌고 나와 던집니다. 슬라이딩을 피해 베이스 바깥으로 빠집니다.', lines: { SS: '베이스를 밟고 1루 쪽으로 나오며 송구합니다.', '1B': '베이스를 밟고 받습니다.', LF: '2루에서 세이프여도 공은 1루로 갔다가 다시 3루로 올 수 있습니다. 1루→3루 연장선으로 옮깁니다.' } },
        { t: th2.t1, name: '병살', focus: ['1B', 'BR', 'C', 'ball'], body: '아웃 두 개.', lines: { C: '빠지는 공에 대비합니다.' } },
        { t: th2.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 4-6-3은 유격수가 2루 커버. 공이 2루수 몸 쪽 깊게 오면 그냥 1루로 던져 아웃 하나만 잡습니다.' + NOTE2, lines: {} }
      ],
      tasks, checks: { ready: [{ who: 'SS', pt: rcv, t: th1.t1, label: '2루 받는 위치' }] }
    });
  }

  // ===== 무사 만루 유격수 땅볼: 6-2-3 =====
  function dp623() {
    const a = base({ '1B': [20.6, 23.2], '2B': DP['2B'], SS: DP.SS, '3B': [-19.8, 22.6] });
    const fp = [-7.6, 32.2], tF = 1.05, tR = tF + 0.35, hp = [0.15, 0.35];
    a.SS.run(fp, 4, 0.1).to(along(fp, hp, 1.0), tR, tR + 0.3);
    const th1 = throwTo(fp, [0.1, 0.9], tR, 30, { apex: 0.7, h1: 1.1 });
    a.C.to([0, -0.5], 0.1, 0.5).to(hp, 0.6, 1.2);
    const tP = th1.t1 + 0.4, pv = [1.4, 1.8];
    a.C.to(pv, th1.t1 + 0.05, tP);
    const th2 = throwTo(pv, GL['1B'], tP, 28, { apex: 0.9 });
    a.P.to([0, 16.9], -0.45, 0.1).to([-0.6, 16.8], 0.3, 0.9);
    a['1B'].run(GL['1B'], 5, 0.15);
    a['2B'].run([0.8, 38.0], 6, 0.2);
    a['3B'].run([-18.6, 20.8], 4, 0.3);
    a.RF.run([29, 25], 7, 0.3); a.CF.run([-2, 55], 7, 0.3); a.LF.run([-29, 28], 7, 0.3);
    a.R1 = plan(LEAD.R1).run([0.6, 38.8], 7, 0.1);
    a.R2 = plan(LEAD.R2).run([-19.9, 20.2], 7, 0.1);
    a.R3 = plan(LEAD.R3).run([-0.6, -1.6], 6.8, 0.1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.3, 0.3);
    const tasks = { SS: ['포구', '홈으로 송구'], C: ['홈플레이트를 밟고 받기', '1루로 송구'], P: ['마운드에서 빈 베이스 확인'], '1B': ['1루 커버'], '2B': ['2루 커버'], '3B': ['3루 커버'], RF: ['1루 뒤 백업'], CF: ['2루 뒤 백업'], LF: ['3루 뒤 백업'] };
    const roles = { SS: 'field', C: 'cover', P: 'hold', '1B': 'cover', '2B': 'cover', '3B': 'cover', RF: 'back', CF: 'back', LF: 'back' };
    return finish({
      actors: a, runners: { R1: '주자', R2: '주자', R3: '주자', BR: '타자' }, T1: th2.t1 + 2.2,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('SS', tF, tR), th1, held('C', th1.t1, tP), th2, held('1B', th2.t1)],
      roles, say: [{ who: 'C', t0: 0.4, t1: 1.3, text: '홈! 홈!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사 만루, 우타자. 모든 주자가 포스라 홈은 태그 없이 밟기만 해도 아웃입니다.', lines: { C: '홈 승부가 되면 베이스를 밟고 받습니다.', '2B': '병살 위치에 섭니다.', SS: '병살 위치에 섭니다.' } },
        { t: 0, name: '타격: 유격수 땅볼', focus: ['ball', 'SS', 'C', 'R3'], body: '무사 만루에서는 홈 병살(6-2-3)을 택합니다. 병살이 안 되어도 홈 아웃으로 실점은 막기 때문입니다.', lines: { C: '"홈! 홈!"을 외치며 홈을 밟을 준비를 합니다.' } },
        { t: tF, name: '포구 → 홈', focus: ['SS', 'C', 'R3', 'ball'], body: '포수는 1루수처럼 홈플레이트를 밟고 받습니다.', lines: { SS: '홈으로 낮게 송구합니다.', C: '홈플레이트 앞쪽 모서리를 밟고 받습니다.', P: '마운드에 남아 빈 베이스를 확인합니다.' } },
        { t: th1.t1, name: '홈 포스 → 1루', focus: ['C', 'BR', '1B', 'ball'], body: '포수는 밟은 뒤 페어 지역 안쪽으로 한 걸음 나와, 타자주자와 겹치지 않는 길로 1루에 던집니다.', lines: { C: '안쪽으로 나오며 1루로 송구합니다.', '1B': '베이스를 밟고 받습니다.' } },
        { t: th2.t1, name: '병살', focus: ['1B', 'BR', 'C', 'ball'], body: '홈과 1루에서 아웃 두 개, 실점 없음.', lines: { RF: '빠지는 공에 대비합니다.' } },
        { t: th2.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 무사 만루 땅볼은 홈 먼저. 1루까지 못 가도 홈 아웃으로 실점은 막습니다.', lines: {} }
      ],
      tasks, checks: { ready: [{ who: 'C', pt: hp, t: th1.t1, label: '홈 밟기' }] }
    });
  }

  // ===== 주자 1루 1루수 땅볼: 3-6-3 / 3-6-1 / 1루 먼저 밟고 2루 태그 =====
  function g31(v = '363') {
    const a = base({ '1B': HOLD1B, '2B': DP['2B'], SS: DP.SS });
    const rcv = [-0.4, 38.7];
    let ball, tasks, roles, say, beats, checks, T1, backs;
    a.SS.run(rcv, 6.5, 0.15);
    a['3B'].run([-18.8, 21.0], 4, 0.4);
    a.R1 = plan(LEAD.R1).run([0.3, 38.0], 7, 0.1);
    if (v === 'tag') {
      const fp = [19.0, 22.9], tF = 0.95, step = [19.3, 20.4], tS = tF + 0.5;
      a['1B'].run(fp, 5, 0.05).to(step, tF + 0.05, tS).to(along(step, rcv, 0.8), tS + 0.1, tS + 0.4);
      const th = throwTo(step, [0.2, 38.2], tS + 0.3, 26, { apex: 0.9 });
      a.SS.to([0.4, 38.0], th.t1, th.t1 + 0.2);
      a['2B'].run([9.5, 32.5], 5, 0.15);
      a.P.to([0, 16.9], -0.45, 0.15).curve([[6.5, 15.6], [12.0, 15.2]], 6.4, 0.3);
      a.C.to([0, -0.5], 0.1, 0.6);
      backs = bk(a, [{ who: 'RF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' }, { who: 'CF', a: step, b: [0.2, 38.2], d: 10, t0: th.t0, t1: th.t1 }, { who: 'LF', a: B['2B'], b: B['3B'], s: 0.4, t0: th.t0, t1: th.t1, lvl: 2 }]);
      a.BR = plan(LEAD.BR).run([18.2, 17.8], 6.3, 0.3).run([24, 16], 4, 0);
      T1 = th.t1 + 2.2;
      ball = [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 0.9, n: 3 }), held('1B', tF, tS + 0.3), th, held('SS', th.t1)];
      tasks = { '1B': ['포구 후 1루 먼저 밟기', '2루로 송구 ("태그!")'], SS: ['2루 커버', '태그 플레이'], '2B': ['1루 쪽 타구 쫓기'], P: ['1루 쪽으로 출발'], RF: ['1루수 타구 백업'], C: ['홈 지킴 (주자 있음)'], CF: ['2루 송구(1루→2루) 연장선 백업'], LF: ['2루→3루 연장선 백업'], '3B': ['3루 커버'] };
      roles = { '1B': 'field', SS: 'cover', '2B': 'back', P: 'hold', RF: 'back', C: 'hold', CF: 'back', LF: 'back', '3B': 'cover' };
      say = [{ who: '1B', t0: tS - 0.1, t1: th.t1 + 0.2, text: '태그! 태그!' }];
      beats = [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 1루, 우타자. 1루수는 베이스에 붙어 있습니다.', lines: { '1B': '1루 베이스에 붙어 견제에 대비합니다.', SS: '병살 위치에 섭니다.' } },
        { t: 0, name: '타격: 1루수 앞 땅볼', focus: ['ball', '1B', 'SS'], body: '1루 베이스 가까이로 땅볼이 갑니다.', lines: { '1B': '베이스 근처에서 포구합니다.', SS: '2루로 갑니다.' } },
        { t: tF, name: '1루 먼저 밟기', focus: ['1B', 'BR', 'R1', 'ball'], body: '베이스가 가까우면 1루를 먼저 밟아 타자주자를 잡습니다. 이 순간 1루 주자의 포스가 풀립니다.', lines: { '1B': '1루를 먼저 밟습니다.' } },
        { t: tS + 0.3, name: '2루 태그 플레이', focus: ['1B', 'SS', 'R1', 'ball'], body: '포스가 풀렸으니 2루는 태그 플레이입니다. 1루수는 "태그!"를 외치며 던집니다.', lines: { '1B': '"태그! 태그!"를 외치며 2루로 송구합니다.', SS: '베이스 앞에서 받아 주자에게 태그합니다.' } },
        { t: th.t1, name: '태그', focus: ['SS', 'R1', 'CF', 'ball'], body: '유격수는 밟는 것이 아니라 주자를 태그해야 아웃입니다.', lines: { SS: '슬라이딩 쪽으로 태그합니다.', CF: '빠지는 공에 대비합니다.' } },
        { t: th.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 1루를 먼저 밟으면 2루는 태그, 2루로 먼저 던지면 1루는 포스. 어느 쪽인지 콜로 알려 줍니다.' + NOTE2, lines: {} }
      ];
      checks = { ready: [{ who: 'SS', pt: rcv, t: th.t1, label: '2루 커버' }] };
    } else {
      const fp = [15.4, 29.6], tF = 1.75, tR = tF + 0.3;
      const pCover = v === '361';
      a['1B'].run(fp, 6.6, 0.05).to(along(fp, rcv, 0.8), tR, tR + 0.3);
      const th1 = throwTo(fp, rcv, tR, 24, { apex: 0.8 });
      const tP = th1.t1 + 0.38, pv = [0.3, 37.6];
      a.SS.to(pv, th1.t1 + 0.05, tP);
      const recv = pCover ? [19.0, 19.4] : GL['1B'];
      if (pCover) {
        a.P.to([0, 16.9], -0.45, 0.15).curve([[6.5, 15.4], [12.4, 15.0], [15.9, 16.6], [19.0, 19.4]], 6.6, 0.3);
        a['1B'].run([16.4, 27.4], 3, tR + 0.4);
      } else {
        a.P.to([0, 16.9], -0.45, 0.15).curve([[6.5, 15.6], [11.6, 15.2]], 6.4, 0.3);
        a['1B'].run(GL['1B'], 7, tR + 0.35);
      }
      a['2B'].run([10.0, 32.0], 5.5, 0.15).run([13.5, 35.5], 4, 1.9);
      const th2 = throwTo(pv, recv, tP, 27, { apex: 1.0 });
      a.C.to([0, -0.5], 0.1, 0.6);
      backs = bk(a, [{ who: 'RF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' }, { who: 'RF', a: pv, b: recv, d: 10, v: 7.5, s: tF, t0: th1.t1, t1: th2.t1 },
        { who: 'CF', a: fp, b: rcv, d: 10, t0: tR, t1: th1.t1 }, { who: 'LF', a: GL['1B'], b: B['3B'], s: 0.4, t0: th1.t1, t1: th2.t1, lvl: 2 }]);
      a.BR = plan(LEAD.BR).run([22.8, 22.8], 6.2, 0.3);
      T1 = th2.t1 + 2.2;
      const rc = pCover ? 'P' : '1B';
      ball = [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('1B', tF, tR), th1, held('SS', th1.t1, tP), th2, held(rc, th2.t1)];
      tasks = pCover
        ? { '1B': ['포구 후 2루 송구', '송구 길 비키기'], SS: ['2루 커버', '1루 커버 투수에게 송구'], P: ['1루로 달려 커버', '선과 나란히 들어가 받기'], '2B': ['1루 쪽 타구 쫓기'], RF: ['1루수 타구 백업', '포구 뒤 1루 송구(2루→1루) 연장선 백업'], C: ['홈 지킴 (주자 있음)'], CF: ['2루 송구(1루→2루) 연장선 백업'], LF: ['2루 포구 뒤 1루→3루 연장선 백업'], '3B': ['3루 커버'] }
        : { '1B': ['포구 후 2루 송구', '1루로 돌아가 받기'], SS: ['2루 커버', '1루로 피벗 송구'], P: ['1루 쪽으로 출발, 1루수 복귀 확인'], '2B': ['1루 쪽 타구 쫓기'], RF: ['1루수 타구 백업', '포구 뒤 1루 송구(2루→1루) 연장선 백업'], C: ['홈 지킴 (주자 있음)'], CF: ['2루 송구(1루→2루) 연장선 백업'], LF: ['2루 포구 뒤 1루→3루 연장선 백업'], '3B': ['3루 커버'] };
      roles = { '1B': 'field', SS: 'cover', P: pCover ? 'cover' : 'hold', '2B': 'back', RF: 'back', C: 'hold', CF: 'back', LF: 'back', '3B': 'cover' };
      say = [{ who: 'SS', t0: 0.6, t1: 1.5, text: '2루!' }, pCover ? { who: 'P', t0: th1.t1 - 0.3, t1: th2.t1, text: '1루 커버!' } : { who: '1B', t0: th1.t1, t1: th2.t1, text: '돌아간다!' }];
      beats = [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 1루, 우타자. 1루수는 베이스에 붙어 있어 1·2루간이 넓습니다.', lines: { '1B': '1루 베이스에 붙어 견제에 대비합니다.', SS: '병살 위치에 섭니다.' } },
        { t: 0, name: '타격: 1·2루간 땅볼', focus: ['ball', '1B', '2B', 'P'], body: '1루수가 베이스에서 멀리 떨어져 잡아야 하는 땅볼입니다.', lines: { '1B': '오른쪽으로 쫓아가 포구합니다.', P: '1루 쪽으로 출발합니다.', SS: '2루로 갑니다.' } },
        { t: tF, name: '포구 → 2루', focus: ['1B', 'SS', 'R1', 'ball'], body: '먼저 2루에서 1루 주자를 잡습니다(포스).', lines: { '1B': '유격수 가슴으로 송구합니다.', SS: '2루를 밟고 받습니다.', RF: '1루 뒤로 옮깁니다.' } },
        { t: th1.t1, name: pCover ? '1루는 투수가' : '1루수 복귀', focus: [rc, 'SS', 'BR', 'ball'], body: pCover ? '1루수가 돌아갈 시간이 없으면 투수가 1루를 커버합니다(3-6-1).' : '1루수가 베이스로 돌아갈 시간이 있으면 직접 돌아가 받습니다(3-6-3).', lines: pCover ? { P: '선과 나란히 들어가 1루를 밟고 받습니다.', '1B': '송구 길을 비킵니다.' } : { '1B': '1루로 돌아가 베이스를 밟습니다.', P: '1루수가 들어가니 멈춥니다.' } },
        { t: th2.t1, name: '병살', focus: [rc, 'BR', 'C', 'ball'], body: '아웃 두 개.', lines: { C: '빠지는 공에 대비합니다.' } },
        { t: th2.t1 + 1.2, name: '정리', focus: 'all', body: '핵심: 1루수가 멀리서 잡으면 2루 먼저. 1루는 돌아갈 수 있으면 1루수(3-6-3), 아니면 투수(3-6-1).' + NOTE2, lines: {} }
      ];
      checks = { ready: [{ who: 'SS', pt: rcv, t: th1.t1, label: '2루 커버' }, { who: rc, pt: recv, t: th2.t1, label: '1루 커버' }] };
    }
    return finish({ actors: a, runners: { R1: '주자', BR: '타자' }, T1, ball, roles, say, beats, tasks, checks, backs });
  }

  // ===== 주자 1·2루 3루수 땅볼: 3루 밟고 1루 (5-3) =====
  function gr12s3() {
    const a = base({ '1B': [20.6, 23.2], '2B': DP['2B'], SS: DP.SS, '3B': [-19.8, 24.4] });
    const fp = [-18.0, 23.8], tF = 0.95, st = [-18.9, 20.7], tS = tF + 0.55;
    a['3B'].run(fp, 4, 0.05).to(st, tF + 0.05, tS).to(along(st, GL['1B'], 0.8), tS + 0.1, tS + 0.4);
    const th = throwTo(st, GL['1B'], tS + 0.3, 29, { apex: 1.2 });
    a['1B'].run(GL['1B'], 5, 0.15);
    a['2B'].run([0.8, 38.2], 6, 0.2);
    a.SS.run([-14.5, 30.0], 6, 0.15);
    a.P.to([0, 16.9], -0.45, 0.1).to([-1.6, 16.2], 0.4, 1.2);
    a.C.to([0, -0.5], 0.1, 0.6);
    const backs = bk(a, [{ who: 'RF', a: st, b: GL['1B'], d: 12, v: 8, t0: th.t0, t1: th.t1 }, { who: 'LF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' },
      { who: 'LF', a: GL['1B'], b: B['3B'], s: tF, t0: tF, t1: th.t1, lvl: 2 }, { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, t0: th.t0, t1: th.t1, lvl: 2 }]);
    a.R1 = plan(LEAD.R1).run([0.6, 39.2], 7, 0.1);
    a.R2 = plan(LEAD.R2).run([-17.6, 21.6], 7, 0.1);
    a.BR = plan(LEAD.BR).run([23, 23], 6.3, 0.3);
    const tasks = { '3B': ['포구 후 3루 밟기', '1루 송구'], '1B': ['1루 커버'], '2B': ['2루 커버'], SS: ['3루수 뒤 백업'], P: ['빈 베이스 확인'], C: ['홈 지킴 (주자 있음)'], LF: ['3루수 타구 백업', '포구 뒤 1루→3루 연장선 백업'], CF: ['1루→2루 연장선 백업'], RF: ['1루 송구 연장선 백업'] };
    const roles = { '3B': 'field', '1B': 'cover', '2B': 'cover', SS: 'back', P: 'hold', C: 'hold', LF: 'back', CF: 'back', RF: 'back' };
    return finish({
      actors: a, runners: { R1: '주자', R2: '주자', BR: '타자' }, T1: th.t1 + 2.0, backs,
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('3B', tF, tS + 0.3), th, held('1B', th.t1)],
      roles, say: [{ who: '3B', t0: tF - 0.2, t1: tS + 0.3, text: '내가 밟는다!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 1·2루, 우타자. 모든 주자가 포스입니다.', lines: { '2B': '병살 위치에 섭니다.', SS: '병살 위치에 섭니다.' } },
        { t: 0, name: '타격: 3루 베이스 근처 땅볼', focus: ['ball', '3B', 'R2'], body: '3루수가 베이스 바로 옆에서 잡습니다.', lines: { '3B': '베이스 쪽으로 움직여 포구합니다.', SS: '3루수 뒤로 백업을 갑니다.' } },
        { t: tF, name: '3루 밟기', focus: ['3B', 'R2', 'ball'], body: '베이스가 가까우면 직접 3루를 밟아 2루 주자를 잡습니다(포스).', lines: { '3B': '"내가 밟는다!"를 외치며 3루를 밟습니다.' } },
        { t: tS + 0.3, name: '1루 송구', focus: ['3B', '1B', 'BR', 'ball'], body: '밟은 뒤 발을 맞춰 1루로 던집니다.', lines: { '3B': '1루수 가슴으로 송구합니다.', RF: '1루 뒤로 백업을 갑니다.' } },
        { t: th.t1, name: '병살', focus: ['1B', 'BR', 'R1', 'ball'], body: '3루와 1루에서 아웃 두 개. 1루 주자는 2루에 남습니다.', lines: { '2B': '2루로 온 주자에 대비합니다.' } },
        { t: th.t1 + 1.0, name: '정리', focus: 'all', body: '핵심: 3루수가 베이스 가까이서 잡으면 3루 밟고 1루, 멀리서 잡으면 5-4-3.' + NOTE2, lines: {} }
      ],
      tasks, checks: { ready: [{ who: '1B', pt: GL['1B'], t: th.t1, label: '1루 커버' }] }
    });
  }

  // ===== 주자 2루 3루수 땅볼: 주자 묶고 1루, 유격수 3루 커버 =====
  function gr2b() {
    const a = base();
    const fp = [-16.8, 29.0], tF = 1.15, tLook = tF + 0.12, tR = tF + 0.75;
    a['3B'].run(fp, 5, 0.1).to([-16.7, 28.8], tLook, tLook + 0.3).to(along(fp, GL['1B'], 1.0), tR, tR + 0.35);
    a.SS.curve([[-19.8, 31.0], [-18.8, 21.6]], 7, 0.15);
    a['2B'].run([0.8, 38.0], 6, 0.3);
    a['1B'].run(GL['1B'], 6, 0.25);
    a.P.to([0, 16.9], -0.45, 0.15).run([-15.5, 4.5], 6, 0.5);
    a.C.to([0, -0.5], 0.1, 0.6);
    const th = throwTo(fp, GL['1B'], tR, 29, { apex: 1.1 });
    const backs = bk(a, [{ who: 'RF', a: fp, b: GL['1B'], d: 12, v: 8, t0: tR, t1: th.t1 }, { who: 'CF', a: GL['1B'], b: B['2B'], d: 9, t0: tR, t1: th.t1, lvl: 2 },
      { who: 'LF', a: [0, 0.6], b: fp, d: 10, t1: tF, kind: 'hit' }, { who: 'LF', a: GL['1B'], b: B['3B'], s: tF, t0: tF, t1: th.t1, lvl: 2 }]);
    a.R2 = plan(LEAD.R2).to([-5.0, 34.0], 0.05, 0.6).to([-3.0, 35.8], tLook, tLook + 0.6);
    a.BR = plan(LEAD.BR).run([23, 23], 6.4, 0.3);
    const tasks = { '3B': ['포구 후 주자를 보고 묶기', '1루 송구'], SS: ['비어 있는 3루 커버'], '2B': ['2루 커버'], '1B': ['1루 커버', '아웃 후 3루 확인'], P: ['3루–홈 사이 파울 지역 백업'], C: ['홈 지킴 (주자 있음)'], RF: ['1루 송구 연장선 백업'], CF: ['1루→2루 연장선 백업'], LF: ['3루수 타구 백업', '포구 뒤 1루→3루 연장선 백업'] };
    const roles = { '3B': 'field', SS: 'cover', '2B': 'cover', '1B': 'cover', P: 'back', C: 'hold', RF: 'back', CF: 'back', LF: 'back' };
    return finish({
      actors: a, runners: { R2: '주자', BR: '타자' }, T1: th.t1 + 2.2, backs, looks: [{ who: '3B', t0: tF, t1: tR - 0.15, at: [-3.0, 35.8] }],
      ball: [pitch(), ground([0, 0.6], fp, 0.02, tF, { hop: 1.0, n: 3 }), held('3B', tF, tR), th, held('1B', th.t1)],
      roles, say: [{ who: 'SS', t0: tF - 0.3, t1: tF + 0.7, text: '3루 들어간다!' }],
      beats: [
        { t: -1.6, name: '상황 확인', focus: 'infield', body: '무사·1사 주자 2루, 우타자. 2루 주자는 포스가 아닙니다.', lines: { SS: '2루 주자를 견제합니다.' } },
        { t: 0, name: '타격: 3루수 땅볼', focus: ['ball', '3B', 'SS', 'R2'], body: '3루수가 앞으로 나와 잡으면 3루가 빕니다.', lines: { '3B': '앞으로 나와 포구합니다.', SS: '비어 있는 3루로 달려갑니다.' } },
        { t: tF, name: '주자 묶기', focus: ['3B', 'R2', 'SS', 'ball'], body: '주자 묶기: 3루수는 포구 후 2루 주자를 한 번 쳐다봐 귀루시킵니다. 그사이 유격수가 3루에 들어옵니다.', lines: { '3B': '주자 묶기: 공을 든 채 2루 주자를 쳐다봅니다.', SS: '"3루 들어간다!"를 외치며 3루를 커버합니다.' } },
        { t: tR, name: '1루 송구', focus: ['3B', '1B', 'BR', 'ball'], body: '주자가 돌아가면 1루로 던집니다. 주자가 크게 뛰쳐나왔으면 3루에 들어온 유격수와 협공합니다.', lines: { '3B': '1루로 송구합니다.' } },
        { t: th.t1, name: '1루 아웃, 3루 확인', focus: ['1B', 'R2', 'SS', 'ball'], body: '1루수는 아웃 후 바로 3루를 봅니다.', lines: { '1B': '아웃 후 3루 쪽을 봅니다.', SS: '3루에서 송구에 대비합니다.' } },
        { t: th.t1 + 1.4, name: '정리', focus: 'all', body: '핵심: 3루수 땅볼도 주자를 묶은 뒤 1루. 3루수가 나가면 유격수가 3루를 채웁니다.' + NOTE2, lines: {} }
      ],
      tasks, checks: { ready: [{ who: 'SS', pt: [-18.8, 21.6], t: th.t1 + 0.6, label: '3루 커버' }] }
    });
  }

  BTM._m = { g31, gr12s3, gr2b, single0, g3b, g2b, gr2, grIn, gr12, g463, dp623, ofBack, fill, NOTE2, T3 };
})();
