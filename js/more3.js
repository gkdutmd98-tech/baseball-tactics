/* 야구 전술 교본 — 전진 수비 (작전 대응)
   rs: '3' | '23' | '13' | '123', out1: 1사(1·3루수와 투수만 전진, 키스톤은 병살 위치), dir: 'SS' | '2B' | '3B' | '1B' | 'C' */
(function () {
  const BTM = window.BTM;
  const { B, GL, DP, LEAD, POS, POS_KO, D, along, plan, pitch, ground, held, throwTo } = BTM;
  const { base, finish } = BTM._b;
  const M = BTM._m;

  function ifIn(o) {
    const { rs, dir } = o, out1 = !!o.out1;
    const r1 = rs === '13' || rs === '123', r2 = rs === '23' || rs === '123', force = rs === '123';
    const allIn = !out1;
    const IN = { '1B': [17.6, 21.6], '2B': [6.2, 30.5], SS: [-8.4, 30.5], '3B': [-17.6, 21.8] };
    const start = allIn ? { ...IN } : { '1B': IN['1B'], '3B': IN['3B'], '2B': DP['2B'], SS: DP.SS };
    const a = base(start);
    const b1 = [19.2, 20.0], c2 = [0.6, 38.3], hp = [0.15, 0.4];
    const dpPlay = out1 && (dir === 'SS' || dir === '2B');
    const FP = {
      SS: allIn ? [-8.6, 28.4] : [-7.6, 32.2], '2B': allIn ? [7.2, 28.6] : [7.4, 32.6],
      '3B': [-15.6, 19.8], '1B': [15.4, 19.9], C: force ? [-0.9, 3.2] : [-1.5, 5.4]
    };
    const fp = FP[dir];
    const tF = { SS: allIn ? 0.85 : 1.05, '2B': allIn ? 0.85 : 1.1, '3B': 0.75, '1B': 0.75, C: 1.35 }[dir];
    const fielder = dir;
    let tR = tF + 0.3;
    // 커버
    const cov1 = dir === '1B' ? '2B' : '1B', cov3 = dir === '3B' ? 'SS' : '3B';
    const cov2 = dir === 'SS' ? '2B' : dir === '2B' ? 'SS' : dir === '1B' ? 'SS' : '2B';
    a.C.to([0, -0.5], 0.1, 0.5);
    if (out1) a.P.to([0, 16.9], -0.45, 0.1).run([0.4, 14.2], 4, 0.15); else a.P.to([0, 16.9], -0.45, 0.1).to([-0.6, 16.8], 0.3, 0.9);
    a.RF.run([29, 25], 7, 0.3); a.CF.run([-1, 54], 7, 0.3); a.LF.run([-29, 28], 7, 0.3);
    let ball, th1, th2 = null, rcv1, rcv2 = null, T1, tag = false;
    const say = [], beats = [], tasks = {}, roles = {};
    // 처리자 이동
    if (fielder === 'C') a.C.to([0, -0.5], 0.1, 0.3).run(fp, 5, 0.35);
    else a[fielder].run(fp, 4.5, 0.08);
    // 볼 출발
    const bunty = fielder === 'C';
    const gnd = ground([0, 0.6], fp, 0.02, tF, bunty ? { hop: 0.2, n: 2, ex: 1.2 } : { hop: 0.8, n: 2 });
    if (dpPlay) {
      // 키스톤 병살 (1사 1·3루·만루): 이닝 종료면 득점 무효
      const piv = dir === 'SS' ? '2B' : 'SS', rcv = dir === 'SS' ? [0.6, 38.4] : [-0.3, 38.5], pv = dir === 'SS' ? [1.2, 37.4] : [1.6, 38.0];
      a[piv].run(rcv, 6.5, 0.15);
      a[fielder].to(along(fp, rcv, 0.8), tR, tR + 0.3);
      th1 = throwTo(fp, rcv, tR, dir === 'SS' ? 22 : 18, { apex: 0.6 });
      a[piv].to(pv, th1.t1 + 0.05, th1.t1 + 0.38);
      th2 = throwTo(pv, GL['1B'], th1.t1 + 0.38, 27, { apex: 1.0 });
      a['1B'].run(GL['1B'], 5, 0.15);
      a['3B'].run([-18.6, 20.8], 4, 0.3);
      rcv1 = piv; rcv2 = '1B';
      tasks[fielder] = ['포구', `${POS_KO[piv]}에게 송구`]; tasks[piv] = ['2루 커버', '1루로 피벗 송구']; tasks['1B'] = ['1루 커버'];
      roles[fielder] = 'field'; roles[piv] = 'cover'; roles['1B'] = 'cover';
    } else if (fielder === 'C' && !force) {
      // 1사 1·3루 포수 앞: 3루 주자 묶고 1루 하나
      const tLook = tF + 0.15; tR = tF + 1.05;
      a.C.to([-1.4, 5.3], tLook, tLook + 0.35).to(along(fp, GL['1B'], 0.6), tR, tR + 0.3);
      th1 = throwTo(fp, GL['1B'], tR, 25, { apex: 0.8 });
      a['1B'].run(GL['1B'], 5, 0.15); a['3B'].run([-18.6, 20.8], 5, 0.15); a['2B'].run([0.9, 38.0], 6, 0.3); a.SS.run([-13.5, 27], 6, 0.3);
      rcv1 = '1B';
      tasks.C = ['포구 후 3루 주자 묶기', '1루 송구 (2루는 보지 않음)']; tasks['1B'] = ['1루 커버']; tasks['3B'] = ['3루 귀루 송구 대비 (런다운 가능)'];
      roles.C = 'field'; roles['1B'] = 'cover'; roles['3B'] = 'cover';
    } else {
      // 홈 승부 (태그 또는 포스)
      const homeTo = force ? [0.15, 0.9] : [0.2, 0.9];
      if (fielder === 'C') {
        a.C.to(hp, tF + 0.05, tF + 0.6);
        th1 = null; rcv1 = 'C';
      } else {
        a[fielder].to(along(fp, homeTo, 0.8), tR, tR + 0.3);
        th1 = throwTo(fp, homeTo, tR, dir === '3B' || dir === '1B' ? 24 : 29, { apex: 0.6, h1: force ? 1.1 : 0.6 });
        a.C.to(force ? hp : [0.1, 0.5], 0.6, 1.1);
        rcv1 = 'C';
      }
      const tHome = th1 ? th1.t1 : tF + 0.6;
      if (force) {
        const pv = [1.4, 1.8];
        a.C.to(pv, tHome + 0.05, tHome + 0.4);
        th2 = throwTo(pv, b1, tHome + 0.4, 28, { apex: 0.9 }); rcv2 = cov1;
      } else {
        tag = true;
        a.C.to([-0.6, 0.9], tHome, tHome + 0.2).to([0.3, 1.8], tHome + 0.35, tHome + 0.75);
      }
      a[cov1].run(cov1 === '1B' ? GL['1B'] : b1, cov1 === '1B' ? 5 : 7, 0.15);
      a[cov3].run([-18.6, 20.8], cov3 === 'SS' ? 7 : 4, 0.15);
      if (cov2 !== fielder && cov2 !== cov1 && cov2 !== cov3) a[cov2].run(cov2 === 'SS' ? [-0.8, 38.1] : [0.9, 38.0], 6, 0.2);
      tasks[fielder] = fielder === 'C' ? ['포구 후 홈플레이트 밟기', '1루로 송구'] : ['앞으로 나오며 포구', '즉시 홈 송구'];
      if (fielder !== 'C') tasks.C = force ? ['홈플레이트 밟고 받기', '1루로 송구'] : ['홈 앞에서 받아 태그', '태그 후 후속 주자 진루 억제'];
      tasks[cov1] = force ? ['1루 커버', '받은 뒤 남은 주자 확인'] : ['1루 베이스 점령'];
      tasks[cov3] = ['3루 베이스 점령'];
      if (!tasks[cov2]) tasks[cov2] = ['2루 베이스 점령'];
      roles[fielder] = 'field'; roles.C = fielder === 'C' ? 'field' : 'cover'; roles[cov1] = 'cover'; roles[cov3] = 'cover'; if (!roles[cov2]) roles[cov2] = 'cover';
    }
    // 주자
    const freezeC = fielder === 'C' && !force;
    if (freezeC) a.R3 = plan(LEAD.R3).to([-14.6, 14.4], 0.05, 1.0).to([-18.6, 18.8], tF + 0.2, tF + 0.9);
    else if (dpPlay) a.R3 = plan(LEAD.R3).run([-1.0, -0.4], 6.8, 0.1);
    else a.R3 = plan(LEAD.R3).run(force ? [-2.6, 2.4] : [-1.6, 1.2], 7, 0.1);
    if (r2) a.R2 = plan(LEAD.R2).run([-19.6, 19.8], 7, 0.1);
    if (r1) a.R1 = plan(LEAD.R1).run([0.4, 38.0], 7, 0.1);
    const brStop = dpPlay || force ? [23, 23] : [22.3, 22.6];
    a.BR = plan(LEAD.BR).run(brStop, 6.3, 0.3);
    // 볼 목록
    ball = [pitch(), gnd];
    if (th1) ball.push(held(fielder, tF, th1.t0), th1, held(rcv1, th1.t1, th2 ? th2.t0 : 99));
    else ball.push(held('C', tF, th2.t0));
    if (th2) ball.push(th2, held(rcv2, th2.t1));
    const tEnd = th2 ? th2.t1 : th1 ? th1.t1 : tF + 1;
    const tN = tEnd + 0.35;
    T1 = tN + 2.4;
    for (const k of POS) { if (!tasks[k]) tasks[k] = [k === 'P' ? (out1 ? '투구 후 앞으로 나와 정면 타구 대비' : '마운드에서 빈 베이스 확인') : k === 'C' ? '홈 지킴' : ['LF', 'CF', 'RF'].includes(k) ? '내야 뒤 백업' : '베이스 점령']; if (!roles[k]) roles[k] = ['LF', 'CF', 'RF'].includes(k) ? 'back' : 'hold'; }
    // 글
    const RS = { '3': '주자 3루', '23': '주자 2·3루', '13': '주자 1·3루', '123': '만루' }[rs];
    const OUTS = out1 ? '1사' : r1 ? '무사' : '무사·1사';
    const depth = allIn ? '내야 전원이 베이스 라인 앞으로 나옵니다.' : '1루수·3루수는 베이스 라인 앞으로 나오고, 투수도 투구 뒤 앞으로 나옵니다. 키스톤은 병살 위치입니다.';
    const lines0 = allIn ? { SS: '베이스 라인 앞에 섭니다.', '2B': '베이스 라인 앞에 섭니다.', '1B': '베이스 라인 앞에 섭니다.', '3B': '베이스 라인 앞, 3루 주자 옆에 섭니다.' } : { '1B': '베이스 라인 앞에 섭니다.', '3B': '베이스 라인 앞에 섭니다.', SS: '병살 위치에 섭니다.', '2B': '병살 위치에 섭니다.', P: '투구 뒤 앞으로 나옵니다.' };
    beats.push({ t: -1.6, name: '상황 확인: 전진 수비', focus: 'infield', body: `${OUTS} ${RS}, 우타자. ${depth}${r1 && allIn ? ' 1루 주자의 2루 도루는 무관심 도루로 그냥 보냅니다.' : ''}`, lines: lines0 });
    beats.push({ t: 0, name: `타격: ${{ SS: '유격수', '2B': '2루수', '3B': '3루수', '1B': '1루수', C: '포수 앞' }[dir]} 땅볼`, focus: ['ball', fielder, 'R3'], body: dpPlay ? '병살 위치의 키스톤 쪽 타구입니다. 1사이므로 병살로 이닝을 끝냅니다.' : freezeC ? '포수 앞에 떨어진 느린 타구입니다.' : '3루 주자가 땅볼에 홈으로 뜁니다.', lines: { [fielder]: '앞으로 나오며 포구합니다.' } });
    if (dpPlay) {
      beats.push({ t: tF, name: '병살 시작', focus: [fielder, rcv1, 'R1', 'ball'], body: '3루 주자는 들어오지만, 병살로 세 번째 아웃을 잡으면 득점은 인정되지 않습니다.', lines: { [fielder]: '2루로 송구합니다.', [rcv1]: '2루를 밟고 받습니다.' } });
      beats.push({ t: th1.t1, name: '피벗 → 1루', focus: [rcv1, '1B', 'BR', 'ball'], body: '2루 포스 뒤 1루로 던져 이닝을 끝냅니다.', lines: { [rcv1]: '1루로 피벗 송구합니다.', '1B': '베이스를 밟고 받습니다.' } });
      beats.push({ t: th2.t1, name: '병살, 득점 무효', focus: ['1B', 'BR', 'R3', 'ball'], body: '세 번째 아웃이 포스아웃이라 3루 주자의 득점은 인정되지 않습니다.', lines: {} });
    } else if (freezeC) {
      beats.push({ t: tF, name: '주자 묶기', focus: ['C', 'R3', '3B', 'ball'], body: '주자 묶기: 포수는 공을 든 채 3루 주자를 봅니다. 주자가 멀리 나와 있으면 런다운으로 잡고(협공 장면 참고), 아니면 3루에 묶어 둡니다.', lines: { C: '주자 묶기: 3루 주자를 쳐다봐 귀루시킵니다.', '3B': '귀루 송구를 받을 준비를 합니다.' } });
      beats.push({ t: th1.t0, name: '1루 하나', focus: ['C', '1B', 'BR', 'ball'], body: '2루는 거들떠보지 않고 1루에서 아웃 하나를 확실히 잡습니다.', lines: { C: '1루로 송구합니다.', '1B': '베이스를 밟고 받습니다.' } });
    } else {
      beats.push({ t: tF, name: fielder === 'C' ? '포수가 직접 홈 밟기' : '포구 → 홈', focus: [fielder, 'C', 'R3', 'ball'], body: fielder === 'C' ? '만루라 포스입니다. 포수가 공을 잡고 직접 홈플레이트를 밟습니다.' : force ? '만루라 홈은 포스입니다. 포수는 홈플레이트를 밟고 받습니다.' : '포구하자마자 홈으로 낮게 던집니다.', lines: fielder === 'C' ? { C: '홈플레이트를 밟습니다.' } : { [fielder]: '스텝 하나로 홈에 송구합니다.', C: force ? '홈플레이트 앞쪽 모서리를 밟고 받습니다.' : '홈 앞에서 받을 준비를 합니다.' } });
      if (th1) beats.push({ t: th1.t1, name: force ? '홈 포스아웃' : '홈 태그', focus: ['C', 'R3', 'ball'], body: force ? '밟기만 하면 아웃입니다.' : '포수가 홈 앞에서 받아 태그합니다.', lines: { C: force ? '밟고 받습니다.' : '슬라이딩 쪽으로 태그합니다.' } });
      if (th2) beats.push({ t: th2.t1, name: '1루까지 병살', focus: [rcv2, 'BR', 'ball'], body: '포수는 안쪽으로 한 걸음 나와 타자주자와 겹치지 않는 길로 1루에 던집니다.', lines: { [rcv2]: '베이스를 밟고 받습니다.' } });
    }
    const nextLines = { C: tag ? '태그 후 바로 일어나 후속 주자의 진루를 억제합니다.' : '홈을 지키며 남은 주자를 봅니다.' };
    if (r1) nextLines['2B'] = '1루 주자는 진루 억제만 하고 무리해서 잡으려 하지 않습니다.';
    beats.push({ t: tN, name: '다음 플레이', focus: ['C', 'BR', r2 ? 'R2' : r1 ? 'R1' : 'BR', cov1], body: dpPlay ? '이닝 종료. 그래도 마지막 송구가 빠질 때를 대비해 백업은 끝까지 갑니다.' : `다음 플레이: 내야수는 모두 베이스를 점령하고, 포수는 후속 주자의 진루를 억제합니다.${r1 ? ' 1루 주자는 진루 억제만 하고 무리해서 잡지 않습니다.' : ''}`, lines: nextLines });
    beats.push({ t: T1 - 0.8, name: '정리', focus: 'all', body: out1 ? '핵심: 1사 1·3루·만루 전진 수비는 1·3루수와 투수만. 키스톤 쪽 타구는 병살로 이닝을 끝내고, 코너 쪽 타구는 홈을 막습니다.' : '핵심: 전진 수비는 홈이 먼저. 송구 뒤에는 모두 베이스를 점령하고 후속 주자의 진루를 막습니다.', lines: {} });
    if (tag) say.push({ who: 'C', t0: (th1 ? th1.t1 : tF) + 0.05, t1: (th1 ? th1.t1 : tF) + 0.9, text: '태그!' });
    if (!dpPlay && !freezeC) say.push({ who: 'C', t0: Math.max(0.2, tF - 0.5), t1: tF + 0.3, text: '홈! 홈!' });
    if (freezeC) say.push({ who: 'C', t0: tR - 0.1, t1: tR + 0.6, text: '1루!' });
    const checks = { ready: [] };
    if (th1 && rcv1 === 'C') checks.ready.push({ who: 'C', pt: force ? hp : [0.1, 0.5], t: th1.t1 + 0.01, label: '홈 받는 위치' });
    const looks = freezeC ? [{ who: 'C', t0: tF - 0.1, t1: tR - 0.25, at: [-18.6, 18.8] }] : [];
    return finish({ actors: a, runners: Object.assign({}, r1 && { R1: '주자' }, r2 && { R2: '주자' }, { R3: '주자', BR: '타자' }), T1, ball, roles, say, beats, tasks, checks, looks });
  }

  BTM._i = { ifIn };
})();
