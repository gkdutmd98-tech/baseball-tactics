/* 규칙 탭 장면: 플레이 탭과 같은 엔진으로 그린다. 도서관·퀴즈·자동검사 목록(CATALOG)에는 넣지 않는다.
   주자 라벨은 1·2·3(타자주자는 '타'), 심판 콜은 say{at}, 아웃 표시는 runOut, 구역은 zones. */
(function () {
  const BTM = window.BTM;
  const { B, GL, DEF, LEAD, POS, plan, pitch, ground, fly, held, throwTo, along, beyond, D, posAt } = BTM;
  const { base } = BTM._b;
  const UMP = { H: [-1.2, -2.6], '1B': [24.5, 15.5], '2B': [-4, 44], '3B': [-24.5, 15.5] };
  const CAT = { H: [-1, -1.5], '1B': [14, 11], '2B': [-2, 43], '3B': [-14, 11] };
  const call = (where, t0, text, dur = 2.2) => ({ who: null, at: CAT[where] || where, t0, t1: t0 + dur, text });
  const RL = { R1: '1', R2: '2', R3: '3', BR: '타' };
  function make(o) {
    const sc = Object.assign({ T0: -0.9, say: [], backs: [], roles: {}, tasks: {}, checks: {}, gaze: [] }, o);
    sc.runners = {}; for (const k of Object.keys(o.run || {})) { sc.runners[k] = RL[k]; sc.actors[k] = o.run[k]; }
    for (const k of POS) if (!sc.roles[k]) sc.roles[k] = 'hold';
    sc.umps = [];
    sc.events = BTM.events(sc); sc.lint = BTM.lint(sc);
    return sc;
  }
  const off = (k) => [k === 'R1' ? 'walk' : 'walk'];
  // 아웃된 주자가 파울 지역 쪽으로 걸어 나감
  const walkOff = (p, t, to = [30, 6]) => p.run(to, 2.2, t);

  // ---------- 1. 인필드 플라이 ----------
  function ifly(v) {
    const a = base(); const cp = [-7.5, 29], tC = 3.3;
    a.SS.run(cp, 4.5, 0.4); a['2B'].run(GL['2B'], 5, 0.4); a['3B'].run([-19.6, 22.4], 4, 0.5); a['1B'].run([18.6, 21.8], 4, 0.5); a.P.run([-3, 22], 3, 0.6);
    const R1 = plan(LEAD.R1).run([14.6, 24.4], 3, 0.3), R2 = plan(LEAD.R2).run([-6.5, 32.6], 3, 0.3), BR = plan(LEAD.BR).run([12, 12], 6.5, 0.2);
    walkOff(BR, 2.4, [26, 8]);
    const ball = [pitch(), fly([0, 0.8], cp, 0, tC, 26)];
    const say = [call('H', 0.9, '인필드 플라이! 타자 아웃', 2.4)];
    let beats, tasks, roles = { SS: 'field', '2B': 'cover', '3B': 'cover', '1B': 'cover' }, T1, runOut = { BR: 0.9 };
    if (v === 'drop') {
      const tP = 4.1, th = throwTo(cp, GL['3B'], tP + 0.2, 24);
      ball.push(ground(cp, [-6.6, 27.6], tC, tC + 0.6, { hop: 0.5, n: 1.5 }), held('SS', tP, tP + 0.2), th, held('3B', th.t1));
      R2.run([-6.5, 32.6], 1, tC).run(GL['3B'].map((x, i) => x + (i ? 0.9 : -0.2)), 7, tC + 0.15);
      const tArr = R2.end()[0]; a['3B'].to([-18.9, 21.2], th.t1, th.t1 + 0.2); walkOff(R2, tArr + 0.5, [-28, 8]);
      R1.run(B['1B'], 4, tC + 0.2); a.SS.run(cp.map((x, i) => x + (i ? -1.4 : 0.9)), 3, tC).run(cp, 3, tP + 0.3);
      runOut.R2 = tArr; T1 = tArr + 2.4; say.push({ who: '3B', t0: tArr - 0.3, t1: tArr + 1.4, text: '태그!' }, call('3B', tArr + 0.1, '아웃!', 1.8));
      tasks = { SS: ['포구 실패 → 공 줍기', '3루 송구'], '3B': ['3루 베이스 커버', '주자 태그(포스 아님)'], '2B': ['2루 커버'] };
      roles['3B'] = 'cover';
      beats = [
        { t: -0.9, name: '상황: 1사 1·2루', focus: 'all', body: '1사 1·2루. 인필드 플라이 조건(2아웃 전, 주자 1·2루 또는 만루)이 갖춰졌어요.', lines: { SS: '높은 뜬공이 오면 내가 잡는다고 크게 콜합니다.' } },
        { t: 0.4, name: '높은 내야 뜬공', focus: ['ball', 'SS'], body: '유격수 앞으로 높이 뜬 공. 내야수가 평범하게 잡을 수 있는 공이라 심판이 "인필드 플라이"를 선언해요. 이 순간 타자는 아웃이에요.', lines: { SS: '공 밑으로 가서 잡을 준비를 합니다.' } },
        { t: tC, name: '공을 놓침', focus: ['ball', 'SS', 'R2'], body: '유격수가 공을 떨어뜨렸어요. 그래도 타자는 이미 아웃이라 주자는 밀려서 뛸 필요가 없어요(포스 해제). 2루 주자가 착각해 3루로 뜁니다.', lines: { SS: '바로 공을 줍습니다. 떨어뜨렸다고 끝난 게 아닙니다.', '3B': '3루 베이스로 들어가 송구를 받습니다.' } },
        { t: tP + 0.2, name: '3루 송구', focus: ['SS', '3B', 'R2', 'ball'], body: '유격수가 3루로 던져요. 포스가 아니므로 베이스를 밟는 것만으로는 아웃이 안 되고 주자를 태그해야 해요.', lines: { '3B': '공을 받고 들어오는 주자를 태그합니다.' } },
        { t: tArr, name: '태그 아웃', focus: ['3B', 'R2'], body: '3루수가 주자를 태그해 아웃. 2루 주자는 그냥 2루에 있었으면 안전했어요.', lines: {} },
        { t: tArr + 1.2, name: '정리', focus: 'all', body: '인필드 플라이가 선언되면 공을 놓쳐도 타자는 아웃. 주자는 뛰어도 되고 안 뛰어도 돼요. 수비는 놓친 공으로 아웃을 잡으려면 반드시 태그해야 해요.', lines: {} }
      ];
    } else {
      ball.push(held('SS', tC));
      R1.run(B['1B'], 3.5, tC - 0.6); R2.run(GL['2B'].map((x, i) => x + (i ? -0.4 : -0.6)), 3.5, tC - 0.6);
      T1 = tC + 3; say.push({ who: 'SS', t0: 1.4, t1: 3, text: '내 공!' });
      tasks = { SS: ['포구'], '2B': ['2루 커버'] };
      beats = [
        { t: -0.9, name: '상황: 1사 1·2루', focus: 'all', body: '1사 1·2루. 인필드 플라이 조건이 갖춰진 상황이에요.', lines: {} },
        { t: 0.4, name: '선언', focus: ['ball', 'SS'], body: '높은 내야 뜬공에 심판이 "인필드 플라이"를 선언. 타자는 이 순간 아웃이에요.', lines: { SS: '"내 공!" 콜하고 공 밑으로 갑니다.' } },
        { t: tC - 0.6, name: '주자는 귀루', focus: ['R1', 'R2'], body: '주자들은 베이스로 돌아가요. 공을 잡으면 평범한 뜬공처럼 리터치 의무가 생겨요.', lines: {} },
        { t: tC, name: '포구', focus: ['SS', 'ball'], body: '유격수가 잡았어요. 베이스를 떠났던 주자가 돌아가 밟기 전에 공이 베이스로 가면 아웃(리터치 어필)이 될 수 있어요.', lines: { SS: '잡은 뒤 리터치 못 한 주자가 있는지 봅니다.' } },
        { t: tC + 1.5, name: '정리', focus: 'all', body: '그래서 수비는 인필드 플라이라도 공을 잡는 게 기본이에요. 일부러 떨어뜨려 병살을 노려도 타자는 이미 아웃이라 소용없어요.', lines: {} }
      ];
    }
    return make({ actors: a, run: { R1, R2, BR }, ball, say, beats, tasks, roles, T1, runOut });
  }

  // ---------- 2. 포수 타격방해 ----------
  function ci(v) {
    const a = base({ C: [0, -0.5] }); const cp = [-8, 86], tC = 3.9;
    a.C.to([0, -0.5], -0.45, 0).to([0, -1.2], 0.3, 0.6);
    a.CF.run(cp, 5, 0.3); a.SS.run([-4, 50], 6, 0.6); a.LF.run([-20, 75], 5, 0.5);
    const th = throwTo(cp, [-4, 50], tC + 0.5, 28);
    const R3 = plan(B['3B'].map((x, i) => x + (i ? -0.6 : 0.4))).run([-17.6, 17.6], 2, 0.2).run([-19, 19], 2, tC - 0.8);
    const BR = plan(LEAD.BR).run([18, 18.5], 6.5, 0.25).run([22, 28], 5, 3.2);
    const ball = [pitch(), fly([0, 0.8], cp, 0, tC, 34), held('CF', tC, tC + 0.5), th, held('SS', th.t1)];
    R3.run(B.H.map((x, i) => x + (i ? 0.3 : -0.4)), 7, tC + 0.05); const tS = R3.end()[0];
    const say = [{ who: 'C', t0: 0, t1: 1.6, text: '(미트에 배트가 닿음)' }, call('H', 0.2, '타격방해! (플레이는 계속)', 2.6)];
    const runOut = {}; let beats, T1;
    if (v === 'sf') {
      walkOff(BR, tC + 0.4, [26, 8]); runOut.BR = tC; T1 = tS + 3.4;
      say.push(call('H', tS + 0.6, '공격팀 선택: 득점 인정, 타자 아웃', 2.6));
    } else {
      R3.run(B['3B'], 3, tS + 0.8); BR.run(B['1B'], 3, tS + 0.8); T1 = tS + 6.5;
      say.push(call('H', tS + 0.6, '방해 적용: 타자 1루, 3루 주자는 3루로', 2.8));
    }
    beats = [
      { t: -0.9, name: '상황: 1사 3루', focus: 'all', body: '1사 3루. 포수가 공을 빨리 잡으려고 미트를 타자 쪽으로 내밀고 있어요.', lines: { C: '미트를 너무 앞으로 내밀면 배트에 닿습니다.' } },
      { t: 0, name: '방해 순간', focus: ['C', 'BR'], body: '스윙한 배트가 포수 미트에 닿았어요. 심판은 방해를 선언하지만 플레이를 바로 멈추지 않고 결과를 지켜봐요.', lines: { C: '방해가 나도 공은 살아 있습니다. 끝까지 플레이합니다.' } },
      { t: 1.2, name: '외야 뜬공', focus: ['CF', 'ball', 'R3'], body: '타구는 깊은 중견수 뜬공. 3루 주자는 태그업을 준비해요.', lines: { CF: '잡고 바로 중계에게 던집니다.' } },
      { t: tC, name: '포구 → 태그업', focus: ['CF', 'R3'], body: '중견수가 잡는 순간 3루 주자가 출발해 홈을 밟아요. 플레이 결과만 보면 "희생플라이 1점, 타자 아웃"이에요.', lines: {} },
      { t: tS + 0.6, name: v === 'sf' ? '공격팀이 결과를 선택' : '방해 적용', focus: 'all', body: v === 'sf' ? '타자가 1루에 못 갔으니 공격팀 감독이 고를 수 있어요. 1점이 더 중요하면 "플레이 결과(득점, 타자 아웃)"를 선택해요.' : '방해를 적용하면 타자는 1루로 가고, 3루 주자는 포스도 도루도 아니었으므로 3루로 돌아가요. 득점은 없어요.', lines: {} },
      { t: T1 - 1, name: '정리', focus: 'all', body: '타격방해: 타자 1루, 포스되거나 도루 중이던 주자만 진루. 타자가 1루에 가고 모든 주자가 한 베이스 이상 갔으면 그냥 플레이 결과 인정, 아니면 공격팀이 선택해요.', lines: {} }
    ];
    return make({ actors: a, run: { R3, BR }, ball, say, beats, tasks: { C: ['미트 위치 주의', '방해 뒤에도 끝까지 플레이'], CF: ['포구', '중계 송구'] }, roles: { C: 'hold', CF: 'field', SS: 'cut' }, T1, runOut });
  }

  // ---------- 3. 주자 겹침 태그 ----------
  function two(v) {
    const a = base(); const gp = [0.6, 13.6], tF = 0.95;
    a.P.run(gp, 4, 0.1); a['1B'].run(GL['1B'], 6, 0.25); a['3B'].run(GL['3B'], 5, 0.3); a.SS.run([-6.5, 33], 5, 0.3).run([-3.4, 36.2], 6, 2.2);
    a['2B'].run([8, 33], 4, 0.4); a.C.run([1.5, 6], 4, 0.6);
    const t1 = throwTo(gp, GL['1B'], tF + 0.35, 24);
    const BR = plan(LEAD.BR).run(B['1B'], 6.4, 0.25); const tBR = BR.end()[0];
    const R1 = plan(LEAD.R1).run([1.6, 37.4], 6.8, 0.15);
    const R2 = plan(LEAD.R2).run([-12.5, 26.2], 7, 0.1).run([-13.6, 25], 3, 2.3);
    const t2 = throwTo(GL['1B'], GL['3B'], t1.t1 + 0.4, 27);
    R2.run([-12, 26.7], 3, t2.t0 - 0.1).run([-1.8, 38.4], 6.8, t2.t0 + 0.25); const tR2 = R2.end()[0];
    a['3B'].run([-11, 28.4], 6, t2.t1 + 0.1);
    const t3 = throwTo(posAt(a['3B'].w, t2.t1 + 1.1), [-3.4, 36.2], t2.t1 + 1.1, 22);
    const tTag1 = Math.max(tR2, t3.t1) + 0.8, tTag2 = tTag1 + 0.9;
    const trail = 'R1', lead = 'R2';
    a.SS.to([1.6, 35.6], tTag1 - 0.75, tTag1).to([-1.6, 36.4], tTag2 - 0.5, tTag2);
    walkOff(R1, tTag2 + 1.6, [12, 52]); walkOff(BR, tBR + 0.6, [26, 8]);
    const ball = [pitch(), ground([0, 0.6], gp, 0.02, tF, { hop: 0.9, n: 2.5 }), held('P', tF, t1.t0), t1, held('1B', t1.t1, t2.t0), t2, held('3B', t2.t1, t3.t0), t3, held('SS', t3.t1)];
    const say = [call('1B', t1.t1 + 0.05, '아웃!', 1.4), { who: '1B', t0: t1.t1 + 0.2, t1: t2.t0 + 0.4, text: '3루 간다!' }, { who: 'SS', t0: tTag1 - 0.5, t1: tTag1 + 0.6, text: '뒤 주자 태그' }, { who: 'SS', t0: tTag2 - 0.1, t1: tTag2 + 0.9, text: '앞 주자도 태그' }, call('2B', tTag2 + 0.5, '1루에서 온 주자 아웃!', 2.4)];
    const beats = [
      { t: -0.9, name: '상황: 1사 1·2루', focus: 'all', body: '1사 1·2루, 투수 앞 땅볼이 나와요.', lines: {} },
      { t: tF, name: '1루 아웃 → 포스 해제', focus: ['P', '1B', 'BR'], body: '투수가 1루로 던져 타자주자가 먼저 아웃. 이제 1루 주자와 2루 주자는 밀려서 갈 이유가 없어요(포스 해제).', lines: { '1B': '타자 아웃을 잡고 3루 쪽 주자를 봅니다.' } },
      { t: t2.t0, name: '2루 주자 귀루', focus: ['R2', '3B', 'ball'], body: '3루로 크게 나온 2루 주자에게 1루수가 3루로 던져요. 주자는 2루로 돌아가고, 그사이 1루 주자도 2루에 도착했어요.', lines: { '3B': '주자를 2루 쪽으로 몰고 유격수에게 던집니다.' } },
      { t: tR2, name: '두 주자가 2루 위에', focus: ['R1', 'R2', 'SS'], body: '두 주자가 모두 2루 베이스를 밟고 있어요. 베이스는 원래 앞 주자(2루 주자) 것이에요. 포스가 아니니 아웃이 될 쪽은 뒤 주자(1루에서 온 주자)예요.', lines: { SS: '공을 받아 두 주자를 모두 태그합니다.' } },
      { t: tTag1, name: '① 뒤 주자 먼저', focus: ['SS', 'R1'], body: '아웃이 될 뒤 주자를 먼저 태그해 아웃 하나를 확실히 잡아요.', lines: {} },
      { t: tTag2, name: '② 앞 주자도', focus: ['SS', 'R2'], body: '이어서 앞 주자도 태그해요. 판정은 심판이 하니 둘 다 태그하는 게 안전해요. 앞 주자가 착각해 베이스를 떠나면 다시 태그해 아웃을 하나 더 잡아요.', lines: {} },
      { t: tTag2 + 1.4, name: '정리', focus: 'all', body: '포스가 아니면 뒤 주자, 포스 상황이면 앞 주자가 아웃이에요. 헷갈리면 순서보다 "둘 다 태그"가 먼저예요.', lines: {} }
    ];
    return make({ actors: a, run: { R1, R2, BR }, ball, say, frame: [-25, 25, 6, 46], beats, tasks: { P: ['포구', '1루 송구'], '1B': ['1루 커버', '3루 송구'], '3B': ['3루 커버', '주자 몰기 → 2루 송구'], SS: ['2루 커버', '두 주자 모두 태그'] }, roles: { P: 'field', '1B': 'cover', '3B': 'cover', SS: 'cover' }, T1: tTag2 + 3, runOut: { BR: t1.t1, R1: tTag2 + 0.5 } });
  }

  // ---------- 4. 주루방해 ----------
  function obs(v) {
    if (v === 'b') {
      const a = base(); const gp = [-30, 52], tF = 1.9;
      a.LF.run(gp, 6, 0.2); a.SS.run([-14, 34], 5, 0.4); a['3B'].run([-21.2, 21], 4, 0.3); a.C.run([0, 0.4], 3, 0.8); a.P.run([-6, 3], 6, 0.5);
      const R2 = plan(LEAD.R2).run([-20.6, 20.6], 7.2, 0.05); const tHit = R2.end()[0];
      R2.run([-19.4, 19.6], 1.6, tHit).run([-0.6, 1.2], 7.2, tHit + 0.75); const tH = R2.end()[0];
      const BR = plan(LEAD.BR).run(beyond(B.H, B['1B'], 2), 6.4, 0.25);
      const th = throwTo(gp, [0, 0.9], tF + 0.5, 30);
      const ball = [pitch(), ground([0, 0.6], gp, 0.02, tF, { hop: 1, n: 3 }), held('LF', tF, th.t0), th, held('C', th.t1)];
      const tagT = Math.max(th.t1, tH) + 0.05;
      const say = [{ who: '3B', t0: tHit - 0.3, t1: tHit + 1.1, text: '(공 없이 길을 막음)' }, call('3B', tHit, '주루방해! (플레이 계속)', 2.4), call('H', tagT + 0.2, '아웃… → 주루방해로 홈 인정', 3)];
      const beats = [
        { t: -0.9, name: '상황: 주자 2루', focus: 'all', body: '주자 2루, 좌전 안타가 나와요.', lines: {} },
        { t: tHit - 0.4, name: '3루에서 부딪힘', focus: ['R2', '3B'], body: '공을 갖지 않은 3루수가 주로에 서 있어 3루를 돌던 주자와 부딪혔어요. 이 주자에게는 지금 플레이(송구·태그)가 없어서 심판은 방해만 알리고 플레이를 계속 봐요.', lines: { '3B': '공이 없을 때는 주로에서 비켜서야 합니다.' } },
        { t: th.t0, name: '홈 승부', focus: ['LF', 'C', 'R2', 'ball'], body: '좌익수가 홈으로 던졌고, 주자는 부딪힌 만큼 늦어서 홈에서 태그됐어요.', lines: { C: '태그합니다. 판정은 심판이 정리합니다.' } },
        { t: tagT + 0.2, name: '심판 판단', focus: 'all', body: '플레이가 끝난 뒤 심판이 "방해가 없었으면 어디까지 갔을까"를 판단해요. 충분히 홈에 들어올 수 있었다고 보면 득점을 인정해요.', lines: {} },
        { t: tagT + 2.6, name: '정리', focus: 'all', body: '플레이가 없는 주자에 대한 주루방해는 플레이가 끝난 뒤 심판이 진루를 정해요. 공 없는 수비수는 베이스 앞·주로에 서 있지 않아야 해요.', lines: {} }
      ];
      return make({ actors: a, run: { R2, BR }, ball, say, beats, tasks: { '3B': ['3루 커버(주로 비우기)'], LF: ['포구', '홈 송구'], C: ['홈 커버'] }, roles: { LF: 'field', C: 'cover', '3B': 'cover' }, T1: tagT + 4.4 });
    }
    // A형: 런다운 중 공 없는 1루수와 충돌
    const a = base({ '1B': [19.9, 18.9] }); const T0 = -0.6;
    const R1 = plan([17.5, 21.3]).run([12, 26.8], 5, 0.4).run([15.6, 23.2], 5, 2.6);
    const p1 = throwTo([0, 18.44], [19.3, 19.7], -0.2, 25), r1 = throwTo([19.3, 19.7], [6.5, 31.7], 1.1, 20);
    a.P.run([0.4, 17.8], 2, -0.5); a['2B'].run([6.5, 31.7], 6, -0.2); a.SS.run([-0.6, 37.6], 6, 0.2); a.RF.run([28, 40], 6, 0.2);
    a['1B'].run([16.5, 22.2], 4, 1.4);
    const ball = [p1, held('1B', p1.t1, r1.t0), r1, held('2B', r1.t1)];
    a['2B'].run([10.5, 27.8], 5, r1.t1 + 0.2);
    const tHit = 3.15; R1.run([16.4, 22.4], 2, tHit - 0.2);
    const say = [{ who: '1B', t0: tHit - 0.4, t1: tHit + 1, text: '(공 없이 막고 서 있음)' }, call('1B', tHit, '주루방해! 볼데드', 1.8), call('2B', tHit + 1.6, '1루 주자 2루로', 2.4)];
    R1.run(GL['2B'].map((x, i) => x + (i ? -0.6 : 0.6)), 2.6, tHit + 1.4);
    const beats = [
      { t: T0, name: '상황: 주자 1루 견제', focus: 'all', body: '투수가 1루로 견제했고, 크게 나와 있던 1루 주자가 1·2루 사이 런다운에 걸렸어요.', lines: {} },
      { t: r1.t0, name: '1루수가 송구', focus: ['1B', '2B', 'R1'], body: '1루수가 2루수에게 공을 던졌어요. 던진 뒤에도 1루수는 주로 위에 그대로 서 있어요.', lines: { '1B': '던진 뒤에는 주로 밖으로 비켜서야 합니다.' } },
      { t: tHit, name: '부딪힘 = 주루방해', focus: ['1B', 'R1'], body: '1루로 돌아오던 주자가 공 없는 1루수와 부딪혔어요. 이 주자에게 바로 플레이(런다운)가 이뤄지고 있었으므로 즉시 볼데드예요.', lines: {} },
      { t: tHit + 1.4, name: '진루 인정', focus: ['R1'], body: '방해받은 주자는 방해 당시 베이스에서 최소 1개를 더 받아요. 1루 주자는 2루로 가요.', lines: {} },
      { t: tHit + 3.6, name: '정리', focus: 'all', body: '그 주자에게 플레이가 진행 중일 때의 주루방해는 즉시 볼데드 + 최소 1개 진루. 런다운에서 공을 던진 수비수는 곧바로 주로 밖으로 빠져요.', lines: {} }
    ];
    return make({ actors: a, run: { R1 }, ball, say, beats, T0, tasks: { '1B': ['견제 포구', '송구 뒤 주로 비우기'], '2B': ['런다운'] }, roles: { '1B': 'field', '2B': 'cover', SS: 'cover' }, T1: tHit + 5, ballStart: [0.4, 18.2] });
  }

  // ---------- 5. 수비방해 ----------
  function intf(v) {
    if (v === 'bat') {
      const a = base({ '2B': [7.5, 36] }); const R1 = plan(LEAD.R1).run(along(B['1B'], B['2B'], 26.3), 7, -0.45);
      a.SS.run([-0.6, 38], 6.5, -0.2); a['2B'].run([9, 31], 3, 0.2); a.CF.run([-2, 62], 5, 0.4);
      const BR = plan([0.9, -0.3]).to([0.9, -0.3], 0, 0.05).run([-0.6, -0.4], 1.5, 0.15).run([-0.7, -0.45], 1, 0.6);
      a.C.to([0, -1.2], 0, 0.15).to([0.1, -0.6], 0.15, 0.5);
      const th = throwTo([0, -0.4], [-0.3, 37.9], 0.75, 30);
      const ball = [pitch(), held('C', 0, th.t0), th, held('SS', th.t1)];
      const tR = R1.end()[0];
      R1.run(B['1B'], 3, tR + 1.2);
      walkOff(BR, 2.2, [-12, -6]);
      const say = [{ who: null, at: [1.5, 2.2], t0: 0.15, t1: 1.6, text: '(타자가 송구 길을 막음)' }, call('H', 0.6, '수비방해! 타자 아웃', 2.4), call('2B', tR + 0.6, '주자 1루로', 2)];
      const beats = [
        { t: -0.9, name: '상황: 주자 1루 도루', focus: 'all', body: '1루 주자가 도루를 시작했고, 타자는 공을 그냥 봤어요.', lines: {} },
        { t: 0.15, name: '타자가 막음', focus: ['BR', 'C'], body: '타자가 홈플레이트 앞쪽으로 움직여 포수의 2루 송구를 방해했어요.', lines: { C: '방해가 있어도 던질 수 있으면 던집니다. 주자를 잡으면 그 아웃이 인정돼요.' } },
        { t: th.t1, name: '판정', focus: ['SS', 'R1'], body: '주자는 세이프였지만, 타자의 수비방해로 타자 아웃, 주자는 원래 베이스(1루)로 돌아가요.', lines: {} },
        { t: tR + 2.4, name: '정리', focus: 'all', body: '타자가 포수의 플레이를 방해하면 타자 아웃, 주자는 원위치. 포수가 그래도 주자를 잡아내면 그 아웃이 인정되고 방해는 따로 적용하지 않아요.', lines: {} }
      ];
      return make({ actors: a, run: { R1, BR }, ball, say, beats, tasks: { C: ['도루 저지 송구'], SS: ['2루 커버'] }, roles: { C: 'field', SS: 'cover' }, T1: tR + 4, runOut: { BR: 0.6 } });
    }
    const a = base(); const gp = [-8.5, 33.5], tF = 1.25;
    a.SS.run(gp, 4, 0.15); a['3B'].run(GL['3B'], 5, 0.4); a['2B'].run(GL['2B'], 5, 0.4); a['1B'].run(GL['1B'], 6, 0.3);
    const R2 = plan(LEAD.R2).run([-6.8, 32.6], 6.5, 0.05); const tHit = R2.end()[0];
    R2.run([-7.6, 32.8], 1, tHit);
    const BR = plan(LEAD.BR).run(B['1B'], 6.4, 0.25);
    const ball = [pitch(), ground([0, 0.6], [-8.1, 33.1], 0.02, tF, { hop: 0.9, n: 3 }), held('SS', tF + 0.05)];
    walkOff(R2, tHit + 1, [-26, 46]);
    const say = [call('2B', tHit + 0.1, '수비방해! 주자 아웃, 볼데드', 2.6), call('1B', tHit + 1.5, '타자 1루', 1.8)];
    const beats = [
      { t: -0.9, name: '상황: 주자 2루', focus: 'all', body: '주자 2루, 유격수 쪽 땅볼.', lines: {} },
      { t: 0.6, name: '수비 우선권', focus: ['SS', 'R2', 'ball'], body: '타구를 처리하려는 수비수에게는 우선권이 있어요. 주자는 그 앞을 가로지르지 말고 뒤로 돌아가야 해요.', lines: { SS: '주자를 피해 돌지 말고 공에 집중합니다.' } },
      { t: tHit, name: '부딪힘', focus: ['SS', 'R2'], body: '2루 주자가 땅볼을 잡으려던 유격수와 부딪혔어요. 주자 아웃, 즉시 볼데드.', lines: {} },
      { t: tHit + 1.5, name: '나머지 정리', focus: ['BR'], body: '타자는 1루에 가고(안타로 기록), 다른 주자가 있었다면 포스된 경우만 진루, 나머지는 원래 베이스예요.', lines: {} },
      { t: tHit + 3, name: '정리', focus: 'all', body: '타구 처리하는 수비수를 방해하면 방해한 사람이 아웃. 병살을 막으려고 일부러 방해하면 타자까지 아웃시킬 수 있어요.', lines: {} }
    ];
    return make({ actors: a, run: { R2, BR }, ball, say, beats, tasks: { SS: ['땅볼 처리(우선권)'] }, roles: { SS: 'field', '1B': 'cover', '3B': 'cover' }, T1: tHit + 4.4, runOut: { R2: tHit } });
  }

  // ---------- 6. 어필 ----------
  function appeal() {
    const a = base(); const cp = [-6, 80], tC = 3.6;
    a.CF.run(cp, 4, 0.3); a.SS.run([-6, 48], 5, 0.6); a['3B'].run(GL['3B'], 4, 0.6); a.C.run([0, 0.4], 3, 2.6); a.P.run([0.8, 16], 3, 0.6);
    const R3 = plan(B['3B'].map((x, i) => x + (i ? -0.5 : 0.4))).run([-17, 17.1], 1.5, 0.3);
    const tGo = tC - 0.9; R3.run(B.H.map((x, i) => x + (i ? 0.3 : -0.5)), 7, tGo); const tS = R3.end()[0];
    walkOff(R3, tS + 0.8, [-14, -6]);
    const BR = plan(LEAD.BR).run([17, 17.2], 6, 0.25); walkOff(BR, tC + 0.3, [26, 8]);
    const t1 = throwTo(cp, [-5, 48], tC + 0.5, 28), t2 = throwTo([-5, 48], [0.6, 17], t1.t1 + 0.7, 18);
    a.P.run([0.6, 17], 2, t1.t1);
    const t3 = throwTo([0.4, 16.6], GL['3B'], t2.t1 + 1.6, 22);
    a.P.to([0.4, 16.6], t2.t1 + 1.0, t2.t1 + 1.3);
    const ball = [pitch(), fly([0, 0.8], cp, 0, tC, 30), held('CF', tC, t1.t0), t1, held('SS', t1.t1, t2.t0), t2, held('P', t2.t1, t3.t0), t3, held('3B', t3.t1)];
    const tApp = t3.t1 + 0.4;
    const say = [{ who: '3B', t0: tGo, t1: tGo + 1.6, text: '일찍 떠났다!' }, { who: 'P', t0: t2.t1 + 0.8, t1: t2.t1 + 2, text: '(투수판에서 발 빼고)' }, { who: '3B', t0: t3.t1, t1: tApp + 1.4, text: '어필! 일찍 출발했어요' }, call('3B', tApp + 0.5, '아웃! 득점 취소', 2.6)];
    const beats = [
      { t: -0.9, name: '상황: 1사 3루', focus: 'all', body: '1사 3루, 깊은 중견수 뜬공.', lines: { '3B': '3루 주자 발이 포구 순간까지 붙어 있는지 봅니다.' } },
      { t: tGo, name: '너무 일찍 출발', focus: ['R3', '3B'], body: '3루 주자가 공이 잡히기 전에 홈으로 출발했어요(리터치 안 함).', lines: {} },
      { t: tC, name: '포구 · 홈인', focus: ['CF', 'R3'], body: '중견수가 잡았고 주자는 홈을 밟았어요. 하지만 수비가 가만히 있으면 득점이 그대로 인정돼요.', lines: {} },
      { t: t2.t1 + 0.8, name: '어필 준비', focus: ['P', '3B'], body: '공이 투수에게 돌아왔어요. 투수는 투수판에서 발을 빼고 3루로 던져요(주자 있을 때 투수판 위 동작은 보크 위험).', lines: { P: '발을 빼고 3루로 던집니다.' } },
      { t: t3.t1, name: '어필', focus: ['3B'], body: '3루수가 공을 쥐고 3루 베이스를 밟으며 "일찍 떠났다"고 심판에게 알려요. 다음 투구 전에 해야 해요.', lines: {} },
      { t: tApp + 0.5, name: '아웃 · 득점 취소', focus: 'all', body: '심판이 받아들이면 그 주자는 아웃, 득점도 없어져요.', lines: {} },
      { t: tApp + 2.4, name: '정리', focus: 'all', body: '베이스를 안 밟았거나 일찍 떠난 주자는 수비가 어필해야만 아웃. 공을 쥐고 베이스를 밟거나 주자를 태그한 뒤 알려요.', lines: {} }
    ];
    return make({ actors: a, run: { R3, BR }, ball, say, beats, tasks: { '3B': ['리터치 확인', '어필'], P: ['발 빼고 3루 송구'], CF: ['포구'] }, roles: { CF: 'field', SS: 'cut', '3B': 'cover', P: 'field' }, T1: tApp + 4, runOut: { BR: tC, R3: tApp + 0.5 } });
  }

  // ---------- 7. 타임 플레이 ----------
  function time(v) {
    if (v === 'force') {
      const a = base(); const gp = [-13.5, 15.5], tF = 1.55;
      a['3B'].run(gp, 6.5, 0.1); a['1B'].run(GL['1B'], 6, 0.25); a.SS.run(GL['3B'], 5, 0.6); a.C.run([1.5, -1], 3, 0.5);
      const R3 = plan([-15.9, 15.9]).run(B.H.map((x, i) => x + (i ? 0.3 : -0.5)), 7.6, -0.2); const tS = R3.end()[0];
      const R2 = plan([-9, 31]).run(GL['3B'].map((x, i) => x + (i ? 1.5 : 0.5)), 7, -0.2);
      const BR = plan(LEAD.BR).run(B['1B'], 6.2, 0.35); const tB = BR.end()[0];
      const th = throwTo(gp, GL['1B'], tF + 0.45, 24);
      const ball = [pitch(), ground([0, 0.6], gp, 0.02, tF, { hop: 0.4, n: 4, ex: 1.1 }), held('3B', tF, th.t0), th, held('1B', th.t1)];
      walkOff(BR, tB + 0.6, [26, 8]);
      const say = [call('H', tS + 0.1, '(홈은 먼저 밟았지만…)', 1.6), call('1B', th.t1 + 0.05, '아웃! 3아웃, 득점 없음', 2.6)];
      const beats = [
        { t: -0.9, name: '상황: 2사 2·3루', focus: 'all', body: '2사 2·3루. 2아웃이라 주자들은 타격과 동시에 뛰어요.', lines: {} },
        { t: 0.4, name: '느린 땅볼', focus: ['3B', 'ball'], body: '3루 쪽 느린 땅볼. 3루수가 대시해 잡아요.', lines: { '3B': '홈은 늦었어요. 확실한 1루로 던집니다.' } },
        { t: tS, name: '3루 주자 홈인', focus: ['R3'], body: '3루 주자가 먼저 홈을 밟았어요.', lines: {} },
        { t: th.t1, name: '1루 아웃 = 3아웃', focus: ['1B', 'BR'], body: '그 뒤 타자주자가 1루에서 아웃. 3아웃이 "타자주자가 1루에 닿기 전의 아웃"이면 그 전에 들어온 득점도 무효예요.', lines: {} },
        { t: th.t1 + 2, name: '정리', focus: 'all', body: '득점이 안 되는 3아웃: ① 타자주자 1루 도착 전 아웃 ② 포스 아웃 ③ 앞 주자의 베이스 미밟기 어필 아웃. 2아웃에서 수비는 이 아웃들을 노리는 게 가장 확실해요.', lines: {} }
      ];
      return make({ actors: a, run: { R3, R2, BR }, ball, say, beats, tasks: { '3B': ['대시 포구', '1루 송구'], '1B': ['1루 커버'] }, roles: { '3B': 'field', '1B': 'cover' }, T1: th.t1 + 3.4, runOut: { BR: th.t1 } });
    }
    const a = base(); const cp = [-3, 58], tF = 1.5;
    a.CF.run(cp, 7, 0.1); a.SS.run([-2.5, 40], 5, 0.4); a.C.run([0, 0.8], 3, 0.8); a.P.run([-4, -6], 6, 0.6); a['3B'].run(GL['3B'], 4, 0.4); a['1B'].run([12, 24], 4, 0.5);
    const R3 = plan([-15.9, 15.9]).run(B.H.map((x, i) => x + (i ? 0.3 : 0.6)), 7.4, -0.2); const tS = R3.end()[0];
    const R2 = plan([-9, 31]).curve([[-19.8, 19.2], [-1.4, 1.6]], 7.5, -0.15); const tR2 = R2.end()[0];
    const BR = plan(LEAD.BR).run(beyond(B.H, B['1B'], 3), 6.3, 0.3);
    const th = throwTo(cp, [-0.3, 0.9], tF + 0.4, 31);
    const tag = Math.max(th.t1, tR2 - 0.15) + 0.05;
    R2.w[R2.w.length - 1][1] = [-1.2, 1.9];
    walkOff(R2, tag + 1.2, [-14, -6]);
    const ball = [pitch(), ground([0, 0.6], cp, 0.02, tF, { hop: 1, n: 3 }), held('CF', tF, th.t0), th, held('C', th.t1)];
    const say = [call('H', tS - 0.05, '1점 먼저 들어옴', 1.8), { who: 'C', t0: tag, t1: tag + 1.2, text: '태그!' }, call('H', tag + 0.4, '아웃! 3아웃 — 1점은 인정', 2.8)];
    const beats = [
      { t: -0.9, name: '상황: 2사 2·3루', focus: 'all', body: '2사 2·3루, 중전 안타. 두 주자가 모두 홈으로 달려요.', lines: {} },
      { t: tS, name: '3루 주자 홈인', focus: ['R3'], body: '3루 주자가 먼저 홈을 밟았어요.', lines: {} },
      { t: th.t0, name: '홈 송구', focus: ['CF', 'C', 'R2', 'ball'], body: '중견수가 2루 주자를 잡으려고 홈으로 던져요.', lines: { C: '홈 앞에서 받고 태그합니다.' } },
      { t: tag, name: '태그 아웃 = 3아웃', focus: ['C', 'R2'], body: '2루 주자는 홈에서 태그 아웃. 이 3아웃은 포스 아웃이 아닌 태그 아웃이고, 3루 주자는 그보다 먼저 홈을 밟았으므로 1점이 인정돼요.', lines: {} },
      { t: tag + 2, name: '정리', focus: 'all', body: '3아웃이 태그 아웃이면 "누가 먼저냐"로 득점이 갈려요. 주자는 2아웃에서 끝까지 달리고, 수비는 먼저 들어오는 득점을 막으려면 그보다 빨리 아웃을 끝내야 해요.', lines: {} }
    ];
    return make({ actors: a, run: { R3, R2, BR }, ball, say, beats, tasks: { CF: ['포구', '홈 송구'], C: ['홈 커버 · 태그'] }, roles: { CF: 'field', C: 'cover', P: 'back' }, T1: tag + 3.4, runOut: { R2: tag + 0.3 } });
  }

  // ---------- 8. 낫아웃 ----------
  function k3(v) {
    const a = base(); const bp = [1.8, -2.4];
    const ball = [pitch(), ground([0, 0.4], bp, 0, 0.55, { hop: 0.5, n: 1.5 })];
    a.C.run([1.5, -1.9], 3, 0.1);
    if (v === 'auto') {
      const R1 = plan(LEAD.R1).run([18, 20.6], 2, 0.3);
      const BR = plan(LEAD.BR).run([4, 4], 4, 0.3).run([4.2, 4.2], 1, 1); walkOff(BR, 1.6, [-12, -6]);
      a['1B'] = plan(HOLD1B());
      ball.push(held('C', 0.75));
      const say = [call('H', 0.3, '스트라이크 아웃! (1사 1루 → 자동 아웃)', 2.8), { who: 'C', t0: 1.2, t1: 2.8, text: '이미 아웃! 주자 봐!' }];
      const beats = [
        { t: -0.9, name: '상황: 1사 1루', focus: 'all', body: '1사 1루, 2스트라이크.', lines: {} },
        { t: 0, name: '원바운드 3스트라이크', focus: ['C', 'ball'], body: '헛스윙 3스트라이크인데 공이 원바운드됐어요. 원바운드로 잡은 것도 "못 잡은 것"이지만, 1루에 주자가 있고 2아웃 전이라 타자는 자동 아웃이에요.', lines: { C: '타자는 신경 쓰지 말고 1루 주자의 진루를 막습니다.' } },
        { t: 1.6, name: '정리', focus: 'all', body: '낫아웃으로 뛸 수 있는 조건: 3스트라이크를 노바운드로 못 잡음 + (1루가 비었거나 2아웃). 1사 1루에서는 뛰어도 소용없어요. 이 규칙이 없으면 포수가 일부러 떨어뜨려 병살을 노릴 수 있기 때문이에요.', lines: {} }
      ];
      return make({ actors: a, run: { R1, BR }, ball, say, beats, frame: [-8, 26, -7, 25], tasks: { C: ['주자 진루 확인'] }, roles: { C: 'field' }, T1: 4, runOut: { BR: 0.3 } });
    }
    const BR = plan(LEAD.BR).run(B['1B'], 6.3, 0.35); const tB = BR.end()[0];
    a['1B'].run(GL['1B'], 5, 0.3); a.P.run([8, 10], 4, 0.5);
    const th = throwTo([1.3, -1.8], [18.3, 19.4], 1.25, 24, { h0: 1.4 });
    ball.push(held('C', 0.8, th.t0), th, held('1B', th.t1));
    walkOff(BR, tB + 0.6, [26, 8]);
    const say = [call('H', 0.2, '스트라이크! (공을 못 잡음)', 1.8), call('1B', th.t1 + 0.1, '아웃!', 1.6)];
    const beats = [
      { t: -0.9, name: '상황: 주자 없음', focus: 'all', body: '주자 없음(1루가 비어 있음), 2스트라이크. 홈 주변 흙 원은 타자가 1루로 갈지 정하는 구역이에요.', lines: {} },
      { t: 0, name: '원바운드 3스트라이크', focus: ['C', 'ball'], body: '헛스윙 3스트라이크지만 공이 원바운드됐어요. 포수가 노바운드로 못 잡았고 1루가 비어 있으니 타자는 1루로 뛸 수 있어요.', lines: { C: '공을 바로 줍습니다.' } },
      { t: 0.8, name: '태그 또는 1루 송구', focus: ['C', 'BR', '1B'], body: '타자가 가까우면 태그, 이미 출발했으면 1루로 던져요. 송구가 타자주자에 막히지 않게 페어 지역 안쪽으로 한 걸음 옮겨 던져요.', lines: { '1B': '베이스 안쪽을 밟고 송구 쪽으로 몸을 뻗습니다.' } },
      { t: th.t1, name: '1루 아웃', focus: ['1B', 'BR'], body: '타자주자보다 송구가 먼저 1루에 도착해 아웃.', lines: {} },
      { t: th.t1 + 1.4, name: '정리', focus: 'all', body: '타자가 1루로 갈 생각 없이 흙 원을 벗어나면 그것도 아웃이에요. 2아웃 만루처럼 포스 상황이면 포수가 홈을 밟기만 해도 아웃이에요.', lines: {} }
    ];
    return make({ actors: a, run: { BR }, ball, say, beats, frame: [-8, 26, -7, 25], tasks: { C: ['공 줍기', '1루 송구'], '1B': ['1루 커버'] }, roles: { C: 'field', '1B': 'cover' }, T1: th.t1 + 3, runOut: { BR: th.t1 }, zones: [{ pts: circ([0, 0], 4, 28), c: 'rgba(224,69,58,.18)', s: 'rgba(224,69,58,.7)' }] });
  }
  const HOLD1B = () => BTM.HOLD1B;
  const circ = (c, r, n) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * 6.283), c[1] + r * Math.sin((i / n) * 6.283)]);

  // ---------- 9. 고의 낙구 ----------
  function drop(v) {
    const a = base({ '1B': BTM.HOLD1B }); const lp = [9.2, 30.5], tC = 0.55;
    const R1 = plan(LEAD.R1).run(along(B['1B'], B['2B'], 6), 6, 0.15);
    const BR = plan(LEAD.BR).run([5, 5], 4.2, 0.4);
    a['2B'].run([9, 31], 3, 0.1); a.SS.run(GL['2B'], 6.5, 0.4);
    if (v === 'legal') {
      const gp = [8.9, 30.2];
      const ball = [pitch(), fly([0, 0.8], [9.6, 31.4], 0, 1.2, 9), ground([9.6, 31.4], gp, 1.2, 1.55, { hop: 0.8, n: 1 }), held('2B', 1.6)];
      R1.run(B['1B'], 4, 0.9).to(B['1B'], 1.5, 1.6).run(GL['2B'].map((x, i) => x + (i ? -1.2 : 1.4)), 6.8, 1.7);
      BR.run(B['1B'], 5.5, 0.8); const tB = BR.end()[0];
      const th = throwTo(gp, [-0.3, 37.9], 1.85, 18); ball.push(th, held('SS', th.t1));
      a['2B'].run([9, 31], 1, 1.6);
      const say = [{ who: '2B', t0: 0.5, t1: 1.6, text: '(손대지 않고 바운드시킴)' }, call('2B', th.t1 + 0.1, '아웃! (정상 플레이)', 2)];
      const beats = [
        { t: -0.9, name: '상황: 무사 1루', focus: 'all', body: '무사 1루, 발 느린 타자.', lines: {} },
        { t: 0.5, name: '손대지 않고 바운드', focus: ['2B', 'ball'], body: '2루수가 공에 손대지 않고 먼저 땅에 떨어지게 했어요. 이것은 고의 낙구가 아니에요(인필드 플라이 상황도 아님: 주자 1루뿐).', lines: { '2B': '바운드 뒤 잡아 2루로 던집니다.' } },
        { t: th.t0, name: '2루 포스 아웃', focus: ['SS', 'R1'], body: '뜬공을 보고 1루로 돌아갔던 주자는 다시 2루로 가야 해서 2루에서 포스 아웃. 느린 타자는 1루에 남아요.', lines: {} },
        { t: th.t1 + 1.5, name: '정리', focus: 'all', body: '고의 낙구는 "손이나 글러브에 닿은 공을 일부러 떨어뜨린 것"만 해당해요. 닿지 않고 떨어지게 둔 건 정상 플레이예요.', lines: {} }
      ];
      return make({ actors: a, run: { R1, BR }, ball, say, beats, tasks: { '2B': ['바운드 처리', '2루 송구'], SS: ['2루 커버'] }, roles: { '2B': 'field', SS: 'cover' }, T1: th.t1 + 3, runOut: { R1: th.t1 } });
    }
    const ball = [pitch(), fly([0, 0.8], lp, 0, tC, 1.2), held('2B', tC, 0.75), ground([9.1, 30.6], [9, 30.2], 0.75, 0.95, { hop: 0.3, n: 1 }), held('2B', 1.05)];
    R1.run(B['1B'], 4, 0.6).to(B['1B'], 1.2, 1.3);
    BR.run([6, 6], 3, 0.9).run([5.6, 5.6], 1, 1.5); walkOff(BR, 2.1, [26, 8]);
    a['2B'].run([9, 30.8], 1, 1.05);
    const say = [{ who: '2B', t0: 0.55, t1: 1.7, text: '(글러브에 닿은 공을 일부러 떨어뜨림)' }, call('2B', 1.1, '고의 낙구! 타자 아웃, 볼데드', 2.8), call('1B', 2.2, '주자 1루로', 1.8)];
    const beats = [
      { t: -0.9, name: '상황: 무사 1루', focus: 'all', body: '무사 1루. 2루수 앞 라인드라이브가 나와요.', lines: { '2B': '느린 타자 대신 빠른 1루 주자를 잡고 싶은 유혹이 생깁니다.' } },
      { t: tC, name: '일부러 떨어뜨림', focus: ['2B', 'ball'], body: '2루수가 글러브에 닿은 공을 일부러 떨어뜨려 병살을 노려요.', lines: {} },
      { t: 1.1, name: '판정', focus: 'all', body: '고의 낙구: 타자 아웃, 즉시 볼데드. 1루 주자는 1루로 돌아가요. 병살은 인정되지 않아요.', lines: {} },
      { t: 2.6, name: '정리', focus: 'all', body: '조건: 2아웃 전 + 1루에 주자 + 내야수가 페어 뜬공·라인드라이브를 손이나 글러브로 건드린 뒤 일부러 떨어뜨림. 손에 닿은 공은 잡는 게 기본이에요.', lines: {} }
    ];
    return make({ actors: a, run: { R1, BR }, ball, say, beats, tasks: { '2B': ['라인드라이브 포구'] }, roles: { '2B': 'field', SS: 'cover' }, T1: 4.4, runOut: { BR: 1.1 } });
  }

  // ---------- 10. 송구 아웃오브플레이 ----------
  const DUG1 = [[33, 2], [42, 11], [46, 7], [37, -2]];
  function oop() {
    const a = base(); const gp = [-9, 34], tF = 1.35;
    a.SS.run(gp, 4, 0.15); a['1B'].run(GL['1B'], 6, 0.25); a['2B'].run(GL['2B'], 5, 0.3); a.C.run([8, 4], 6, 0.4); a.RF.run([30, 34], 6, 0.3);
    const R1 = plan(LEAD.R1).run(GL['2B'].map((x, i) => x + (i ? -1 : 1)), 7, 0.05);
    const BR = plan(LEAD.BR).run(B['1B'], 6.4, 0.25);
    const th = throwTo(gp, [39.5, 4.5], tF + 0.35, 26, { h1: 2.2 });
    const ball = [pitch(), ground([0, 0.6], gp, 0.02, tF, { hop: 1, n: 3 }), held('SS', tF, th.t0), th];
    const tD = th.t1 + 0.4;
    R1.run(B['3B'].map((x, i) => x + (i ? 0.6 : 0.5)), 3, tD + 1.2); BR.run(B['2B'].map((x, i) => x + (i ? -0.6 : 0.6)), 3, tD + 1.2);
    const say = [call('1B', th.t1 - 0.05, '볼데드! 2개 진루', 2.4), call('2B', tD + 2.4, '내야수 첫 송구 → 투구 당시 기준', 3)];
    const beats = [
      { t: -0.9, name: '상황: 주자 1루', focus: 'all', body: '주자 1루, 유격수 땅볼. 1루 더그아웃(회색 구역)은 볼데드 지역이에요.', lines: {} },
      { t: th.t0, name: '1루 송구가 빠짐', focus: ['SS', 'ball'], body: '유격수의 1루 송구가 1루수를 넘어 더그아웃으로 들어갔어요. 볼데드.', lines: { C: '1루 송구 연장선 백업이 이런 공을 막습니다.', RF: '파울 지역 깊은 쪽 백업도 같은 목적입니다.' } },
      { t: tD + 1.2, name: '2개 진루', focus: ['BR', 'R1'], body: '모든 주자에게 2개 베이스. 타구 후 내야수의 첫 송구이므로 "투구 당시 위치" 기준: 타자(홈) → 2루, 1루 주자 → 3루.', lines: {} },
      { t: tD + 4, name: '정리', focus: 'all', body: '그 밖의 송구(외야 송구, 두 번째 송구)는 "공이 손을 떠난 순간 위치" 기준 2개. 투수가 투수판을 밟은 채 던진 견제·투구가 나가면 1개예요.', lines: {} }
    ];
    return make({ actors: a, run: { R1, BR }, ball, say, beats, tasks: { SS: ['포구', '1루 송구'], C: ['1루 송구 연장선 백업'], RF: ['1루 송구 연장선 백업'] }, roles: { SS: 'field', '1B': 'cover', C: 'back', RF: 'back' }, T1: tD + 5.6, zones: [{ pts: DUG1, c: 'rgba(90,100,95,.45)', s: 'rgba(60,70,65,.9)', label: '더그아웃' }] });
  }


  // ---------- 투수 확대 그림(옆모습 + 발 위치) ----------
  // 옆모습 좌표: 오른쪽이 홈. 관절 = 머리, 목, 엉덩이, 앞무릎, 앞발, 뒷무릎, 뒷발, 앞팔꿈치, 앞손, 뒷팔꿈치, 뒷손(공 쥔 손)
  const PS = {
    stand: [[50, 22], [50, 32], [50, 62], [56, 78], [56, 96], [44, 78], [44, 96], [57, 46], [56, 60], [43, 46], [44, 60]],
    set: [[50, 22], [50, 32], [50, 62], [56, 78], [56, 96], [44, 78], [44, 96], [58, 42], [53, 48], [42, 42], [49, 48]],
    lift: [[48, 22], [48, 32], [47, 61], [60, 56], [56, 72], [45, 78], [44, 96], [56, 42], [51, 47], [41, 42], [47, 47]],
    stride: [[56, 26], [55, 35], [52, 63], [70, 74], [80, 96], [42, 78], [38, 96], [66, 38], [72, 44], [42, 32], [32, 24]],
    throw: [[68, 32], [65, 40], [56, 64], [72, 76], [80, 96], [46, 80], [44, 96], [70, 48], [64, 58], [76, 40], [86, 50]],
    fake: [[58, 26], [57, 35], [53, 63], [70, 74], [80, 96], [42, 78], [38, 96], [66, 40], [72, 46], [48, 30], [40, 20]],
    off: [[46, 22], [46, 32], [44, 62], [50, 78], [52, 96], [34, 78], [28, 96], [53, 46], [54, 58], [38, 46], [38, 58]],
    drop: [[50, 22], [50, 32], [50, 62], [56, 78], [56, 96], [44, 78], [44, 96], [60, 44], [64, 52], [40, 44], [38, 54]]
  };
  const FOOT = { none: null, home: [0, 16], '1B': [16, 4], '3B': [-16, 4], '2B': [0, -14], back: [0, -12] };
  function poseSVG(sc, t) {
    const K = sc.pose; if (!K || !K.length) return '';
    let i = 0; while (i < K.length - 1 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    const u = b === a || t <= a.t ? 0 : Math.min(1, (t - a.t) / Math.max(0.05, Math.min(0.35, b.t - a.t)));
    const e = u * u * (3 - 2 * u), U = t >= b.t ? 1 : e;
    const ja = PS[a.s], jb = PS[b.s], J = ja.map((p, k) => [p[0] + (jb[k][0] - p[0]) * U, p[1] + (jb[k][1] - p[1]) * U]);
    const cur = U > 0.5 ? b : a;
    const L = (x, y) => `${J[x][0].toFixed(1)},${J[x][1].toFixed(1)} ${J[y][0].toFixed(1)},${J[y][1].toFixed(1)}`;
    const line = (pts, w = 5) => `<polyline points="${pts}" fill="none" stroke="#1d3b2a" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    let g = '<rect x="0" y="0" width="190" height="122" rx="14" fill="rgba(255,255,255,.94)"/>';
    g += '<text x="10" y="16" font-size="10.5" font-weight="800" fill="#1f8a4c">투수 확대</text>';
    // 옆모습
    g += '<g transform="translate(4 8)"><path d="M18 100 Q50 90 82 100" fill="#e4c9a4"/><rect x="38" y="96" width="18" height="3" fill="#fff"/>';
    g += line(`${L(1, 2)}`, 6) + line(`${J[2].join(',')} ${J[3].join(',')} ${J[4].join(',')}`) + line(`${J[2].join(',')} ${J[5].join(',')} ${J[6].join(',')}`);
    g += line(`${J[1].join(',')} ${J[7].join(',')} ${J[8].join(',')}`, 4) + line(`${J[1].join(',')} ${J[9].join(',')} ${J[10].join(',')}`, 4);
    g += `<circle cx="${J[0][0]}" cy="${J[0][1]}" r="7" fill="#2f7be0"/>`;
    const ball = cur.ball !== false;
    if (ball) g += `<circle cx="${J[10][0].toFixed(1)}" cy="${(J[10][1] - 2).toFixed(1)}" r="3.4" fill="#fff" stroke="#e0453a" stroke-width="1.2"/>`;
    else if (cur.s === 'drop') g += `<circle cx="${(J[10][0] + 2).toFixed(1)}" cy="${Math.min(96, J[10][1] + 30 * U).toFixed(1)}" r="3.4" fill="#fff" stroke="#e0453a" stroke-width="1.2"/>`;
    g += '</g>';
    // 발 위치(위에서 본 투수판): 아래가 홈, 오른쪽이 1루
    g += '<g transform="translate(138 60)"><text x="0" y="-40" text-anchor="middle" font-size="9" fill="#6b776f">위에서 본 발</text><text x="0" y="46" text-anchor="middle" font-size="8.5" fill="#6b776f">홈 ↓</text><text x="36" y="3" text-anchor="middle" font-size="8.5" fill="#6b776f">1루</text>';
    g += '<rect x="-16" y="-3" width="32" height="6" rx="1.5" fill="#fff" stroke="#c8d2cb"/>';
    const pv = cur.foot === 'back' ? [0, -11] : [0, 0];
    g += `<ellipse cx="${pv[0]}" cy="${pv[1]}" rx="5" ry="8" fill="#1d3b2a" opacity=".85"/>`;
    const f = FOOT[cur.foot || 'none'];
    if (f && cur.foot !== 'back') { g += `<ellipse cx="${f[0] * U}" cy="${4 + f[1] * U}" rx="5" ry="8" fill="#2f7be0"/>`; g += `<path d="M0 4 L${f[0] * 0.85} ${4 + f[1] * 0.85}" stroke="#2f7be0" stroke-width="1.6" stroke-dasharray="2.5 2" fill="none"/>`; }
    else if (cur.foot !== 'back') g += '<ellipse cx="0" cy="9" rx="5" ry="8" fill="#2f7be0" opacity=".7"/>';
    else g += '<ellipse cx="0" cy="8" rx="5" ry="8" fill="#2f7be0" opacity=".7"/>';
    g += '</g>';
    if (cur.txt) g += `<text x="95" y="116" text-anchor="middle" font-size="10" font-weight="800" fill="${cur.bad ? '#c0392b' : '#145c33'}">${cur.txt}</text>`;
    return `<svg viewBox="0 0 190 122" width="190" height="122">${g}</svg>`;
  }
  BTM.poseSVG = poseSVG;

  // ---------- 11. 보크 (투구 동작 · 견제 동작 · 판정과 예외) ----------
  const PR = [0, 18.44], PH = [0.4, 18.2];
  function bset(o = {}) {
    const a = base({ '1B': BTM.HOLD1B, ...(o.over || {}) });
    a.P.to(PR, -2, -1.9);
    return a;
  }
  const award = (R, to, t) => R.run(to, 2.4, t);
  const rb = (k) => GL[k].map((x, i) => x + (i ? -0.6 : 0.6));
  function balkSc(o) {
    const fr = o.frame === undefined ? [-22, 26, -4, 42] : o.frame;
    return make(Object.assign({ T0: -2, ballStart: PH, roles: { P: 'field', '1B': 'cover' }, tasks: { P: [o.task || '정확한 투구·견제 동작'] } }, o, { frame: fr }));
  }
  // 투구 동작
  function balkP(v) {
    const a = bset(); const R1 = plan([17.6, 21.6]).run([15.8, 23.4], 1.2, -1.6);
    const BR = plan([0.9, -0.3]);
    let ball = [], say, beats, tB = -0.6, legal = false;
    if (v === 'nostop') {
      ball = [pitch()];
      say = [{ who: 'P', t0: -1.5, t1: -0.6, text: '세트 → 정지 없이 바로 투구' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '투수가 세트 포지션에 들어가요. 세트에서는 손을 모은 뒤 반드시 몸 전체가 완전히 멈춰야(정지) 투구할 수 있어요.', lines: { P: '손을 모으고 1초 정도 확실히 멈춥니다.' } }, { t: -1.5, name: '정지 없음', focus: ['P'], body: '손을 모으자마자 멈추지 않고 그대로 던졌어요. 주자의 스타트를 빼앗는 동작이라 보크예요.', lines: {} }];
    } else if (v === 'stop') {
      a.P.to(PR, -1.2, -0.9).to([0.2, 18.1], -0.9, -0.6).to(PR, -0.6, -0.3);
      say = [{ who: 'P', t0: -1.1, t1: -0.4, text: '다리를 들다가 멈춤' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '투수가 투수판을 밟고 투구 동작을 시작해요.', lines: { P: '한 번 시작한 투구 동작은 끝까지 던집니다.' } }, { t: -1.1, name: '동작 중단', focus: ['P'], body: '다리를 들어 투구 동작을 시작했다가 멈췄어요. 투구와 관련된 자연스러운 동작을 시작하고 던지지 않으면 보크예요.', lines: {} }];
    } else if (v === 'quick') {
      ball = [pitch()];
      say = [{ who: 'BR', t0: -1.6, t1: -0.5, text: '(아직 타석 준비 전)' }, { who: 'P', t0: -1.2, t1: -0.5, text: '타자가 준비되기 전에 투구' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '타자가 아직 타석에서 자세를 잡지 않았어요.', lines: {} }, { t: -1.2, name: '퀵 피치', focus: ['P', 'BR'], body: '타자가 준비하기 전에 기습적으로 던지는 퀵 피치는 반칙 투구예요. 주자가 있으면 보크, 주자가 없으면 볼이에요.', lines: {} }];
    } else {
      ball = [{ k: 'ground', t0: -1.2, t1: -0.8, a: [0.4, 18.6], b: [0.9, 17.4], hop: 0.4, n: 1, ex: 1.4 }];
      a.P.run([0.6, 17.8], 1.5, -0.7);
      say = [{ who: 'P', t0: -1.3, t1: -0.4, text: '투수판 위에서 공을 떨어뜨림' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '투수가 투수판을 밟고 사인을 보고 있어요.', lines: {} }, { t: -1.2, name: '공 떨어뜨림', focus: ['P', 'ball'], body: '투수판을 밟은 채 공을 떨어뜨렸어요. 일부러든 실수든 보크예요. 단, 공이 파울라인을 넘지 않으면 주자 있을 때만 보크이고, 넘어가면 볼이에요.', lines: {} }];
    }
    say.push(call('1B', tB, '보크!', 1.8), call('2B', 1.2, '주자 한 베이스씩', 2));
    award(R1, rb('2B'), 0.8);
    beats.push({ t: tB, name: '보크 선언', focus: 'all', body: '볼데드. 모든 주자가 한 베이스씩 진루해요. 1루 주자는 2루로.', lines: {} }, { t: 3, name: '정리', focus: 'all', body: '투구 동작 보크: 세트 정지 없음 · 투구 동작 중단 · 퀵 피치 · 투수판 위에서 공 떨어뜨림 · 타자를 향하지 않고 투구 · 투수판을 밟지 않고 투구 동작. 투수는 "시작했으면 끝까지, 세트면 확실히 정지"가 기본이에요.', lines: {} });
    const PO = {
      nostop: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set', txt: '손을 모으자마자', bad: 1 }, { t: -1.45, s: 'lift', txt: '정지 없이 다리 들기', bad: 1 }, { t: -0.85, s: 'stride', foot: 'home' }, { t: -0.5, s: 'throw', foot: 'home', ball: false }],
      stop: [{ t: -2, s: 'stand' }, { t: -1.7, s: 'set', txt: '세트 · 정지' }, { t: -1.1, s: 'lift', txt: '다리 들기' }, { t: -0.75, s: 'set', txt: '그대로 멈춤 = 보크', bad: 1 }],
      quick: [{ t: -2, s: 'stand' }, { t: -1.5, s: 'set' }, { t: -1.25, s: 'stride', foot: 'home', txt: '타자 준비 전 기습 투구', bad: 1 }, { t: -0.6, s: 'throw', foot: 'home', ball: false }],
      drop: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set' }, { t: -1.25, s: 'drop', ball: false, txt: '투수판 위에서 공을 놓침', bad: 1 }]
    }[v];
    return balkSc({ actors: a, run: { R1, BR }, ball, say, beats, T1: 4.4, task: '세트 정지 · 끝까지 투구' });
  }
  // 견제 동작
  function balkK(v) {
    const r2 = v === 'fake2';
    const a = bset(r2 ? { '1B': DEF['1B'] } : {});
    const R1 = r2 ? null : plan([17.6, 21.6]).run([15.8, 23.4], 1.2, -1.6);
    const R2 = r2 ? plan([-3, 35.5]).run([-4.4, 34], 1, -1.6) : null;
    let ball = [], say = [], beats, legal = false, run = {};
    if (R1) run.R1 = R1; if (R2) run.R2 = R2;
    const t0 = -1.1;
    if (v === 'fake13') {
      a.P.to(PR, t0 - 0.1, t0).to([1.2, 18.9], t0, t0 + 0.25);
      say = [{ who: 'P', t0: t0 - 0.2, t1: t0 + 1, text: '투수판 밟은 채 1루로 던지는 척만' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '투수가 투수판을 밟은 채로 1루 주자를 봐요.', lines: { P: '1루·3루로는 던지는 척만 할 수 없어요.' } }, { t: t0, name: '던지는 척', focus: ['P', '1B'], body: '1루 쪽으로 발을 내딛고 던지는 척만 하고 공을 던지지 않았어요. 투수판을 밟은 상태에서 1루·3루로는 던지는 척만 하면 보크예요.', lines: {} }];
    } else if (v === 'step') {
      a.P.to(PR, t0 - 0.1, t0).to([0.3, 17.6], t0, t0 + 0.25);
      const th = throwTo([0.5, 17.8], GL['1B'], t0 + 0.25, 22); ball = [held('P', -3, th.t0), th, held('1B', th.t1)];
      say = [{ who: 'P', t0: t0 - 0.2, t1: t0 + 1.2, text: '홈 쪽으로 디디며 1루로 던짐' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '투수판을 밟고 1루로 견제하려면, 던지기 전에 디딤발을 1루 쪽으로 곧게 내디뎌야 해요.', lines: { P: '디딤발은 던지는 베이스 쪽으로.' } }, { t: t0, name: '디딤 방향 위반', focus: ['P', '1B'], body: '디딤발을 홈(타자) 쪽으로 내디디면서 1루로 던졌어요. 주자를 속이는 동작이라 보크예요.', lines: {} }];
    } else if (v === 'empty') {
      a.P.to(PR, t0 - 0.1, t0).to([-1.2, 18.9], t0, t0 + 0.25);
      a['3B'].run(GL['3B'], 4, t0 - 0.2);
      const th = throwTo([-0.8, 18.8], GL['3B'], t0 + 0.25, 22); ball = [held('P', -3, th.t0), th, held('3B', th.t1)];
      say = [{ who: 'P', t0: t0 - 0.2, t1: t0 + 1.2, text: '주자 없는 3루로 송구' }];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '주자는 1루에만 있어요.', lines: {} }, { t: t0, name: '빈 베이스 송구', focus: ['P', '3B'], body: '투수판을 밟은 채 주자 없는 3루로 던졌어요. 플레이할 목적(어필 등)이 아닌 빈 베이스 송구·송구하는 척은 보크예요.', lines: {} }];
    } else if (v === 'fake2') {
      legal = true;
      a.P.to(PR, t0 - 0.1, t0).to([-0.2, 19.6], t0, t0 + 0.25).to(PR, t0 + 0.6, t0 + 0.9);
      a.SS.run([-2, 37.6], 6, t0 - 0.5).run([-8, 36], 5, t0 + 0.6);
      R2.run([-3.4, 37.6], 7, t0 + 0.05).run([-4.6, 34.4], 3, t0 + 1);
      say = [{ who: 'P', t0: t0 - 0.2, t1: t0 + 1.1, text: '2루 쪽으로 디디고 던지는 척 (정상)' }, call('2B', t0 + 0.6, '보크 아님', 1.6)];
      beats = [{ t: -2, name: '상황: 주자 2루', focus: 'all', body: '주자 2루, 유격수가 몰래 2루로 들어가요.', lines: { SS: '투수와 사인을 맞추고 2루로 들어갑니다.' } }, { t: t0, name: '2루 페이크는 정상', focus: ['P', 'R2'], body: '2루 쪽으로 곧게 디디고 던지는 척만 하는 건 보크가 아니에요. 1루·3루와 달리 2루는 페이크가 허용돼요.', lines: {} }];
    } else {
      legal = true;
      a.P.to(PR, t0 - 0.5, t0 - 0.4).to([0, 17.6], t0 - 0.4, t0 - 0.15).to([0.9, 17.9], t0, t0 + 0.25);
      say = [{ who: 'P', t0: t0 - 0.5, t1: t0 + 0.1, text: '먼저 투수판 뒤로 발을 뺌' }, { who: 'P', t0: t0 + 0.15, t1: t0 + 1.2, text: '그다음 1루로 던지는 척 (정상)' }, call('1B', t0 + 0.6, '보크 아님', 1.6)];
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '투수가 투수판을 밟고 있어요.', lines: {} }, { t: t0 - 0.4, name: '발을 빼면 야수', focus: ['P'], body: '디딤발이 아닌 축발을 투수판 뒤쪽으로 먼저 빼면 그때부터 투수는 야수와 같아요. 어느 베이스로든 던지는 척을 해도 보크가 아니에요.', lines: {} }];
    }
    if (!legal) { say.push(call('1B', t0 + 0.45, '보크!', 1.8), call('2B', 1.2, '주자 한 베이스씩', 2)); award(R1, rb('2B'), 0.8); beats.push({ t: t0 + 0.45, name: '보크 선언', focus: 'all', body: '볼데드, 주자 1루 → 2루.', lines: {} }); }
    beats.push({ t: 3, name: '정리', focus: 'all', body: '견제 동작 보크: 투수판 위에서 1루·3루로 던지는 척만 함 · 던지는 베이스 쪽으로 디디지 않음 · 목적 없이 빈 베이스로 송구. 반대로 2루 페이크, 투수판에서 발을 뺀 뒤의 페이크는 정상이에요. KBO는 견제 횟수 제한이 없어요.', lines: {} });
    const PO = {
      fake13: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set', txt: '투수판 밟고 세트' }, { t: t0, s: 'fake', foot: '1B', txt: '1루로 디디고 던지는 척만', bad: 1 }],
      step: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set' }, { t: t0, s: 'stride', foot: 'home', txt: '홈 쪽으로 디딤', bad: 1 }, { t: t0 + 0.25, s: 'throw', foot: 'home', ball: false, txt: '그런데 1루로 송구 = 보크', bad: 1 }],
      empty: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set' }, { t: t0, s: 'stride', foot: '3B', txt: '주자 없는 3루로' }, { t: t0 + 0.25, s: 'throw', foot: '3B', ball: false, txt: '송구 = 보크', bad: 1 }],
      fake2: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set' }, { t: t0, s: 'fake', foot: '2B', txt: '2루 쪽 디딤 + 던지는 척 = 정상' }, { t: t0 + 0.9, s: 'set', txt: '정상' }],
      off: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set' }, { t: t0 - 0.45, s: 'off', foot: 'back', txt: '축발을 투수판 뒤로 = 야수' }, { t: t0, s: 'fake', foot: '1B', txt: '이제 던지는 척 = 정상' }]
    }[v];
    return balkSc({ actors: a, run, ball, say, beats, T1: 4.4, task: legal ? '정상 견제 동작' : '디딤 방향 · 실제 송구' });
  }
  // 판정과 예외
  function balkJ(v) {
    const a = bset();
    const R1 = plan([17.6, 21.6]).run([15.8, 23.4], 1.2, -1.6);
    let ball, say, beats, run = { R1 }, T1 = 4.6;
    if (v === 'dead') {
      const R3 = plan([-17.3, 17.3]).run([-16.2, 18.2], 1, -1.6); run.R3 = R3; a['3B'] = plan([-20.5, 23.5]);
      ball = []; say = [{ who: 'P', t0: -1.3, t1: -0.5, text: '세트 정지 없이 투구 시작' }, call('1B', -0.5, '보크!', 1.8), call('H', 1, '3루 주자 득점, 1루 주자 2루', 2.4)];
      award(R1, rb('2B'), 0.8); R3.run([-0.6, 0.6], 2.6, 0.8);
      beats = [{ t: -2, name: '상황: 주자 1·3루', focus: 'all', body: '주자 1·3루.', lines: {} }, { t: -0.5, name: '보크 = 모두 한 베이스', focus: 'all', body: '보크가 선언되면 볼데드, 모든 주자가 한 베이스씩 진루해요. 3루 주자는 득점, 1루 주자는 2루. 타자의 볼카운트는 그대로예요.', lines: {} }];
    } else if (v === 'play') {
      const cp = [-24, 50]; ball = [pitch(), ground([0, 0.6], cp, 0.02, 1.6, { hop: 1, n: 3 }), held('LF', 1.6)];
      a.LF.run(cp, 6, 0.1); const BR = plan(LEAD.BR).run(B['1B'].map((x, i) => x + (i ? 0.4 : 0.6)), 6.4, 0.25); run.BR = BR;
      R1.run(rb('2B'), 7, 0).run(GL['3B'].map((x, i) => x + (i ? 0.8 : 0.3)), 7, 3.3);
      say = [{ who: 'P', t0: -1.3, t1: -0.5, text: '정지 없이 투구 (보크 동작)' }, call('1B', -0.3, '보크! (지연 — 플레이는 계속)', 2.2), call('H', 4.2, '모두 진루 → 보크 무시, 안타 인정', 2.6)];
      T1 = 7.4;
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '주자 1루. 투수가 정지 없이 투구해 보크 동작이 나왔지만 공은 타자에게 갔어요.', lines: {} }, { t: -0.3, name: '지연 데드볼', focus: 'all', body: '투구가 이어지면 심판은 보크를 알리기만 하고 플레이를 지켜봐요.', lines: { LF: '보크 소리가 나도 끝까지 플레이합니다.' } }, { t: 1.6, name: '타자 안타', focus: ['BR', 'R1', 'LF'], body: '타자가 안타를 쳐 1루에 갔고, 1루 주자도 3루까지 갔어요.', lines: {} }, { t: 4.2, name: '플레이 인정', focus: 'all', body: '타자가 1루에 가고 모든 주자가 한 베이스 이상 진루했으므로 보크는 없던 것으로 하고 안타 결과를 그대로 인정해요. 그렇지 않았다면 보크를 적용해요(공격팀 선택 아님).', lines: {} }];
    } else if (v === 'wild') {
      const th = throwTo([0.9, 18.9], [26, 12], -0.75, 20); ball = [held('P', -3, th.t0), th, ground([26, 12], [34, 5], th.t1, th.t1 + 1.2, { hop: 0.4, n: 2 })];
      a.P.to(PR, -1.1, -1).to([1.1, 18.9], -1, -0.75); a.RF.run([33, 6], 6.5, -0.6);
      a['1B'].run([21.5, 17.6], 3, -0.6);
      R1.run(rb('2B'), 7, -0.5).run(GL['3B'].map((x, i) => x + (i ? 0.8 : 0.3)), 7, 2.4);
      say = [{ who: 'P', t0: -1.1, t1: -0.4, text: '디딤 없이 1루 견제 (보크 동작)' }, call('1B', -0.6, '보크! (송구는 계속)', 2), call('3B', 5.6, '3루까지 인정 (위험 감수)', 2.4)];
      T1 = 8;
      beats = [{ t: -2, name: '상황: 주자 1루', focus: 'all', body: '주자 1루.', lines: {} }, { t: -0.75, name: '보크 동작으로 견제', focus: ['P', '1B'], body: '투수가 보크 동작으로 1루에 견제했는데 공이 빠졌어요.', lines: { RF: '빠진 견제를 백업합니다.' } }, { t: 1, name: '더 진루 가능', focus: ['R1', 'RF'], body: '보크로 던진 공이 빠지면 주자는 보크로 받는 한 베이스보다 더 갈 수 있어요(아웃 위험은 주자 책임).', lines: {} }, { t: 5.6, name: '3루까지', focus: ['R1'], body: '1루 주자는 3루까지 갔어요. 견제가 빠져도 백업이 빨리 공을 잡으면 추가 진루를 막을 수 있어요.', lines: {} }];
    } else {
      a.P.to([2, 17], -2, -1.9); a['1B'] = plan([19.6, 19.2]);
      ball = [held('1B', -3)];
      R1.run([18.4, 20.8], 1, -1.6);
      say = [{ who: 'P', t0: -1.6, t1: -0.8, text: '공 없이 투수판 근처에 섬' }, { who: '1B', t0: -1.6, t1: -0.8, text: '(공을 숨기고 있음)' }, call('1B', -0.6, '보크!', 1.8)];
      award(R1, rb('2B'), 0.8);
      beats = [{ t: -2, name: '히든볼 트릭', focus: ['P', '1B', 'R1'], body: '1루수가 공을 숨기고, 주자가 베이스를 떠나면 태그하려는 작전이에요.', lines: { P: '공이 없으면 투수판을 밟거나 걸치지 않습니다.' } }, { t: -0.6, name: '보크가 되는 경우', focus: ['P'], body: '공이 없는 투수가 투수판을 밟거나 걸치고 서면, 또는 투수판 근처에서 투구하는 흉내를 내면 보크예요. 투수가 투수판에서 떨어져 있으면 숨긴 공으로 태그하는 건 정상 플레이예요.', lines: {} }];
    }
    beats.push({ t: T1 - 1.2, name: '정리', focus: 'all', body: '보크 판정: 기본은 볼데드 + 모든 주자 한 베이스. 투구가 이어져 타자가 1루에 가고 모든 주자가 한 베이스 이상 가면 플레이 인정. 보크 송구가 빠지면 주자는 더 갈 수 있음. 주자가 없을 때의 반칙 투구는 볼이에요.', lines: {} });
    const PO = {
      dead: [{ t: -2, s: 'stand' }, { t: -1.4, s: 'set', txt: '세트', bad: 0 }, { t: -1.25, s: 'lift', txt: '정지 없이 투구 시작', bad: 1 }, { t: -0.7, s: 'set', txt: '보크 → 볼데드', bad: 1 }],
      play: [{ t: -2, s: 'stand' }, { t: -1.4, s: 'set' }, { t: -1.25, s: 'lift', txt: '정지 없이 투구', bad: 1 }, { t: -0.85, s: 'stride', foot: 'home' }, { t: -0.5, s: 'throw', foot: 'home', ball: false, txt: '투구는 이어짐' }],
      wild: [{ t: -2, s: 'stand' }, { t: -1.6, s: 'set' }, { t: -1.05, s: 'stride', foot: 'home', txt: '홈 쪽 디딤', bad: 1 }, { t: -0.75, s: 'throw', foot: 'home', ball: false, txt: '1루 견제(보크 동작)', bad: 1 }],
      hidden: [{ t: -2, s: 'stand', ball: false, txt: '공 없이 투수판 근처', bad: 1 }, { t: -1.2, s: 'set', ball: false, txt: '공 없이 세트 흉내 = 보크', bad: 1 }]
    }[v];
    return balkSc({ actors: a, run, ball, say, beats, T1, frame: v === 'play' ? null : v === 'wild' ? [-22, 36, 0, 42] : undefined, task: '정확한 투구·견제 동작' });
  }

  // ---------- 12. 3피트 라인 ----------
  const LANE = [[9.7, 9.7], [19.4, 19.4], [20.05, 18.75], [10.35, 9.05]], INNER = [[9.7, 9.7], [19.4, 19.4], [18.75, 20.05], [9.05, 10.35]];
  function lane(v) {
    const a = base(); const bp = [2.6, 5.2], tF = 1.05;
    a.C.run([2.4, 4.6], 5.5, 0.15); a['1B'].run(GL['1B'], 6, 0.2); a.P.run([3, 11], 4, 0.2); a['2B'].run([16, 24], 6, 0.3); a.RF.run([28, 30], 6, 0.3);
    const ball = [{ k: 'ground', t0: 0, t1: tF, a: [0, 0.6], b: bp, hop: 0.3, n: 2, ex: 1.4 }, held('C', tF + 0.05)];
    const th = throwTo([2.4, 4.8], [18.8, 19.6], tF + 0.45, 22, { h0: 1.5, apex: 0.6 });
    let BR, say, beats, runOut = {};
    if (v === 'legal') {
      BR = plan(LEAD.BR).curve([[6, 5.6], [14, 13.2], [19.6, 19.2]], 6.3, 0.15);
      ball.push(th, held('1B', th.t1));
      const tB = BR.end()[0]; walkOff(BR, tB + 0.5, [26, 8]); runOut.BR = th.t1;
      say = [call('1B', th.t1 + 0.05, '아웃!', 1.6)];
      beats = [
        { t: -0.9, name: '상황: 번트', focus: 'all', body: '흰 띠가 3피트 레인(파울라인 바깥), 초록 띠는 KBO가 2025년부터 함께 인정한 파울라인 안쪽 흙이에요.', lines: {} },
        { t: tF, name: '포수 처리', focus: ['C', 'BR'], body: '포수가 번트를 잡아 1루로 던져요. 타자주자는 후반 절반을 레인 안으로 달려요.', lines: { C: '주자와 겹치지 않는 각도로 던집니다.' } },
        { t: th.t1, name: '정상 플레이', focus: ['1B', 'BR'], body: '송구가 방해 없이 1루수에게 도착해 아웃. 레인 안에서 달리다 송구에 맞으면 방해가 아니에요.', lines: {} },
        { t: th.t1 + 1.4, name: '정리', focus: 'all', body: '베이스를 밟기 위해 마지막 몇 걸음 레인을 벗어나는 건 괜찮아요.', lines: {} }
      ];
    } else {
      BR = plan(LEAD.BR).curve([[5, 6.4], [11.3, 13.9]], 6.3, 0.15);
      const tHit = th.t0 + (D([2.4, 4.8], [11.6, 13.6]) / 22);
      const thHit = Object.assign({}, th, { t1: tHit, b: [11.6, 13.6], h1: 1.2 });
      BR.run([11.6, 13.9], 1, tHit - 0.05).run([12.4, 14.6], 2, tHit);
      ball.push(thHit, ground([11.6, 13.6], [9.5, 15.5], tHit, tHit + 0.7, { hop: 0.5, n: 1.5 }));
      walkOff(BR, tHit + 1.2, [26, 8]); runOut.BR = tHit + 0.2;
      say = [call('1B', tHit + 0.15, '수비방해! 타자 아웃, 볼데드', 2.6)];
      beats = [
        { t: -0.9, name: '상황: 번트', focus: 'all', body: '흰 띠가 3피트 레인(파울라인 바깥), 초록 띠는 KBO가 2025년부터 함께 인정한 파울라인 안쪽 흙이에요. 그보다 안쪽(잔디)은 주로가 아니에요.', lines: {} },
        { t: tF, name: '레인 밖으로 달림', focus: ['BR', 'C'], body: '타자주자가 페어 지역 잔디 쪽으로 1루를 향해 곧장 달려요.', lines: { C: '주자와 겹치면 한 걸음 옮겨 송구 각을 만듭니다.' } },
        { t: tHit, name: '송구에 맞음', focus: ['BR', 'ball'], body: '1루 송구가 레인 밖을 달리던 타자주자에게 맞았어요. 송구를 받는 수비를 방해한 것이므로 타자 아웃, 볼데드.', lines: {} },
        { t: tHit + 2, name: '정리', focus: 'all', body: '홈~1루 후반 절반은 레인 안(KBO는 안쪽 흙까지)으로. 다른 주자가 있었다면 원래 베이스로 돌아가요.', lines: {} }
      ];
    }
    return make({ actors: a, run: { BR }, ball, say, beats, frame: [-6, 26, -6, 26], tasks: { C: ['번트 처리', '1루 송구'], '1B': ['1루 커버'] }, roles: { C: 'field', '1B': 'cover', '2B': 'cover', P: 'hold' }, T1: (runOut.BR || 3) + 3, runOut, zones: [{ pts: LANE, c: 'rgba(255,255,255,.75)', s: '#ffffff' }, { pts: INNER, c: 'rgba(31,138,76,.35)', s: 'rgba(20,92,51,.9)' }] });
  }

  // ---------- 13. 포스 해제 ----------
  function force(v) {
    if (v === 'back') {
      const a = base(); const fp = [-24, 47], tF = 1.9;
      a.LF.run(fp, 7, 0.1); a.SS.run(GL['2B'].map((x, i) => x + (i ? 0 : -1)), 6, 0.3); a['2B'].run([10, 30], 4, 0.3); a['3B'].run([-17, 28], 4, 0.3);
      const R1 = plan(LEAD.R1).run(GL['2B'].map((x, i) => x + (i ? 0.6 : 1.2)), 7, 0.1);
      R1.run([7.5, 32], 6, 1.8); const tBack = 1.8;
      const BR = plan(LEAD.BR).run(B['1B'], 6.4, 0.25);
      const ball = [pitch(), fly([0, 0.8], fp, 0, tF, 9), ground(fp, [-23, 45], tF, tF + 0.3, { hop: 0.4, n: 1 }), held('LF', tF + 0.35)];
      const th = throwTo([-23, 45], GL['2B'].map((x, i) => x + (i ? 0.4 : -0.6)), tF + 0.7, 28);
      ball.push(th, held('SS', th.t1));
      walkOff(R1, th.t1 + 1, [16, 50]);
      const say = [{ who: null, at: [6, 30], t0: 1.3, t1: 2.6, text: '(잡힌 줄 알고 1루로 돌아감)' }, { who: 'SS', t0: th.t1 - 0.3, t1: th.t1 + 1, text: '2루 밟기!' }, call('2B', th.t1 + 0.1, '포스 아웃!', 2)];
      const beats = [
        { t: -0.9, name: '상황: 주자 1루', focus: 'all', body: '주자 1루. 타구는 좌익수 앞 짧은 뜬공.', lines: {} },
        { t: 1.2, name: '2루를 밟은 주자', focus: ['R1'], body: '1루 주자가 2루를 밟고 지나갔어요. 타자주자는 아직 살아 있어서 이 주자는 여전히 2루로 밀리는(포스) 상태예요.', lines: {} },
        { t: tBack, name: '되돌아감 → 포스 부활', focus: ['R1', 'ball'], body: '주자가 공이 잡힌 줄 알고 1루 쪽으로 돌아가요. 하지만 공은 원바운드. 다음 베이스를 밟았다가 원래 베이스 쪽으로 돌아가면 포스가 다시 살아나요.', lines: { LF: '바운드로 잡고 바로 2루로 던집니다.' } },
        { t: th.t1, name: '2루 포스 아웃', focus: ['SS', 'R1'], body: '유격수가 공을 받고 2루 베이스만 밟으면 아웃이에요. 주자를 쫓아가 태그할 필요가 없어요.', lines: {} },
        { t: th.t1 + 1.6, name: '정리', focus: 'all', body: '포스는 "뒤에서 밀려 돌아갈 곳이 없을 때" 생겨요. 뒤 주자(타자주자)가 살아 있는 한, 앞 주자가 다음 베이스를 밟았다 돌아가도 여전히 밀리는 상태예요.', lines: {} }
      ];
      return make({ actors: a, run: { R1, BR }, ball, say, beats, tasks: { LF: ['바운드 포구', '2루 송구'], SS: ['2루 커버 · 베이스 터치'] }, roles: { LF: 'field', SS: 'cover' }, T1: th.t1 + 3.2, runOut: { R1: th.t1 + 0.1 } });
    }
    const forced = v === 'on';
    const a = base(); const gp = [17.5, 25], tF = 1.05;
    a['1B'].run(gp, 4, 0.1); a.SS.run(GL['2B'].map((x, i) => x + (i ? 0 : -1)), 6, 0.3); a['2B'].run([10, 31], 4, 0.3); a.P.run(forced ? GL['1B'] : [11, 15], 6, 0.3);
    const R1 = plan(LEAD.R1).run(along(B['1B'], B['2B'], 21), 7, 0.1);
    const BR = plan(LEAD.BR).run(B['1B'], 6.4, 0.25);
    const ball = [pitch(), ground([0, 0.6], gp, 0.02, tF, { hop: 0.8, n: 3 }), held('1B', tF)];
    let say, beats, runOut = {}, T1, tasks;
    if (!forced) {
      a['1B'].run(GL['1B'], 5, tF + 0.05);
      const tStep = a['1B'].end()[0];
      const th = throwTo(GL['1B'], [-0.8, 37.4], tStep + 0.25, 24);
      ball.push(...[]); ball.length = 2; ball.push(held('1B', tF, th.t0), th, held('SS', th.t1));
      R1.run([-0.2, 37.2], 6, R1.end()[0]);
      const tR = R1.end()[0], tTag = Math.max(tR, th.t1) + 0.15;
      a.SS.run([-0.6, 37.6], 3, th.t1);
      runOut = { BR: tStep, R1: tTag }; walkOff(BR, tStep + 0.6, [26, 8]); walkOff(R1, tTag + 1, [16, 50]);
      say = [call('1B', tStep, '타자 아웃', 1.6), { who: '1B', t0: th.t0, t1: th.t1 + 0.6, text: '태그!' }, { who: 'SS', t0: tTag - 0.2, t1: tTag + 1, text: '태그 아웃' }];
      T1 = tTag + 3;
      tasks = { '1B': ['포구 → 1루 베이스 먼저', '"태그!" 외치며 2루 송구'], SS: ['2루 커버 · 주자 태그'] };
      beats = [
        { t: -0.9, name: '상황: 1사 1루', focus: 'all', body: '1사 1루, 1루수 쪽 땅볼.', lines: {} },
        { t: tF, name: '1루 베이스 먼저', focus: ['1B', 'BR'], body: '1루수가 공을 잡고 가까운 1루 베이스를 먼저 밟았어요. 타자주자 아웃.', lines: {} },
        { t: th.t0, name: '포스 해제', focus: ['1B', 'R1', 'SS'], body: '뒤 주자(타자주자)가 아웃됐으니 1루 주자는 1루로 돌아갈 수 있어요. 더 이상 밀리는 상태가 아니라서, 2루에서는 베이스를 밟는 것만으로 아웃이 안 돼요.', lines: { '1B': '"태그!"라고 외쳐 받는 사람에게 알립니다.' } },
        { t: tTag, name: '태그 아웃', focus: ['SS', 'R1'], body: '유격수가 2루로 들어오는 주자를 태그해야 아웃이에요.', lines: {} },
        { t: tTag + 1.5, name: '정리', focus: 'all', body: '병살은 앞 주자부터(2루 포스 → 1루)가 기본. 1루를 먼저 밟으면 2루는 태그 플레이가 돼요. 주자가 다시 1루로 돌아가면 런다운이 돼요.', lines: {} }
      ];
    } else {
      const th = throwTo(gp, [-0.6, 37.6], tF + 0.35, 24);
      ball.length = 2; ball.push(held('1B', tF, th.t0), th, held('SS', th.t1));
      const t2 = throwTo([-0.6, 37.6], [19.1, 20.2], th.t1 + 0.45, 26);
      ball.push(t2, held('P', t2.t1)); ball.splice(ball.length - 3, 1, held('SS', th.t1, t2.t0));
      R1.run([-0.2, 37.2], 6, R1.end()[0]); a.SS.run([-0.6, 37.6], 3, th.t1 - 0.4);
      const tB = BR.end()[0];
      runOut = { R1: th.t1 + 0.05, BR: t2.t1 }; walkOff(R1, th.t1 + 1, [16, 50]); walkOff(BR, tB + 0.6, [26, 8]);
      say = [{ who: 'SS', t0: th.t1 - 0.2, t1: th.t1 + 1, text: '베이스 밟기!' }, call('2B', th.t1 + 0.05, '포스 아웃', 1.6), call('1B', t2.t1 + 0.05, '아웃! 병살', 2)];
      T1 = t2.t1 + 3;
      tasks = { '1B': ['포구', '2루 송구(앞 주자부터)'], SS: ['2루 베이스 터치', '1루 송구'], P: ['1루 커버'] };
      beats = [
        { t: -0.9, name: '상황: 1사 1루', focus: 'all', body: '1사 1루, 1루수 쪽 땅볼.', lines: {} },
        { t: tF, name: '앞 주자부터', focus: ['1B', 'SS'], body: '1루수가 2루로 먼저 던져요. 타자주자가 살아 있으니 1루 주자는 2루로 밀리는 상태(포스)예요.', lines: { P: '1루 커버를 들어갑니다.' } },
        { t: th.t1, name: '2루 포스 아웃', focus: ['SS', 'R1'], body: '유격수는 공을 받고 2루 베이스만 밟으면 아웃이에요.', lines: {} },
        { t: t2.t1, name: '1루도 아웃 = 병살', focus: ['P', 'BR'], body: '이어서 1루로 던져 타자주자도 아웃. 3-6-1 병살이에요.', lines: {} },
        { t: t2.t1 + 1.5, name: '정리', focus: 'all', body: '타자주자가 1루에서 세이프면 1루 주자는 계속 밀리는 상태라 2루 포스 아웃. 타자주자가 먼저 아웃되면 포스가 풀려 태그가 필요해요.', lines: {} }
      ];
    }
    return make({ actors: a, run: { R1, BR }, ball, say, beats, tasks, roles: { '1B': 'field', SS: 'cover', P: 'cover' }, T1, runOut });
  }

  // id는 규칙 탭(rules.js)의 id와 같게. variants: [키, 버튼 이름]
  const RS = [
    { id: 'ifly', build: ifly, variants: [['drop', '공을 놓쳤을 때'], ['catch', '잡았을 때']] },
    { id: 'ci', build: ci, variants: [['base', '방해 적용'], ['sf', '결과 선택(희생플라이)']] },
    { id: 'two', build: two },
    { id: 'obs', build: obs, variants: [['a', '플레이 중인 주자(즉시 볼데드)'], ['b', '플레이 없는 주자(나중에 판단)']] },
    { id: 'int', build: intf, variants: [['run', '주자의 방해'], ['bat', '타자의 방해']] },
    { id: 'appeal', build: appeal },
    { id: 'time', build: time, variants: [['tag', '태그 아웃 → 득점 인정'], ['force', '1루 전 아웃 → 득점 없음']] },
    { id: 'k3', build: k3, variants: [['go', '1루가 빔 → 뛸 수 있음'], ['auto', '1사 1루 → 자동 아웃']] },
    { id: 'drop', build: drop, variants: [['drop', '일부러 떨어뜨림'], ['legal', '손대지 않고 바운드']] },
    { id: 'oop', build: oop },
    { id: 'balk', build: balkP, variants: [['nostop', '세트 정지 없음'], ['stop', '동작 중단'], ['quick', '퀵 피치'], ['drop', '공 떨어뜨림']] },
    { id: 'balk2', build: balkK, variants: [['fake13', '1·3루 던지는 척'], ['step', '디딤 방향 위반'], ['empty', '빈 베이스 송구'], ['fake2', '2루 페이크(정상)'], ['off', '발 빼고 페이크(정상)']] },
    { id: 'balk3', build: balkJ, variants: [['dead', '기본: 모두 한 베이스'], ['play', '안타면 플레이 인정'], ['wild', '보크 견제가 빠지면'], ['hidden', '히든볼 트릭']] },
    { id: 'lane', build: lane, variants: [['out', '레인 밖 → 아웃'], ['legal', '레인 안 → 정상']] },
    { id: 'force', build: force, variants: [['off', '1루 먼저 → 태그'], ['on', '2루 먼저 → 포스'], ['back', '되돌아가면 다시 포스']] }
  ];
  const cache = {};
  BTM.RULE_SC = RS;
  BTM.getRuleScene = (id, v) => {
    const r = RS.find((x) => x.id === id); if (!r) return null;
    const vv = r.variants && r.variants.some((x) => x[0] === v) ? v : r.variants ? r.variants[0][0] : null;
    const key = id + ':' + vv;
    if (!cache[key]) { const sc = r.build(vv); sc.variant = vv; sc.two = false; cache[key] = sc; }
    return cache[key];
  };
})();
