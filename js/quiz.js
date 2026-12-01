/* 야구 전술 교본 — 오늘의 퀴즈
   이 파일과 index.html의 <script src="js/quiz.js"> 한 줄만 지우면 원래 앱 그대로 돌아갑니다. */
(function () {
  const BTM = window.BTM, $ = (id) => document.getElementById(id);
  const { D, along, unit, posAt, POS, POS_KO } = BTM;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LV = { 1: '쉬움', 2: '보통', 3: '어려움' };
  const N = 5;

  // 시간 도우미
  const throws = (sc) => sc.ball.filter((b) => b.k === 'throw' && b.apex > 0 && b.t0 > -0.5);
  const tCatch = (sc, who) => (sc.ball.find((b) => b.k === 'held' && b.who === who && b.t0 > 0.3) || { t0: 0.4 }).t0;
  const timeOf = (sc, v) => (typeof v === 'function' ? v(sc) : typeof v === 'string' && v.startsWith('catch:') ? tCatch(sc, v.slice(6)) : v);

  // ===== 문제 (엄선) =====
  // mc: 고르기 · spot: 후보 3곳 중 탭 · role: 내 포지션 임무 고르기
  const QS = [
    // 기초
    { k: 'b1', id: 's1', tq: 0.3, type: 'mc', lv: 1, pos: 'C', q: '주자 없음, 유격수 땅볼. 1루 송구가 빠질 때를 대비해 1루 뒤로 백업을 가는 두 사람은?', opts: ['포수와 우익수', '2루수와 투수', '3루수와 좌익수'], ans: 0, why: '1루 송구 뒤에는 포수(파울 지역)와 우익수가 백업을 갑니다.' },
    { k: 'b2', id: 's1', tq: 0.3, type: 'spot', lv: 1, pos: 'C', who: 'C', tAns: (sc) => throws(sc)[0].t1, cands: (sc, truth) => [truth, [0, -1.0], [17.0, 22.6]], q: '공이 1루에 닿는 순간 포수는 어디에 있어야 할까요? 동그라미 하나를 누르세요.', why: '포수는 1루 파울 지역 뒤로 달려가 빠지는 송구에 대비합니다.' },
    { k: 'b3', id: 'g2b', tq: 0.3, type: 'mc', lv: 1, pos: 'P', q: '주자 없음, 2루수 땅볼. 투수는 먼저 어떻게 움직일까요?', opts: ['마운드에 그대로 남는다', '1루 쪽으로 출발', '홈 뒤로 백업', '2루 쪽으로 가서 커버'], ans: 1, why: '1루 쪽 타구면 투수는 무조건 1루 쪽으로 출발합니다. 1루수가 베이스에 들어가면 멈추면 됩니다.' },
    { k: 'b4', id: 's2', tq: 0.5, type: 'mc', lv: 1, pos: 'P', q: '1루수가 타구를 쫓아 끌려 나갔습니다. 1루 베이스는 누가 커버할까요?', opts: ['2루수', '투수', '포수'], ans: 1, why: '1루수가 끌려 나가면 투수가 1루를 커버해 토스를 받습니다.' },
    { k: 'b5', id: 'g3b', tq: 0.3, type: 'mc', lv: 1, pos: 'SS', q: '3루수가 앞으로 대시해 땅볼을 잡습니다. 유격수는?', opts: ['2루 커버', '3루수 뒤 백업', '1루 쪽 백업', '유격수 뒤 백업'], ans: 1, why: '유격수는 3루수 뒤를 받칩니다.' },
    // 단타
    { k: 'c1', id: 's4', tq: 0.4, type: 'mc', lv: 2, pos: 'SS', q: '무사 1루, 중견수 앞 안타. 1루 주자가 3루를 노립니다. 3루 송구의 중계를 나가는 사람은?', opts: ['유격수', '2루수', '1루수'], ans: 0, why: '3루로 가는 송구의 중계는 기본적으로 유격수입니다. 2루수는 우중간보다 오른쪽 타구일 때 나갑니다.' },
    { k: 'c2', id: 's5', tq: 0.4, type: 'mc', lv: 3, pos: '2B', q: '무사 1루, 우익수 앞 안타. 1루 주자가 3루를 노립니다. 이번 중계는 누가?', opts: ['유격수', '2루수', '1루수'], ans: 1, why: '우중간보다 오른쪽 타구는 2루수가 중계를 나갑니다. 유격수는 2루를 지킵니다.' },
    { k: 'c3', id: 's4', tq: 'catch:CF', type: 'spot', lv: 2, pos: 'SS', who: 'SS', tAns: (sc) => throws(sc)[0].t0, q: '중견수가 공을 잡았습니다. 송구하는 순간 중계맨 유격수는 어디에 있어야 할까요?', why: '중견수와 3루를 잇는 일직선 위, 송구가 한 번에 닿는 거리에 섭니다.' },
    { k: 'c4', id: 's7', tq: 0.4, type: 'mc', lv: 2, pos: '1B', q: '주자 2루, 중견수 앞 안타. 홈 송구를 홈 앞에서 커트하는 사람(커트맨)은?', opts: ['1루수', '3루수', '투수'], ans: 0, why: '중전·우전 안타의 홈 커트맨은 1루수입니다. 좌전이면 3루수가 맡습니다.' },
    { k: 'c5', id: 's6', tq: 0.4, type: 'mc', lv: 2, pos: '3B', q: '주자 2루, 좌익수 앞 안타. 홈 송구의 커트맨은?', opts: ['1루수', '3루수', '유격수'], ans: 1, why: '좌전 안타는 3루수가 홈 앞 커트맨입니다.' },
    { k: 'c6', id: 's7', tq: 'catch:CF', type: 'spot', lv: 2, pos: '1B', who: '1B', tAns: (sc) => throws(sc)[0].t0 + 0.3, q: '중견수가 공을 잡았습니다. 홈 커트맨 1루수는 어디에 서 있어야 할까요?', why: '중견수–홈 일직선 위, 홈에서 13m쯤 앞입니다.' },
    { k: 'c7', id: 's7', tq: 3.4, type: 'mc', lv: 1, pos: 'C', q: '중견수가 홈으로 던졌고 홈에서 충분히 승부가 됩니다. 포수의 콜은?', opts: ['노 컷!', '커트! 2루!', '커트! 3루!'], ans: 0, why: '승부가 되면 "노 컷!"으로 통과시키고, 늦으면 잘라서 뒤 주자를 막습니다.' },
    { k: 'c8', nx: 1, id: 's7', tq: 6.1, type: 'mc', lv: 2, pos: 'C', q: '홈에서 태그했습니다. 포수가 바로 할 일은?', opts: ['홈을 지키며 3루 주자만 본다', '후속 주자(타자주자)의 진루를 억제한다', '커트맨에게 공을 돌려준다', '3루로 던져 1루 주자를 잡는다'], ans: 1, why: '태그 뒤에는 곧바로 일어나 후속 주자를 보고, 2루로 뛰면 2루에 던집니다.' },
    { k: 'c9', id: 's7', tq: 0.4, type: 'role', lv: 1, pos: 'P', q: '이 장면(주자 2루 중전 안타)에서 투수의 임무는?', why: '홈 송구 뒤, 송구 연장선으로 백업을 갑니다.' },
    { k: 'c10', id: 'sg0C', tq: 'catch:CF', type: 'spot', lv: 2, pos: '2B', who: '2B', tAns: (sc) => throws(sc)[0].t0, q: '주자 없음, 중견수 앞 안타. 중견수가 공을 잡았습니다. 가까운 키스톤 2루수는 어디로?', why: '주자가 없어도 가까운 키스톤은 외야수와 2루를 잇는 일직선으로 나가 중계합니다.' },
    // 장타
    { k: 'g1', id: 's9', tq: 0.4, type: 'mc', lv: 2, pos: 'SS', q: '무사 1루, 좌중간 장타. 첫 번째(앞) 중계를 나가는 사람은?', opts: ['유격수', '2루수', '3루수'], ans: 0, why: '좌중간은 유격수가 앞 중계, 2루수가 뒤에서 받치며 콜합니다.' },
    { k: 'g2', id: 's10', tq: 0.4, type: 'mc', lv: 2, pos: '2B', q: '무사 1루, 우중간 장타. 앞 중계는 누가?', opts: ['유격수', '2루수', '1루수'], ans: 1, why: '우중간은 2루수가 앞 중계, 유격수가 뒤를 받칩니다.' },
    { k: 'g3', id: 's9', tq: 0.4, type: 'mc', lv: 3, pos: '2B', q: '이중 중계에서 뒤에 선 두 번째 중계맨이 하는 가장 중요한 일은?', opts: ['앞 중계맨에게 송구 방향을 콜한다', '외야수 뒤를 백업한다', '2루를 커버한다', '앞 중계맨 옆에 나란히 선다'], ans: 0, why: '뒤 중계맨은 전체 상황이 보이므로 앞 중계맨에게 어디로 던질지 콜합니다.' },
    { k: 'g4', id: 's9', tq: 'catch:CF', type: 'spot', lv: 3, pos: 'SS', who: 'SS', tAns: (sc) => throws(sc)[0].t0, q: '중견수가 좌중간 깊숙이에서 공을 잡았습니다. 앞 중계맨 유격수는 어디에?', why: '외야수와 홈을 잇는 일직선 위, 외야수 쪽으로 깊게 나가 송구 거리를 줄입니다.' },
    { k: 'g5', id: 's9', tq: 0.4, type: 'role', lv: 2, pos: '1B', q: '이 장면(1루 주자, 좌중간 장타)에서 1루수의 임무는?', why: '홈 앞 커트맨 위치에 서서 포수 콜에 따라 커트합니다.' },
    // 내야 땅볼
    { k: 'i1', id: 'gr2', tq: 1.15, type: 'mc', lv: 2, pos: 'SS', q: '주자 2루, 유격수 정면 땅볼. 공을 잡은 유격수가 먼저 할 일은?', opts: ['잡자마자 1루로 송구', '2루 주자를 쳐다봐 묶고 1루로', '3루로 송구', '2루로 송구해 주자 귀루 확인'], ans: 1, why: '주자 묶기: 앞 주자를 먼저 묶어 진루를 막은 뒤 1루로 던집니다.' },
    { k: 'i2', id: 'gr2b', tq: 0.5, type: 'mc', lv: 2, pos: 'SS', q: '주자 2루, 3루수가 앞으로 나와 땅볼을 잡습니다. 비는 3루는 누가?', opts: ['유격수', '투수', '좌익수'], ans: 0, why: '3루수가 나가면 유격수가 3루를 채웁니다.' },
    { k: 'i3', id: 's15', tq: 0.4, type: 'mc', lv: 1, pos: '2B', q: '무사 1루, 유격수 땅볼 병살(6-4-3). 2루 커버는?', opts: ['2루수', '유격수', '1루수'], ans: 0, why: '유격수 쪽 타구면 2루수가 2루를 커버해 피벗합니다.' },
    { k: 'i4', id: 'g463', tq: 0.4, type: 'mc', lv: 1, pos: 'SS', q: '무사 1루, 2루수 땅볼 병살(4-6-3). 2루 커버는?', opts: ['2루수', '유격수', '3루수'], ans: 1, why: '2루수 쪽 타구면 유격수가 2루를 커버합니다.' },
    { k: 'i5', id: 'gr12', tq: 0.4, type: 'mc', lv: 3, pos: 'SS', q: '주자 1·2루, 3루수 땅볼 5-4-3. 비는 3루는 누가?', opts: ['유격수', '투수', '포수'], ans: 0, why: '3루수가 베이스를 떠나면 유격수가 3루를 커버합니다.' },
    { k: 'i6', id: 'g31', v: '361', tq: 2.1, type: 'mc', lv: 2, pos: 'P', q: '1루수가 멀리서 잡아 2루로 던졌습니다. 1루로 돌아갈 시간이 없다면 1루는 누가?', opts: ['투수', '2루수', '포수'], ans: 0, why: '1루수가 못 돌아가면 투수가 1루를 커버합니다(3-6-1).' },
    { k: 'i7', id: 'g31', v: 'tag', tq: 1.0, type: 'mc', lv: 3, pos: '1B', q: '1루수가 베이스 근처에서 잡아 1루를 먼저 밟았습니다. 2루는 어떤 플레이?', opts: ['포스 플레이(밟으면 아웃)', '태그 플레이', '던지지 않는다'], ans: 1, why: '1루를 먼저 밟으면 1루 주자의 포스가 풀려 2루는 태그 플레이입니다. "태그!"를 외쳐 줍니다.' },
    { k: 'i8', id: 'gr123', tq: 0.4, type: 'mc', lv: 3, pos: 'SS', q: '1사 만루, 6-4-3 병살로 이닝이 끝났습니다. 그사이 홈을 밟은 3루 주자의 득점은?', opts: ['인정된다', '인정되지 않는다'], ans: 1, why: '세 번째 아웃이 포스아웃이면 그 플레이의 득점은 인정되지 않습니다.' },
    { k: 'i9', id: 'gr2', tq: 0.4, type: 'role', lv: 1, pos: '3B', q: '이 장면(주자 2루 유격수 땅볼)에서 3루수의 임무는?', why: '3루로 돌아가 커버하고, "봐! 봐!"로 주자 위치를 알려 줍니다.' },
    // 작전 대응
    { k: 'o1', id: 'bu12', v: 'p3', tq: -0.6, type: 'mc', lv: 2, pos: 'SS', q: '무사 1·2루, 100% 작전. 투구 동작이 시작되면 유격수는?', opts: ['2루 베이스 커버', '3루로 전력 질주', '앞으로 대시', '1루 쪽 백업'], ans: 1, why: '100%에서 유격수는 투구와 동시에 3루로 들어가 1루수처럼 포스아웃시킵니다.' },
    { k: 'o2', id: 'bu12', v: 'p3', tq: 1.85, type: 'mc', lv: 1, pos: '3B', q: '투수가 3루로 던지려는데 대시한 3루수가 송구 길에 있습니다. 3루수는?', opts: ['그대로 공을 받는다', '바로 엎드려 송구 길을 비킨다', '3루 쪽으로 물러나 받을 준비', '옆으로 비켜 서서 지켜본다'], ans: 1, why: '송구 방향에 있는 수비수는 바로 엎드려 공간을 비켜 줍니다.' },
    { k: 'o3', nx: 1, id: 'bu12', v: 'safe', tq: (sc) => throws(sc).slice(-1)[0].t1 + 0.05, type: 'mc', lv: 3, pos: '2B', q: '100% 작전, 3루는 세이프였고 1루에서 타자주자를 잡았습니다. 1루를 받은 2루수는?', opts: ['3루로 던져 3루 주자를 잡는다', '3루 주자가 홈에 못 오게 견제하고, 뛰면 홈으로', '2루로 던져 타자주자를 막는다', '투수에게 돌려주고 1루를 지킨다'], ans: 1, why: '3루로 던지는 게 아니라 3루 주자의 홈 쇄도를 막는 것이 다음 플레이입니다.' },
    { k: 'o4', id: 'bu2', v: 'b1', tq: -0.3, type: 'mc', lv: 1, pos: '2B', q: '무사 2루, 번트 경계. 1루수가 대시하면 1루 커버는?', opts: ['2루수', '투수', '우익수'], ans: 0, why: '1루수가 대시하면 2루수가 1루를 커버합니다.' },
    { k: 'o5', id: 'bu2', v: 'b1', tq: -0.6, type: 'role', lv: 2, pos: '3B', q: '이 장면(무사 2루 50% 번트)에서 3루수의 임무는?', why: '3루수가 베이스를 비우면 2루 주자가 3루를 쉽게 얻으므로 3루를 지킵니다.' },
    { k: 'o6', id: 's12', tq: -0.5, type: 'mc', lv: 2, pos: '2B', q: '주자 1루, 우타자. 1루 주자가 2루로 뜁니다. 2루 커버는?', opts: ['2루수', '유격수', '투수'], ans: 0, why: '우타자일 때는 2루수가 2루를 커버하고 유격수가 뒤를 받칩니다.' },
    { k: 'o7', id: 'st2', tq: -0.5, type: 'mc', lv: 1, pos: 'LF', q: '2루 주자가 3루로 뜁니다. 3루 송구 뒤 백업은?', opts: ['좌익수', '중견수', '투수'], ans: 0, why: '3루 송구가 빠지면 바로 홈이니 좌익수가 3루 뒤를 받칩니다.' },
    { k: 'o8', id: 's13', v: 'direct', tq: 0.5, type: 'mc', lv: 3, pos: 'P', q: '1·3루 더블스틸, 포수가 2루로 직접 던집니다. 투수는?', opts: ['홈 뒤로 백업', '마운드에서 잡는 척하며 3루 페이크', '2루 쪽으로 나가 커트', '3루 커버'], ans: 1, why: '3루 주자의 홈 쇄도를 막는 것이 최우선. 투수는 마운드에서 페이크로 3루 주자를 묶습니다.' },
    { k: 'o9', id: 'pk2', v: 'cs', tq: -2.2, type: 'mc', lv: 2, pos: 'SS', q: '주자 2루 카운트 플레이. 키스톤이 2루로 뛰어드는 박자는?', opts: ['"하나"', '"둘"', '"셋"'], ans: 1, why: '"하나"에는 준비 동작만, "둘"에 뛰어들고, "셋"에 투수가 던집니다.' },
    { k: 'o10', id: 'pk2', v: 'cs', tq: -5.5, type: 'mc', lv: 1, pos: 'P', q: '키스톤이 견제 사인을 냈습니다. 투수가 반드시 할 일은?', opts: ['바로 견제한다', '확인 사인을 돌려준다', '포수를 본다'], ans: 1, why: '확인 사인이 없으면 견제는 없습니다.' },
    { k: 'o11', id: 'pk12', tq: 2.0, type: 'mc', lv: 2, pos: '1B', q: '1루 주자를 2루 쪽으로 몰고 있는데 2루 주자가 3루로 뜁니다. 1루수는?', opts: ['1루 주자를 끝까지 쫓는다', '3루로 송구한다', '1루로 돌아간다', '유격수에게 던지고 2루로 간다'], ans: 1, why: '앞 주자가 먼저입니다. 유격수의 "3루!" 콜을 듣고 3루로 던집니다.' },
    { k: 'o12', id: 's14', tq: 1.6, type: 'mc', lv: 2, pos: 'SS', q: '런다운에서 공을 던진 수비수는 어디로 갈까요?', opts: ['제자리에 멈춘다', '오른쪽으로 돌아 빠지며 송구를 따라 그쪽 끝으로', '왼쪽으로 돌아 베이스로', '주자 뒤를 따라 달린다'], ans: 1, why: '던진 사람은 오른쪽으로 빠져 주자와 부딪히지 않게 하고, 송구를 따라 그쪽 끝에 줄을 섭니다.' },
    { k: 'o13', id: 'if123a', v: 'SS', tq: 0.5, type: 'mc', lv: 2, pos: 'C', q: '무사 만루 전진 수비, 유격수가 홈으로 던집니다. 포수는?', opts: ['홈 앞에서 태그 준비', '홈플레이트를 밟고 받는다(포스)', '3루 쪽으로 나가 받는다', '홈 뒤에서 받아 태그'], ans: 1, why: '만루는 홈이 포스라 밟기만 하면 아웃. 밟고 받은 뒤 1루로 던져 병살을 노립니다.' },
    { k: 'o14', id: 'if13b', v: 'SS', tq: 0.6, type: 'mc', lv: 3, pos: 'SS', q: '1사 1·3루, 1·3루수만 전진. 병살 위치의 유격수 정면 땅볼. 어디로?', opts: ['홈', '2루 (병살)', '1루'], ans: 1, why: '1사에서 병살이면 이닝 종료, 3루 주자의 득점도 인정되지 않습니다.' },
    // 후속 플레이 (어려움)
    { k: 'n1', nx: 1, id: 's7', tq: (sc) => throws(sc)[0].t1 + 0.3, type: 'mc', lv: 3, pos: 'SS', q: '주자 2루 중전 안타, 홈에서 태그했습니다. 포수가 2루로 던집니다. 2루에서 받는 사람은?', opts: ['유격수', '2루수', '1루수'], ans: 0, why: '중전 안타에서는 2루수가 1차 중계를 나갔기 때문에, 2루는 유격수가 지키고 있습니다.' },
    { k: 'n2', nx: 1, id: 's6', tq: (sc) => throws(sc)[0].t1 + 0.3, type: 'mc', lv: 3, pos: '2B', q: '주자 2루 좌전 안타, 홈에서 태그했습니다. 포수가 2루로 던집니다. 2루에서 받는 사람은?', opts: ['유격수', '2루수', '3루수'], ans: 1, why: '좌전 안타에서는 유격수가 1차 중계를 나갔기 때문에, 2루는 2루수가 지킵니다.' },
    { k: 'n3', nx: 1, id: 'sg12L', tq: (sc) => throws(sc)[0].t0, type: 'mc', lv: 3, pos: 'SS', q: '주자 1·2루 좌전 안타. 1차 중계를 나갔던 유격수는 홈 송구가 지나간 뒤 어디로?', opts: ['3루 커버', '2루 커버', '홈 뒤 백업', '좌익수 쪽에 남아 백업'], ans: 0, why: '3루수가 홈 커트맨으로 나와 3루가 비므로, 1차 중계를 마친 유격수가 3루를 커버합니다.' },
    { k: 'n4', nx: 1, id: 'sg12L', tq: 3.4, type: 'mc', lv: 2, pos: 'C', q: '주자 1·2루 좌전 안타, 홈 송구가 날아옵니다. 만약 홈이 늦었다면 포수의 콜은?', opts: ['노 컷!', '커트! 3루!', '커트! 홈!'], ans: 1, why: '홈이 늦으면 잘라서, 3루로 가는 1루 주자(다음 앞 주자)를 잡습니다.' },
    { k: 'n5', nx: 1, id: 's4', tq: (sc) => throws(sc)[0].t0 + 0.4, type: 'mc', lv: 2, pos: '2B', q: '중전 안타, 공이 3루로 가는 사이 타자주자가 2루를 노립니다. 2루는 누가 지키고 있어야 할까요?', opts: ['2루수', '유격수', '투수'], ans: 0, why: '유격수가 중계를 나갔으니 2루수가 2루를 지킵니다.' },
    { k: 'n6', nx: 1, id: 's9', tq: 8.9, type: 'mc', lv: 2, pos: '1B', q: '좌중간 장타, 홈 송구가 빨라 1루 주자가 3루에서 멈췄습니다. 누가 끊나요?', opts: ['포수 "커트!"에 1루수가', '앞 중계맨 유격수가', '포수 "커트!"에 3루수가', '뒤 중계맨 2루수가'], ans: 0, why: '1루수는 홈 앞 커트맨입니다. 포수 콜에 따라 끊어서 타자주자를 막습니다.' },
    { k: 'n7', nx: 1, id: 'gr2b', tq: 3.3, type: 'mc', lv: 2, pos: '1B', q: '주자 2루 3루수 땅볼, 1루에서 아웃. 1루수의 다음 동작은?', opts: ['타자주자 아웃 확인 후 투수에게 공을 돌려준다', '바로 3루 쪽을 보고 송구 준비', '2루 쪽을 보고 타자주자 확인', '1루를 밟은 채 포수를 본다'], ans: 1, why: '아웃 뒤에도 플레이는 끝나지 않았습니다. 2루 주자가 3루를 노리는지 바로 봅니다.' },
    { k: 'n8', nx: 1, id: 'gr2b', tq: 3.0, type: 'mc', lv: 2, pos: 'SS', q: '주자 2루 3루수 땅볼, 1루에서 아웃. 지금 3루는 누가 지키고 있나요?', opts: ['3루수', '유격수', '좌익수'], ans: 1, why: '3루수가 앞으로 나와 잡았으니, 유격수가 3루를 채웠습니다.' },
    { k: 'n9', nx: 1, id: 'if3', v: '3B', tq: (sc) => throws(sc)[0].t1, type: 'mc', lv: 3, pos: 'SS', q: '주자 3루 전진 수비, 3루수가 잡아 홈으로 던졌습니다. 3루 베이스는?', opts: ['유격수가 점령', '좌익수가 들어온다', '투수가 들어온다', '3루수가 송구 뒤 돌아간다'], ans: 0, why: '전진 수비 송구 뒤에는 모든 베이스를 점령합니다. 3루수가 비우면 유격수가 채웁니다.' },
    { k: 'n10', nx: 1, id: 'if13a', v: 'SS', tq: (sc) => throws(sc)[0].t1 + 0.3, type: 'mc', lv: 3, pos: 'C', q: '무사 1·3루 전진 수비, 유격수 송구로 홈에서 태그했습니다. 포수의 다음 플레이는?', opts: ['1루로 던져 병살 시도', '타자주자·1루 주자의 추가 진루를 막는다', '2루로 던져 1루 주자를 잡는다', '3루로 던져 귀루를 막는다'], ans: 1, why: '태그 뒤에는 남은 주자들이 한 베이스 더 가지 못하게 억제하는 것이 먼저입니다.' },
    { k: 'n11', nx: 1, id: 'if123b', v: 'C', tq: 1.4, type: 'mc', lv: 3, pos: 'C', q: '1사 만루, 포수 앞 느린 땅볼. 포수는?', opts: ['3루 주자를 묶고 1루 하나', '직접 홈을 밟고 1루로 던져 병살', '3루로 던져 병살', '1루수에게 맡기고 홈을 지킨다'], ans: 1, why: '만루라 홈은 포스입니다. 직접 밟고 1루로 던지면 병살로 이닝이 끝납니다.' },
    { k: 'n12', nx: 1, id: 'if13b', v: 'C', tq: 1.4, type: 'mc', lv: 3, pos: 'C', q: '1사 1·3루, 포수 앞 느린 땅볼. 3루 주자는 멀리 나오지 않았습니다. 포수는?', opts: ['홈 쪽으로 뛰어 3루 주자 태그', '3루 주자를 묶어 두고 1루 하나', '2루로 던져 병살', '3루로 던져 귀루 태그'], ans: 1, why: '포스가 아닌 3루 주자는 묶어 두고, 2루는 보지 않고 1루에서 확실한 아웃 하나를 잡습니다.' },
    { k: 'n13', nx: 1, id: 'bu2h', v: 'all', tq: (sc) => throws(sc)[1].t0, type: 'mc', lv: 3, pos: 'CF', q: '무사 2루 100% 작전. 유격수는 3루, 2루수는 1루를 커버했습니다. 비어 있는 2루는 누가?', opts: ['중견수', '투수', '1루수', '우익수'], ans: 0, why: '키스톤이 모두 나가면 중견수가 들어와 2루를 채웁니다.' },
    { k: 'n14', nx: 1, id: 'bu0', tq: (sc) => throws(sc)[0].t1 + 0.1, type: 'mc', lv: 2, pos: 'SS', q: '기습번트를 1루로 던졌습니다. 3루를 채운 유격수가 계속 볼 것은?', opts: ['타자주자가 3루까지 노리는지', '1루 송구 백업', '2루로 가서 커버', '홈 쪽 송구 대비'], ans: 0, why: '송구가 빠지면 타자주자가 3루까지 갈 수 있으니 유격수는 3루에서 끝까지 봅니다.' },
    { k: 'n15', nx: 1, id: 'pk2', v: 'cs', tq: (sc) => throws(sc)[1].t0, type: 'mc', lv: 3, pos: '1B', q: '주자 2루 견제에 주자가 걸려 2·3루 간 런다운이 시작됐습니다. 1루수는 어디로?', opts: ['1루에 남는다', '2루 쪽으로 와서 비는 2루를 지킨다', '3루 뒤로 가서 백업', '런다운에 합류해 2루 쪽 끝으로'], ans: 1, why: '키스톤이 런다운에 나가면 2루가 빕니다. 다른 주자가 없으니 1루수가 2루를 채웁니다.' },
    { k: 'n16', nx: 1, id: 'pk2', v: 'cs', tq: (sc) => throws(sc)[1].t0, type: 'mc', lv: 2, pos: 'P', q: '2·3루 간 런다운 중 투수는 어디에 있어야 할까요?', opts: ['마운드에서 지켜본다', '3루 뒤 파울 지역 백업', '2루 뒤 백업', '홈 커버'], ans: 1, why: '3루 쪽 송구가 빠지면 바로 홈이니 투수가 3루 뒤를 받칩니다.' },
    { k: 'n17', nx: 1, id: 'pk12', tq: (sc) => throws(sc)[2].t0, type: 'mc', lv: 3, pos: 'P', q: '1루 견제 후 런다운. 3루수가 2루 주자를 몰아 유격수에게 던졌습니다. 비는 3루 쪽 끝은 누가?', opts: ['투수', '좌익수', '포수'], ans: 0, why: '3루 뒤를 받치던 투수가 3루 쪽 끝으로 들어가 다음 송구를 받습니다.' },
    { k: 'n18', nx: 1, id: 'pk12', tq: (sc) => throws(sc)[1].t1, type: 'mc', lv: 3, pos: '1B', q: '1루 견제 후 런다운. 1루수가 3루로 던진 뒤 1루수는?', opts: ['1루로 돌아간다', '2루 쪽 빈자리로 가서 2루를 지킨다', '3루로 따라간다'], ans: 1, why: '유격수가 런다운에 나가면 2루가 빕니다. 1루 주자가 2루로 못 가게 1루수가 채웁니다.' },
    { k: 'n19', nx: 1, id: 'st12', tq: -0.5, type: 'mc', lv: 2, pos: 'C', q: '주자 1·2루에서 두 주자가 함께 뜁니다. 포수는 어디로?', opts: ['2루', '3루', '던지지 않는다'], ans: 1, why: '더블스틸은 앞 주자부터. 3루가 늦으면 던지지 않는 것도 판단입니다.' },
    { k: 'n20', nx: 1, id: 's13', v: 'cut', tq: 0.6, type: 'mc', lv: 3, pos: '2B', q: '1·3루 더블스틸, 중간 커트 위치의 2루수. 3루 주자가 뛰지 않으면?', opts: ['끊어서 홈으로', '통과시켜 2루에서 승부', '끊어서 3루로'], ans: 1, why: '3루 주자가 뛰면 끊어서 홈, 안 뛰면 통과시켜 2루에서 1루 주자를 잡습니다.' },
    { k: 'n21', nx: 1, id: 'sg13L', tq: 0.4, type: 'mc', lv: 2, pos: 'SS', q: '주자 1·3루 좌전 안타. 3루 주자는 들어옵니다. 수비의 목표는?', opts: ['3루 주자와 홈 승부', '1루 주자의 3루 진루 저지', '타자주자 2루 진루 저지', '커트해서 1루 주자 귀루 유도'], ans: 1, why: '막을 수 없는 득점보다, 다음 실점으로 이어질 1루 주자의 3루 진루를 막습니다.' },
    { k: 'n22', nx: 1, id: 'bu1h', v: 'safe', tq: (sc) => throws(sc).slice(-1)[0].t1 + 0.1, type: 'mc', lv: 3, pos: '2B', q: '무사 1루 100% 작전, 2루는 세이프, 1루에서 타자 아웃. 1루를 받은 2루수는?', opts: ['1루를 지키며 타자주자 확인', '2루 주자를 견제한다', '2루로 던져 2루 주자를 몬다', '투수에게 돌려주고 2루로 간다'], ans: 1, why: '대시했던 3루수가 아직 3루로 돌아가는 중입니다. 2루 주자가 3루를 노리지 못하게 견제합니다.' },
    { k: 'n23', nx: 1, id: 'sg13L', tq: (sc) => throws(sc)[0].t0 + 0.3, type: 'mc', lv: 3, pos: '3B', q: '주자 1·3루 좌전 안타, 1루 주자가 3루를 노립니다. 좌익수 송구가 유격수 쪽으로 옵니다. 3루수의 역할은?', opts: ['3루를 비우고 중계로 나간다', '3루를 지키며 커트·통과 콜', '홈 쪽으로 가서 커트맨', '3루 뒤로 빠져 백업'], ans: 1, why: '송구를 받을 사람이 콜도 합니다. 주자를 보고 "커트!"나 통과를 외칩니다.' },
    { k: 'n24', nx: 1, id: 'bu2h', v: 'all', tq: (sc) => throws(sc)[1].t0, type: 'mc', lv: 3, pos: '3B', q: '무사 2루 100% 작전, 투수가 3루로 던집니다. 대시해 나온 3루수는 송구 길 위에 있습니다. 3루수는?', opts: ['송구를 대신 받는다', '몸을 낮춰(엎드려) 송구 길을 비킨다', '3루로 뛰어 돌아간다', '옆으로 비켜 1루 쪽을 본다'], ans: 1, why: '3루는 유격수가 들어가 있습니다. 3루수는 송구를 방해하지 않게 몸을 낮춥니다.' },
    { k: 'n25', nx: 1, id: 'pk12', tq: (sc) => throws(sc)[2].t1, type: 'mc', lv: 3, pos: '3B', q: '1루 견제 후 런다운. 3루수가 2루 주자를 몰아 유격수에게 던졌습니다. 그 뒤 3루수는?', opts: ['3루로 돌아간다', '오른쪽으로 빠져 2루 쪽 끝 뒤로', '왼쪽으로 돌아 3루 뒤 백업', '주자를 따라 2루 쪽으로 달린다'], ans: 1, why: '던진 사람은 오른쪽으로 빠지며 공을 따라 반대쪽 끝으로 갑니다. 3루 쪽은 투수가 채웁니다.' },
    { k: 'n26', nx: 1, id: 'gr2b', tq: 2.4, type: 'mc', lv: 2, pos: 'LF', q: '주자 2루 3루수 땅볼, 유격수가 3루를 채웠습니다. 좌익수는?', opts: ['유격수 뒤 백업', '3루 뒤 백업', '2루 뒤 백업', '좌중간 쪽으로 이동'], ans: 1, why: '1루 아웃 뒤 3루 쪽 송구가 나올 수 있으니 좌익수는 3루 뒤를 받칩니다.' },
    { k: 'n28', nx: 1, id: 'pk2', v: 'cs', tq: -2.0, type: 'mc', lv: 3, pos: 'CF', q: '주자 2루, 키스톤이 견제 사인을 냈습니다. 중견수는 언제부터 2루 뒤로 오나요?', opts: ['견제구가 빠진 뒤', '투구 전부터 미리', '견제구가 던져지는 순간', '사인과 상관없이 정위치'], ans: 1, why: '견제 사인을 함께 보고 미리 2루 뒤로 와야 빠진 공을 막을 수 있습니다.' },
    { k: 'n29', nx: 1, id: 'bu0', tq: (sc) => throws(sc)[0].t0, type: 'mc', lv: 2, pos: 'RF', q: '주자 없음, 기습번트를 3루수가 잡아 1루로 던집니다. 우익수는?', opts: ['2루 뒤 백업', '1루 뒤 백업', '1루 파울 지역 깊숙이', '정위치에서 타구 대비'], ans: 1, why: '1루 송구가 빠지면 타자주자가 2루, 3루까지 갑니다. 우익수가 1루 뒤를 막습니다.' },
    { k: 'o15', id: 'if3', v: 'SS', tq: 0.4, type: 'role', lv: 2, pos: 'P', q: '이 장면(주자 3루 전진 수비)에서 투수의 임무는?', why: '내야 전원이 전진한 상황에서 투수는 마운드에 남아 빈 베이스를 확인합니다.' }
  ];

  const Q = { on: false, list: [], i: 0, score: 0, xp: 0, phase: 'ask', wrong: [], retried: new Set() };
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const mastery = () => store.get('btm_quiz_done', {}); // { 문제키: true }
  // 포지션 묶음: 외야 셋은 하나로
  const OF = new Set(['LF', 'CF', 'RF']);
  const grp = (k) => (OF.has(k) ? 'OF' : k);
  const GRPS = ['P', 'C', '1B', '2B', '3B', 'SS', 'OF'], GRP_KO = (k) => (k === 'OF' ? '외야' : POS_KO[k]);

  // ===== 장면에서 자동으로 만드는 '다음 플레이' 문제 =====
  // 장면의 임무가 두 단계 이상인 선수마다: "첫 임무 다음엔?" 보기 = 정답 + 같은 포지션이 다른 장면에서 하는 일 + 이 장면의 다른 선수 일
  // ===== 연속 판단: 한 장면이 흐르다 공이 나가는 순간마다 멈추고, 한 포지션을 따라 2~3번 묻기 =====
  // ① 어디로 던질까 (그 포지션이 공을 들었을 때) ② 다음 동작은 ③ 공이 닿을 때 어디에 (동그라미)
  const norm = (t) => t.replace(/\s+/g, '');
  const BASES = /1루|2루|3루|홈/g, ACTS = /송구|커버|백업|태그|커트|견제|점령|토스|콜/g;
  const bigr = (t) => { const n = norm(t), b = new Set(); for (let i = 0; i < n.length - 1; i++) b.add(n.slice(i, i + 2)); return b; };
  function tooClose(a, b) {
    const A = bigr(a), B = bigr(b); let x = 0; for (const g of A) if (B.has(g)) x++;
    if (x / Math.min(A.size, B.size || 1) > 0.5 || norm(a).slice(0, 3) === norm(b).slice(0, 3)) return true;
    const ba = new Set(a.match(BASES) || []), aa = new Set(a.match(ACTS) || []);
    return (b.match(BASES) || []).some((m) => ba.has(m)) && (b.match(ACTS) || []).some((m) => aa.has(m));
  }
  let CHAINS = null;
  const BASEPT = () => ({ '1루': BTM.B['1B'], '2루': BTM.B['2B'], '3루': BTM.B['3B'], '홈': [0, 0] });
  function where(p, k) { for (const [n, b] of Object.entries(BASEPT())) if (D(p, b) < 4.5) return n; return !OF.has(k) && D(p, [0, 0]) > 36 ? '중계' : ''; }
  const lvOf = (stage) => (stage === '기초' ? 1 : /장타|작전/.test(stage) ? 3 : 2);
  function buildChains() {
    if (CHAINS) return CHAINS;
    const out = []; try { buildInto(out); } catch (e) { console.error('quiz chains', e); }
    return (CHAINS = out);
  }
  function buildInto(CHAINS) {
    const rows = [];
    for (const c of BTM.CATALOG) {
      const vs = c.variants ? c.variants.map((v) => v[0]) : [undefined];
      vs.forEach((v, vi) => { let sc; try { sc = BTM.getScenario(c.id, v); } catch (e) { return; } rows.push({ c, v, vi, sc }); });
    }
    // 같은 포지션의 '다음 동작' 문장 모음 (오답 보기용)
    const nexts = {}; for (const r of rows) for (const k of POS) { const a = r.sc.tasks[k]; if (a && a.length > 1) (nexts[k] = nexts[k] || []).push({ t: a.slice(1).join(' → '), stage: r.c.stage, sc: r.sc }); }
    const cls = (k) => (OF.has(k) ? 'o' : 'i');
    for (const r of rows) {
      const { c, v, vi, sc } = r;
      const th = sc.ball.filter((b) => b.k === 'throw' && b.apex > 0 && b.t0 > -0.5);
      if (!th.length) continue;
      const holder = (t, end) => (sc.ball.find((b) => b.k === 'held' && Math.abs((end ? b.t1 : b.t0) - t) < 0.06) || {}).who;
      const stops = th.map((b) => ({ t: b.t0 - 0.05, b, from: holder(b.t0, true), to: holder(b.t1, false) })).filter((x) => x.to && x.from);
      // 타구를 잡기 직전 멈춤 (공이 굴러가는 중): "잡는 순간 어디에?"
      const h0 = sc.ball.find((b) => b.k === 'held' && POS.includes(b.who) && b.t0 > 0.6);
      if (h0 && stops.length && h0.t0 < stops[0].b.t0 + 0.01) stops.unshift({ t: Math.max(0.3, h0.t0 - 1.2), b: { t1: h0.t0, b: posAt(sc.actors[h0.who].w, h0.t0) }, from: null, to: h0.who, catchStop: true });
      if (!stops.length) continue;
      const label = c.variants && vi > 0 ? c.variants[vi][1] : '';
      const S = sit(c.title, label), lv = lvOf(c.stage);
      const base = { id: c.id, v, lv, chainId: c.id + ':' + (v || '') };
      const candBy = {};
      for (const P of POS) {
        const tk = sc.tasks[P]; if (!tk) continue;
        const why = `${POS_KO[P]}의 임무: ${tk.join(' → ')}`;
        let h = 0; for (const ch of c.id + P + (v || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
        const shuf = (arr) => arr.map((o) => ({ o, r: rnd() })).sort((x, y) => x.r - y.r).map((x) => x.o);
        const cand = [];
        stops.forEach((st, i) => {
          // ① 던지기
          if (st.from === P && !OF.has(P)) {
            const at = (k) => posAt(sc.actors[k].w, st.t);
            const lab = (k) => { const w = where(at(k), k); return POS_KO[k] + (w ? ` (${w})` : ''); };
            const others = POS.filter((k) => k !== P && k !== st.to && sc.actors[k]).map((k) => ({ k, d: Math.min(...Object.values(BASEPT()).map((b) => D(at(k), b))), dd: D(at(k), at(P)) })).filter((x) => x.dd > 8).sort((x, y) => x.d - y.d).slice(0, 3).map((x) => lab(x.k));
            const right = lab(st.to);
            const opts = shuf([right, ...others.filter((o) => o !== right)]);
            if (opts.length >= 3) cand.push({ i, kind: 'throw', q: { ...base, type: 'mc', pos: P, tq: st.t, q: `공을 든 ${POS_KO[P]}. 어디로 던질까요?`, opts, ans: opts.indexOf(right), why: `${POS_KO[P]}는 ${lab(st.to)}에게 던집니다. ${why}` } });
          }
          // ③ 위치 (공이 닿는 순간)
          // 외야수는 내야 송구 뒤 백업만 묻는다
          if (st.from !== P && st.to !== P && (!OF.has(P) || (!st.catchStop && !OF.has(st.from) && !OF.has(st.to)))) {
            const p0 = posAt(sc.actors[P].w, st.t), p1 = posAt(sc.actors[P].w, st.b.t1);
            // 외야수: 송구 연장선 뒤(받는 쪽 너머)로 간 경우만 = 내야 송구 백업
            const backs = () => { const a = st.b.a, b = st.b.b, u = [b[0] - a[0], b[1] - a[1]], w = [p1[0] - b[0], p1[1] - b[1]], nu = Math.hypot(...u), nw = Math.hypot(...w); return nw > 3 && nw < 32 && (u[0] * w[0] + u[1] * w[1]) / (nu * nw) > Math.cos(Math.PI / 5); };
            if (D(p0, p1) >= 4 && D(p1, st.b.b) > 3 && (!OF.has(P) || backs())) cand.push({ i, kind: 'spot', q: { ...base, type: 'spot', pos: P, who: P, tq: st.t, tAns: st.b.t1, q: OF.has(P) ? `공이 ${POS_KO[st.to]}에게 갑니다. ${POS_KO[P]}는 어디서 받쳐야(백업) 할까요? A·B·C 중 하나를 누르세요.` : st.catchStop ? `${POS_KO[st.to]}가 공을 잡는 순간, ${POS_KO[P]}는 어디에 있어야 할까요? A·B·C 중 하나를 누르세요.` : `공이 ${POS_KO[st.to]}에게 닿는 순간, ${POS_KO[P]}는 어디에 있어야 할까요? A·B·C 중 하나를 누르세요.`, why } });
          }
        });
        // ② 다음 동작
        if (!OF.has(P) && tk.length > 1 && norm(tk.slice(1).join('')).length >= 5 && !(cand.some((x) => x.kind === 'throw') && /송구|토스|던/.test(tk.slice(1).join('')))) {
          const right = tk.slice(1).join(' → ');
          const mine = new Set(tk.map(norm));
          const opts = [right];
          const ok = (t) => t && !mine.has(norm(t)) && !opts.some((o) => norm(o) === norm(t) || tooClose(o, t));
          const take = (arr) => { const cs = arr.filter(ok); if (cs.length) opts.push(cs[Math.floor(rnd() * cs.length)]); };
          const pool = nexts[P] || [];
          take(pool.filter((x) => x.sc !== sc && x.stage === c.stage).map((x) => x.t));
          take(POS.filter((k) => k !== P && cls(k) === cls(P)).map((k) => (sc.tasks[k] || []).slice(-1)[0]));
          take(pool.filter((x) => x.sc !== sc).map((x) => x.t)); if (opts.length < 4) take(pool.filter((x) => x.sc !== sc).map((x) => x.t));
          const i = stops.findIndex((st) => st.from !== P);
          if (opts.length >= 3 && i >= 0) { const o = shuf(opts); cand.push({ i, kind: 'next', q: { ...base, type: 'mc', pos: P, tq: stops[i].t, q: `${POS_KO[P]}는 "${tk[0]}" 다음에 무엇을 하나요?`, opts: o, ans: o.indexOf(right), why } }); }
        }
        candBy[P] = cand;
      }
      // 내야·배터리는 한 포지션씩, 외야는 세 명을 한 묶음으로 따라감
      const groups = POS.filter((k) => !OF.has(k)).map((k) => [k, candBy[k] || []]).concat([['OF', [].concat(candBy.LF || [], candBy.CF || [], candBy.RF || [])]]);
      for (const [G, cand] of groups) {
        // 멈춤마다 하나, 종류는 겹치지 않게 (던지기 > 다음 동작 > 위치), 최대 3. 위치 문제만 있는 묶음은 뺌
        const pr = { throw: 0, next: 1, spot: 2 };
        const byStop = {}; for (const x of cand) (byStop[x.i] = byStop[x.i] || []).push(x);
        const used = new Set(), steps = [];
        for (const i of Object.keys(byStop).map(Number).sort((a, b) => a - b)) {
          const xs = byStop[i].sort((a, b) => pr[a.kind] - pr[b.kind]);
          const x = xs.find((y) => !used.has(y.kind)) || (G === 'OF' && xs.find((y) => y.kind === 'spot' && !steps.some((z) => z.pos === y.q.pos))) || null;
          if (x) { used.add(x.kind); x.q.kind = x.kind; steps.push(x.q); }
          if (steps.length === 3) break;
        }
        if (G === 'OF' ? !steps.length : steps.length < 2 || steps.every((q) => q.kind === 'spot')) continue;
        steps.forEach((q, j) => Object.assign(q, { k: `c:${c.id}:${v || ''}:${G}:${j}`, chain: `${c.id}:${v || ''}:${G}`, ci: j, cn: steps.length, sit: S }));
        CHAINS.push(steps);
      }
    }
    return CHAINS;
  }
  // 상황 문구: 제목 앞부분 + 변형 이름 (변형이 주자를 바꾸면 주자 부분을 갈아 끼움)
  function sit(title, label) {
    let t = title.split(':')[0].trim();
    if ((t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length) t = t.replace(/\s*\([^)]*$/, '');
    if (!label) return t;
    const RUN = /^(주자 없음|주자 [123·]+루|만루|무사 [123·]+루|1사 [123·]+루)\s*/;
    const parts = label.split(' · ');
    if (RUN.test(parts[0]) && RUN.test(t)) return t.replace(RUN, parts[0] + ' ') + (parts.length > 1 ? ' · ' + parts.slice(1).join(' · ') : '');
    return t + ' · ' + label;
  }
  const ALL = () => QS.concat(...buildChains());
  const posTotals = () => { const t = {}; for (const q of ALL()) t[grp(q.pos)] = (t[grp(q.pos)] || 0) + 1; return t; };
  const posDone = () => { const m = mastery(), d = {}; for (const q of ALL()) if (m[q.k]) d[grp(q.pos)] = (d[grp(q.pos)] || 0) + 1; return d; };

  // ---------- 스타일 ----------
  const css = document.createElement('style');
  css.textContent = `
  .qz-banner{margin:18px 0 0;background:#fff7e0;border-radius:20px;padding:16px;display:flex;gap:14px;align-items:center}
  .qz-banner .qz-ic{flex:none;width:52px;height:52px}
  .qz-banner b{display:block;font-size:16px;font-weight:800;white-space:nowrap}
  .qz-banner span{font-size:13px;color:#6b5a2a}
  .qz-banner .qz-btns{display:flex;flex-direction:column;align-items:center;gap:2px;margin-left:auto;flex:none}
  .qz-banner .qz-go{border:0;background:#1f8a4c;color:#fff;font-weight:800;border-radius:12px;padding:0 16px;min-height:44px;font-size:15px}
  .qz-banner .qz-x{border:0;background:none;color:#9a8a5a;font-size:13px;padding:6px 4px}
  body.quizzing #v-sc .side, body.quizzing #v-sc .ctrl, body.quizzing #switches, body.quizzing #scPurpose, body.quizzing #share, body.quizzing #shareBox, body.quizzing #scTitle, body.quizzing #beatName{display:none!important}
  body.quizzing #v-sc .grid{grid-template-columns:1fr}
  #qzBox{margin-top:12px;background:var(--soft,#f2f4f2);border-radius:20px;padding:16px}
  #qzBox .qz-top{display:flex;align-items:center;gap:10px;margin-bottom:8px}
  #qzBox .qz-bar{flex:1;height:10px;border-radius:99px;background:#e1e6e2;overflow:hidden}
  #qzBox .qz-bar i{display:block;height:100%;background:#1f8a4c;border-radius:99px;transition:width .3s}
  #qzBox .qz-quit{border:0;background:none;font-size:14px;color:#7a857e;padding:6px}
  #qzBox .qz-meta{display:flex;align-items:center;gap:10px}
  #qzBox .qz-lv{font-size:12px;font-weight:800;border-radius:99px;padding:2px 9px}
  #qzBox .qz-lv.l1{background:#e3f4e9;color:#1f7a45}#qzBox .qz-lv.l2{background:#fff1d1;color:#8a5a00}#qzBox .qz-lv.l3{background:#fde3e1;color:#a33a32}
  #qzBox .qz-pos{font-size:12px;font-weight:700;color:#5d6b62}
  #qzBox .qz-again{font-size:12px;font-weight:800;color:#a33a32}
  #qzBox .qz-q{font-size:17px;font-weight:800;line-height:1.45;margin:8px 0 12px}
  #qzBox .qz-opts{display:grid;gap:8px}
  #qzBox .qz-opt{border:2px solid #dfe5e0;background:#fff;border-radius:14px;min-height:50px;font-size:15px;font-weight:700;text-align:left;padding:10px 14px;color:inherit;line-height:1.4}
  #qzBox .qz-opt[data-st=ok]{border-color:#1f8a4c;background:#e6f5ec}
  #qzBox .qz-opt[data-st=no]{border-color:#e0574f;background:#fdeceb}
  #qzBox .qz-fb{margin-top:12px;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.55}
  #qzBox .qz-fb.ok{background:#e6f5ec;color:#145c33}
  #qzBox .qz-fb.no{background:#fdeceb;color:#8a2a24}
  #qzBox .qz-fb b{display:block;font-size:17px;margin-bottom:2px}
  #qzBox .qz-next{margin-top:10px;width:100%;border:0;background:#1f8a4c;color:#fff;font-weight:800;border-radius:14px;min-height:52px;font-size:16px}
  .qz-mas{width:44px;height:44px;flex:none}
  .qz-mas.jump{animation:qzjump .7s ease-out}
  .qz-mas.shake{animation:qzshake .6s ease-in-out}
  @keyframes qzjump{0%{transform:translateY(0)}30%{transform:translateY(-14px) scale(1.08,.94)}55%{transform:translateY(0) scale(.94,1.06)}75%{transform:translateY(-5px)}100%{transform:none}}
  @keyframes qzshake{0%,100%{transform:rotate(0)}20%{transform:rotate(-14deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(5deg)}}
  .qz-cand{position:absolute;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.25);color:#fff;font-weight:900;font-size:15px;z-index:5;box-shadow:0 2px 10px rgba(0,0,0,.35);display:grid;place-items:center;padding:0}
  .qz-cand[data-st=ok]{background:#1f8a4c;border-color:#c9f2d8}
  .qz-cand[data-st=no]{background:#e0574f;border-color:#ffd6d2}
  .qz-pop{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:6;pointer-events:none;font-size:22px;font-weight:900;color:#fff;background:rgba(0,0,0,.55);padding:10px 18px;border-radius:16px;animation:qzpop .9s ease-out forwards}
  @keyframes qzpop{0%{opacity:0;transform:translate(-50%,-30%) scale(.8)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}80%{opacity:1}100%{opacity:0}}
  .qz-end{text-align:center;padding:4px 0}
  .qz-chip{display:inline-block;background:#e8f0fb;color:#1a4f9c;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:800}
  .qz-sit{font-size:14px;font-weight:700;color:#4d5a52;margin:2px 0 4px}
  .qz-flow{display:flex;flex-direction:column;gap:6px;padding:14px 2px;align-items:flex-start}
  .qz-flow b{font-size:17px}.qz-flow span:last-child{color:#5d6a62;font-size:14px}
  .qz-banner:has(.qz-choose){display:block}
  .qz-choose b{display:block;font-size:17px;margin-bottom:6px}
  .qz-choose label{display:block;font-size:13px;font-weight:800;color:#6b5a2a;margin:10px 0 4px}
  .qz-choose small{display:block;margin-top:6px;color:#8a7a4a;font-size:12px}
  .qz-seg{display:flex;flex-wrap:wrap;gap:6px}
  .qz-seg button{border:2px solid #f0e2b4;background:#fff;border-radius:10px;min-height:38px;padding:0 12px;font-size:14px;font-weight:700;color:#4a3d18}
  .qz-seg button[aria-pressed=true]{border-color:#1f8a4c;background:#e6f5ec;color:#145c33}
  .qz-row{display:flex;justify-content:flex-end;gap:10px;margin-top:14px;align-items:center}
  .qz-banner .qz-go[disabled]{background:#b9c6bd}
  .qz-end .big{font-size:44px;font-weight:900;color:#1f8a4c;margin:4px 0}
  .qz-end p{margin:4px 0;color:#4d5a52}
  .qz-mgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0 4px;text-align:left}
  .qz-mgrid div{background:#fff;border-radius:12px;padding:8px 10px;font-size:13px;font-weight:700}
  .qz-mgrid i{display:block;height:6px;border-radius:99px;background:#e1e6e2;margin-top:5px;overflow:hidden}
  .qz-mgrid i u{display:block;height:100%;background:#1f8a4c}
  `;
  document.head.appendChild(css);
  const MASCOT = '<svg class="qz-mas" id="qzMas" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="108" rx="30" ry="5" fill="rgba(0,0,0,.12)"/><circle cx="60" cy="62" r="40" fill="#2f7be0"/><path d="M24 58A37 34 0 0 1 96 58C84 52 36 52 24 58Z" fill="#1a5fc4"/><path d="M78 55C92 51 106 53 112 58C106 66 90 66 78 61Z" fill="#1752ab"/><ellipse cx="49" cy="76" rx="8" ry="9" fill="#fff"/><ellipse cx="71" cy="76" rx="8" ry="9" fill="#fff"/><circle cx="52" cy="74" r="5" fill="#17221b"/><circle cx="74" cy="74" r="5" fill="#17221b"/></svg>';

  // ---------- 홈 카드 ----------
  function banner(force) {
    if (!force && $('qzBanner') && $('qzBanner').querySelector('.qz-choose')) return;
    const host = $('qzBannerHost');
    if (!host) return;
    let d = $('qzBanner');
    if (!d || !host.contains(d)) { d = document.createElement('div'); d.className = 'qz-banner'; d.id = 'qzBanner'; host.appendChild(d); }
    const st = store.get('btm_quiz_stat', { streak: 0, xp: 0 }), m = Object.keys(mastery()).length;
    d.innerHTML = `<div class="qz-ic">${MASCOT.replace('id="qzMas"', '')}</div><div><b>오늘의 퀴즈</b><span>${store.get('btm_quiz_f', {}).n || N}문제 · 장면이 멈추면 직접 판단해 보세요.${st.xp ? `<br>${st.xp}XP · ${st.streak}일 연속 · ${m}/${ALL().length}문제 맞힘` : ''}</span></div><div class="qz-btns"><button class="qz-go" id="qzGo">시작</button></div>`;
    $('qzGo').onclick = chooser;
  }

  // ---------- 시작 전 고르기: 난이도 · 후속 플레이 · 포지션 ----------
  function chooser() {
    const d = $('qzBanner'); if (!d) return;
    const homePos = document.querySelector('#posOpts [aria-pressed="true"]');
    const f = Object.assign({ lv: 'all', pos: 'all', n: N }, store.get('btm_quiz_f', {}));
    if (homePos) f.pos = grp(homePos.dataset.k);
    const seg = (name, items, val) => `<div class="qz-seg" data-n="${name}">${items.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
    const draw = () => {
      const n = pool(f).length;
      d.innerHTML = `<div class="qz-choose"><b>오늘의 퀴즈 고르기</b>
        <label>난이도</label>${seg('lv', [['all', '섞어서'], [1, '쉬움'], [2, '보통'], [3, '어려움']], f.lv)}
        <label>포지션</label>${seg('pos', [['all', '전체'], ...GRPS.map((k) => [k, k === 'OF' ? '외야' : k])], f.pos)}
        <label>문제 수</label>${seg('n', [[5, '5'], [10, '10'], [15, '15']], f.n)}
        <div class="qz-row"><button class="qz-x" id="qzBack">닫기</button><button class="qz-go" id="qzRun" ${n ? '' : 'disabled'}>${n ? `풀기 (${Math.min(f.n, n)}문제)` : '해당 문제 없음'}</button></div>
        <small>조건에 맞는 문제 ${n}개</small></div>`;
      d.querySelectorAll('.qz-seg button').forEach((b) => (b.onclick = () => { const k = b.parentNode.dataset.n; f[k] = k === 'n' ? +b.dataset.v : b.dataset.v; draw(); }));
      $('qzBack').onclick = () => pathView();
      $('qzRun').onclick = () => { store.set('btm_quiz_f', f); start(); };
    };
    draw();
  }

  // ---------- 출제: 아직 못 맞힌 문제 우선, 쉬운 것부터 ----------
  const fits = (f, q) => (f.lv === 'all' || q.lv === +f.lv) && (f.pos === 'all' || grp(q.pos) === f.pos);
  function units(f) { return QS.filter((q) => fits(f, q)).map((q) => [q]).concat(buildChains().filter((ch) => fits(f, ch[0]))); }
  function pool(f) { return [].concat(...units(f)); }
  function pick() {
    const f = Object.assign({ lv: 'all', pos: 'all', n: N }, store.get('btm_quiz_f', {}));
    const m = mastery(), seed = new Date().toDateString() + ':' + store.get('btm_quiz_runs', 0);
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    // 연속 판단을 중심으로, 손으로 만든 문제를 사이사이
    const us = units(f).map((u) => ({ u, r: rnd() * (u.length > 1 ? 0.55 : 1) + (u.every((q) => m[q.k]) ? 1 : 0) })).sort((a, b) => a.r - b.r);
    const out = []; let n = 0;
    for (const { u } of us) { if (n >= f.n) break; if (n + u.length > f.n + 1 && u.length > 1) continue; out.push(u); n += u.length; }
    out.sort((a, b) => a[0].lv - b[0].lv);
    return [].concat(...out);
  }

  function start(list, from) {
    Q.from = from || 'path';
    Q.on = true; Q.resume = null; Q.list = list || pick(); Q.base = Q.list.length; Q.i = 0; Q.score = 0; Q.xp = 0; Q.wrong = []; Q.retried = new Set(); Q.got = [];
    store.set('btm_quiz_runs', store.get('btm_quiz_runs', 0) + 1);
    document.body.classList.add('quizzing'); go();
  }
  function quit(toHome = true) {
    Q.on = false; document.body.classList.remove('quizzing'); clearOverlay();
    cancelAnimationFrame(Q.raf);
    const B = window.__BTM; if (B) { B.st.hide = null; B.st.noTrails = false; B.st.me = null; B.st.noSay = false; }
    const b = $('qzBox'); if (b) b.remove();
    if (toHome) location.hash = '#' + (Q.from || 'path');
  }
  const cur = () => Q.list[Q.i];
  function go() {
    const q = cur(), h = '#' + q.id + (q.v ? '-v' + q.v : '') + '-b0';
    Q.phase = 'ask';
    if (location.hash === h) setup(); else location.hash = h;
  }
  window.addEventListener('hashchange', () => {
    if (!Q.on) return;
    if (!location.hash.startsWith('#' + cur().id)) { quit(false); return; }
    setTimeout(setup, 60);
  });
  window.addEventListener('load', () => { const f = $('fig'); if (f) f.addEventListener('click', (e) => { if (Q.on && !e.target.closest('.qz-cand')) e.stopImmediatePropagation(); }, true); });

  function box() { let b = $('qzBox'); if (!b) { b = document.createElement('div'); b.id = 'qzBox'; $('fig').after(b); } return b; }
  function clearOverlay() { document.querySelectorAll('.qz-cand,.qz-pop').forEach((e) => e.remove()); }
  function toScreen(p) { const s = window.__BTM.st.lastView.P(p[0], p[1], 0); return [s.x, s.y]; }

  // 연속 판단이면 앞 멈춤(또는 공 나가기 4초 전)부터 장면을 흘려 보낸 뒤 멈추고 묻기
  function setup() {
    const B = window.__BTM, q = cur(); if (!B || !B.st.sc) return;
    clearOverlay(); cancelAnimationFrame(Q.raf);
    B.pause(); B.setView('top'); B.st.mode = 'flow'; B.st.speed = window.__BTMQUIZ_FAST || 1;
    B.st.me = null; B.st.hide = null; B.st.noTrails = true; B.st.noSay = q.kind === 'throw';
    const tq = timeOf(B.st.sc, q.tq);
    if (q.chain) {
      const from = q.ci > 0 && Q.resume != null ? Q.resume : Math.max(B.st.sc.T0, tq - 4);
      if (from < tq - 0.1) {
        B.seek(from);
        box().innerHTML = `<div class="qz-top"><button class="qz-quit" id="qzQuit">✕ 그만</button><div class="qz-bar"><i style="width:${(Q.i / Q.list.length) * 100}%"></i></div><b>${Q.i + 1}/${Q.list.length}</b></div>
          <div class="qz-flow"><span class="qz-chip">연속 판단 ${q.ci + 1}/${q.cn}</span>${q.ci === 0 ? `<b>${esc(q.sit)}</b>` : ''}<span>${q.ci === 0 ? '장면을 보다가 멈추면 판단하세요.' : '이어서 진행 중…'}</span></div>`;
        $('qzQuit').onclick = () => quit(true);
        B.play();
        const wait = () => { if (!Q.on || cur() !== q) return; if (B.st.t >= tq - 0.02 || !B.st.playing) { B.pause(); present(q, tq); } else Q.raf = requestAnimationFrame(wait); };
        Q.raf = requestAnimationFrame(wait);
        return;
      }
    }
    present(q, tq);
  }
  function present(q, tq) {
    const B = window.__BTM;
    // 위치 문제는 그 선수가 화면에 들어오게 (외야수 포함 프레이밍)
    B.st.me = q.type === 'role' ? q.pos : q.type === 'spot' && OF.has(q.who) ? q.who : null;
    B.st.hide = q.type === 'spot' ? new Set([q.who]) : null; B.st.noSay = true;
    B.setView('top');
    Q.tq = tq; Q.tried = false;
    B.seek(tq); B.draw();
    let opts = q.opts, ans = q.ans;
    if (q.type === 'role') ({ opts, ans } = roleOpts(B.st.sc, q));
    Q.opts = opts; Q.ans = ans;
    const total = Q.list.length, again = Q.retried.has(q.k) && Q.i >= Q.base;
    box().innerHTML = `<div class="qz-top"><button class="qz-quit" id="qzQuit">✕ 그만</button><div class="qz-bar"><i style="width:${(Q.i / total) * 100}%"></i></div><b>${Q.i + 1}/${total}</b></div>
      <div class="qz-meta">${MASCOT}<div><span class="qz-lv l${q.lv}">${LV[q.lv]}</span>${q.chain ? ` <span class="qz-chip">연속 판단 ${q.ci + 1}/${q.cn}</span>` : ''}${again ? ' <span class="qz-again">다시 풀기</span>' : ''}</div></div>
      ${q.chain && q.ci === 0 ? `<div class="qz-sit">${esc(q.sit)}</div>` : ''}<div class="qz-q">${esc(q.q)}</div>
      ${q.type === 'spot' ? '<div class="qz-pos" style="font-weight:500">경기장 위 A·B·C 동그라미 중 하나를 누르세요.</div>' : `<div class="qz-opts">${opts.map((o, i) => `<button class="qz-opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`}
      <div id="qzFb"></div>`;
    $('qzQuit').onclick = () => quit(true);
    if (q.type === 'spot') spotSetup(q);
    else document.querySelectorAll('.qz-opt').forEach((el) => (el.onclick = () => (+el.dataset.i !== ans && !Q.tried) ? miss(el) : answer(+el.dataset.i === ans, () => document.querySelectorAll('.qz-opt').forEach((x) => { const k = +x.dataset.i; if (k === ans) x.dataset.st = 'ok'; else if (k === +el.dataset.i) x.dataset.st = 'no'; x.disabled = true; }), ans === +el.dataset.i ? '정답이에요!' : `정답은 "${opts[ans]}"`)));
    $('fig').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // 내 포지션 임무 고르기: 정답 + 다른 포지션 임무 2개
  function roleOpts(sc, q) {
    const txt = (k) => (sc.tasks[k] || []).join(' → ');
    const right = txt(q.pos), others = [];
    for (const k of POS) { const t = txt(k); if (k !== q.pos && t && t !== right && !others.includes(t) && !/정위치 유지/.test(t)) others.push(t); }
    let h = 0; for (const c of q.k) h = h * 31 + c.charCodeAt(0);
    const pickO = [others[h % others.length], others[(h + 3) % others.length === h % others.length ? (h + 4) % others.length : (h + 3) % others.length]];
    const opts = [right, ...pickO], order = [0, 1, 2].sort((a, b) => ((h >> a) & 1) - ((h >> b) & 1) || a - b);
    const shuffled = order.map((i) => opts[i]);
    return { opts: shuffled, ans: shuffled.indexOf(right) };
  }

  // 후보 3곳: 정답 + (일직선 위지만 너무 가까운 곳) + (일직선에서 벗어난 곳)
  function spotSetup(q) {
    const B = window.__BTM, sc = B.st.sc, tA = timeOf(sc, q.tAns), truth = posAt(sc.actors[q.who].w, tA);
    let cands;
    if (q.cands) cands = q.cands(sc, truth);
    else {
      const th = throws(sc).find((b) => b.t0 >= tA - 0.4) || throws(sc)[0];
      const a = th.a, b = th.b, u = unit(a, b), n = [-u[1], u[0]];
      const near = D(truth, b) < 30;
      const mk = (f) => near ? [truth, [truth[0] - n[0] * 13 * f, truth[1] - n[1] * 13 * f], [truth[0] + n[0] * 13 * f, truth[1] + n[1] * 13 * f]] : [truth, along(truth, b, Math.min(D(truth, b) - 6, Math.max(14, D(truth, b) * 0.5) * f)), [truth[0] + n[0] * 14 * f, truth[1] + n[1] * 14 * f]];
      const sep = (cs) => { const ps = cs.map(toScreen); let m = 1e9; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) m = Math.min(m, Math.hypot(ps[i][0] - ps[j][0], ps[i][1] - ps[j][1])); return m; };
      let f = 1; cands = mk(f); while (sep(cands) < 46 && f < 2.5) { f += 0.25; cands = mk(f); }
      // 화면 밖 후보는 정답 반대쪽으로 뒤집고, 그래도 밖이면 정답 쪽으로 당김
      const fw = $('fig').clientWidth, fh = $('fig').clientHeight;
      const inb = (p) => { const [x, y] = toScreen(p); return x > 22 && y > 22 && x < fw - 22 && y < fh - 22; };
      for (let i = 1; i < 3; i++) {
        if (inb(cands[i])) continue;
        const fl = [2 * truth[0] - cands[i][0], 2 * truth[1] - cands[i][1]];
        if (inb(fl) && sep(cands.map((c, j) => (j === i ? fl : c))) >= 40) { cands[i] = fl; continue; }
        let c = cands[i];
        for (let k = 0; k < 8 && !inb(c); k++) c = [(c[0] + truth[0]) / 2 + (c[0] - truth[0]) * 0.15, (c[1] + truth[1]) / 2 + (c[1] - truth[1]) * 0.15];
        cands[i] = c;
      }
    }
    let h = 0; for (const c of q.k) h = h * 31 + c.charCodeAt(0);
    const order = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1], [0, 2, 1]][h % 6];
    const lab = ['A', 'B', 'C'];
    order.forEach((ci, li) => {
      const s = toScreen(cands[ci]), el = document.createElement('button');
      el.className = 'qz-cand'; el.textContent = lab[li]; el.style.left = s[0] + 'px'; el.style.top = s[1] + 'px';
      el.onclick = (e) => {
        e.stopPropagation(); if (Q.phase !== 'ask' || el.dataset.st === 'no') return;
        const ok = ci === 0;
        if (!ok && !Q.tried) { miss(el); return; }
        answer(ok, () => document.querySelectorAll('.qz-cand').forEach((x, xi) => { const c = order[xi]; if (c === 0) x.dataset.st = 'ok'; else if (x === el) x.dataset.st = 'no'; else x.style.opacity = 0.35; }), ok ? '정답이에요!' : `정답은 ${lab[order.indexOf(0)]}`);
      };
      $('fig').appendChild(el);
    });
  }

  function pop(text) { const d = document.createElement('div'); d.className = 'qz-pop'; d.textContent = text; $('fig').appendChild(d); setTimeout(() => d.remove(), 950); }
  function buzz(ok) { try { navigator.vibrate && navigator.vibrate(ok ? 30 : [40, 60, 40]); } catch (e) {} }

  // 첫 오답: 정답은 숨기고 한 번 더 기회
  function miss(el) {
    Q.tried = true; el.dataset.st = 'no'; if (el.tagName === 'BUTTON' && el.classList.contains('qz-opt')) el.disabled = true;
    const q = cur(), w = store.get('btm_quiz_wrong', {}); w[q.k] = Date.now(); store.set('btm_quiz_wrong', w);
    const mas = $('qzMas'); if (mas) { mas.classList.remove('jump', 'shake'); void mas.offsetWidth; mas.classList.add('shake'); }
    buzz(false); pop('오답');
    $('qzFb').innerHTML = '<div class="qz-fb no"><b>오답이에요.</b>한 번 더 골라 보세요.</div>';
  }
  function answer(ok, mark, title) {
    if (Q.phase !== 'ask') return; Q.phase = 'shown';
    const q = cur(); mark();
    const firstTry = !Q.retried.has(q.k) && !Q.tried, again = !Q.retried.has(q.k);
    { const w = store.get('btm_quiz_wrong', {}); if (ok) delete w[q.k]; else if (!ok) w[q.k] = Date.now(); store.set('btm_quiz_wrong', w); }
    if (ok) { if (firstTry) { Q.score++; Q.xp += 10 * q.lv; } else Q.xp += 5; Q.got.push(q.k); }
    else if (again && !q.chain) { Q.retried.add(q.k); Q.list.push(q); }
    Q.resume = Q.tq;
    const mas = $('qzMas'); if (mas) { mas.classList.remove('jump', 'shake'); void mas.offsetWidth; mas.classList.add(ok ? 'jump' : 'shake'); }
    buzz(ok); pop(ok ? '정답!' : '아쉬워요');
    const last = Q.i === Q.list.length - 1, nx = Q.list[Q.i + 1], goOn = q.chain && nx && nx.chain === q.chain && nx.ci === q.ci + 1;
    if (!goOn) Q.resume = null;
    window.__BTM.st.noSay = false; window.__BTM.draw();
    $('qzFb').innerHTML = `<div class="qz-fb ${ok ? 'ok' : 'no'}"><b>${esc(title)}</b>${esc(q.why)}${!ok && again && !q.chain ? '<br><small>이 문제는 이번 회차 끝에 한 번 더 나와요.</small>' : ''}</div>${goOn ? '' : `<button class="qz-next" id="qzWatch">${q.chain ? '끝까지 보기 ▶' : '정답 동작 보기 ▶'}</button>`}<button class="qz-next" id="qzNext"${goOn ? '' : ' style="background:#173d27"'}>${goOn ? '이어서 ▶' : last ? '결과 보기' : '다음 문제'}</button>`;
    if ($('qzWatch')) $('qzWatch').onclick = () => { const B = window.__BTM; clearOverlay(); B.st.hide = null; B.st.noTrails = false; B.seek(Q.tq); B.play(); };
    $('qzNext').onclick = () => { const B = window.__BTM; B.pause(); B.st.hide = null; B.st.me = null; clearOverlay(); if (last) finish(); else { Q.i++; go(); } };
  }

  function finish() {
    const today = new Date().toDateString(), stt = store.get('btm_quiz_stat', { streak: 0, xp: 0, last: '' });
    const yest = new Date(Date.now() - 864e5).toDateString();
    if (stt.last !== today) stt.streak = stt.last === yest ? stt.streak + 1 : 1;
    stt.last = today; stt.xp = (stt.xp || 0) + Q.xp; store.set('btm_quiz_stat', stt);
    const m = mastery(); for (const k of Q.got) m[k] = true; store.set('btm_quiz_done', m);
    const tot = posTotals(), done = posDone();
    const grid = GRPS.filter((k) => tot[k]).map((k) => `<div>${GRP_KO(k)} ${done[k] || 0}/${tot[k]}<i><u style="width:${((done[k] || 0) / tot[k]) * 100}%"></u></i></div>`).join('');
    const B = window.__BTM; B.st.noTrails = false;
    box().innerHTML = `<div class="qz-end">${MASCOT}<div>${Q.score >= Q.base * 0.8 ? '완벽해요! 판단이 정확해요' : Q.score >= Q.base * 0.6 ? '좋아요! 조금만 더' : '괜찮아요, 복습에서 다시 풀어 봐요'}</div><div class="big">${Q.score} / ${Q.base}</div><p>+${Q.xp} XP · 누적 ${stt.xp} XP · ${stt.streak}일 연속</p><div class="qz-mgrid">${grid}</div><p style="font-size:12px">포지션별 숙련도: 그 포지션 문제 중 맞힌 수</p></div><button class="qz-next" id="qzAgain">${Q.from === 'review' ? '복습으로' : Q.from === 'path' ? '다음 묶음' : '한 번 더 (다른 문제)'}</button><button class="qz-next" id="qzHome" style="background:#173d27">${Q.from === 'review' ? '끝내기' : '경로 보기'}</button>`;
    const mas = $('qzMas'); if (mas) mas.classList.add(Q.score >= Q.base * 0.6 ? 'jump' : 'shake');
    $('qzAgain').onclick = () => {
      clearOverlay();
      if (Q.from === 'review') location.hash = '#review';
      else if (Q.from === 'path') { const m = mastery(), ns = pathNodes(), n = ns.find((x) => x.qs.some((q) => !m[q.k])); if (n) start(n.qs.slice(), 'path'); else location.hash = '#path'; }
      else start(undefined, 'path');
    };
    $('qzHome').onclick = () => quit(true);
  }

  // 홈이 보일 때마다 카드 갱신
  // ---------- ⑥ 퀴즈 경로: 쉬운 것부터 섞은 묶음, 잠금 없음, 내 포지션 판단을 앞쪽으로 ----------
  const hashK = (k) => { let h = 2166136261; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  let PATH = null, PATHPOS = null;
  function pathNodes() {
    const my = store.get('btm_mypos', null);
    if (PATH && PATHPOS === my) return PATH;
    const us = units({ lv: 'all', pos: 'all' }).map((u) => ({ u, lv: Math.round(u.reduce((s, q) => s + q.lv, 0) / u.length), mine: my && u.some((q) => grp(q.pos) === my) ? 1 : 0, h: hashK(u[0].k) }));
    us.sort((a, b) => a.lv - b.lv || b.mine - a.mine || a.h - b.h);
    const nodes = []; let cur = null;
    for (const x of us) {
      if (!cur || cur.lv !== x.lv || cur.qs.length >= 5) { cur = { lv: x.lv, qs: [], sit: '' }; nodes.push(cur); }
      cur.qs.push(...x.u); if (!cur.sit) cur.sit = x.u[0].sit || '';
    }
    PATH = nodes; PATHPOS = my; return nodes;
  }
  function pathView() {
    const host = $('pathBox'); if (!host) return;
    const m = mastery(), nodes = pathNodes(), my = store.get('btm_mypos', null);
    const doneN = (n) => n.qs.filter((q) => m[q.k]).length;
    const curI = nodes.findIndex((n) => doneN(n) < n.qs.length);
    const stt = store.get('btm_quiz_stat', { streak: 0, xp: 0 }), tot = ALL().length, got = Object.keys(m).length;
    const tt = posTotals(), dd = posDone();
    const mood = stt.last === new Date().toDateString() ? 'jump' : '';
    let h = `<div class="pth-head"><div class="pth-mas ${mood}">${MASCOT.replace('id="qzMas"', '')}</div><div><b>${got ? `${got} / ${tot} 판단 맞힘` : '첫 판단을 시작해 볼까요?'}</b><span>${stt.xp ? `${stt.xp}XP · ${stt.streak}일 연속` : '장면이 멈추면 다음 판단을 골라요.'}</span><i class="pth-bar"><u style="width:${(got / tot) * 100}%"></u></i></div></div>`;
    h += `<div class="pth-me"><span>내 포지션</span>${['', ...GRPS].map((k) => `<button data-me="${k}" aria-pressed="${(my || '') === k}">${k ? GRP_KO(k) : '전체'}</button>`).join('')}</div>`;
    if (my && tt[my]) h += `<p class="pth-note">${GRP_KO(my)} 숙련도 ${dd[my] || 0}/${tt[my]} · ${GRP_KO(my)} 판단이 각 단계 앞쪽에 와요.</p>`;
    h += '<button class="pth-free" id="pthFree">조건 골라 자유롭게 풀기 ›</button><div id="qzBannerHost"></div>';
    let lastLv = 0;
    nodes.forEach((n, i) => {
      if (n.lv !== lastLv) { lastLv = n.lv; h += `<h3 class="pth-lv l${n.lv}">${LV[n.lv]}</h3>`; }
      const d = doneN(n), st = d === n.qs.length ? 'done' : i === curI ? 'cur' : d ? 'part' : '';
      const x = [0, 34, 48, 34, 0, -34, -48, -34][i % 8];
      h += `<button class="pth-node ${st}" data-n="${i}" style="--x:${x}px" aria-label="${i + 1}번 묶음 ${n.qs.length}문제${st === 'done' ? ' 완료' : ''}"><span class="dot" style="--p:${(d / n.qs.length) * 100}%">${st === 'done' ? '✓' : i + 1}</span>${st === 'cur' ? `<em>여기부터 · ${n.qs.length}문제</em>` : ''}</button>`;
    });
    host.innerHTML = h;
    host.querySelectorAll('.pth-node').forEach((b) => (b.onclick = () => { const n = nodes[+b.dataset.n]; start(n.qs.slice(), 'path'); }));
    host.querySelectorAll('.pth-me button').forEach((b) => (b.onclick = () => { store.set('btm_mypos', b.dataset.me || null); pathView(); }));
    $('pthFree').onclick = () => { $('pthFree').hidden = true; banner(true); chooser(); };
    const c = host.querySelector('.pth-node.cur'); if (c && !pathView.scrolled) { pathView.scrolled = true; setTimeout(() => c.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120); }
  }

  // ---------- 복습 ----------
  function reviewUnits() {
    const w = store.get('btm_quiz_wrong', {}), all = units({ lv: 'all', pos: 'all' });
    const wrongU = all.filter((u) => u.some((q) => w[q.k]));
    const m = mastery(), gotU = all.filter((u) => u.some((q) => m[q.k]) && !u.some((q) => w[q.k]));
    return { wrongU, gotU, nWrong: Object.keys(w).filter((k) => all.some((u) => u.some((q) => q.k === k))).length };
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function take(us, n) { const out = []; let c = 0; for (const u of us) { if (c >= n) break; out.push(u); c += u.length; } return [].concat(...out); }
  function badge() {
    const a = document.querySelector('#tabbar a[data-t="review"]'); if (!a) return;
    const n = reviewUnits().nWrong; let b = a.querySelector('b');
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('b'); a.appendChild(b); } b.textContent = n > 99 ? '99+' : n;
  }
  function review() {
    const box = $('reviewBox'); if (!box) return;
    const { wrongU, gotU, nWrong } = reviewUnits();
    const tot = posTotals(), done = posDone();
    const grid = GRPS.filter((k) => tot[k]).map((k) => `<div>${GRP_KO(k)} ${done[k] || 0}/${tot[k]}<i><u style="width:${((done[k] || 0) / tot[k]) * 100}%"></u></i></div>`).join('');
    const stt = store.get('btm_quiz_stat', { streak: 0, xp: 0 });
    box.innerHTML = `<div class="card2"><div class="rv-row"><span class="big">${nWrong}</span><div><b>틀린 문제 다시 풀기</b><span>${nWrong ? '틀렸던 판단을 장면과 함께 다시 풀어요. 맞히면 목록에서 빠져요.' : '아직 틀린 문제가 없어요.'}</span></div></div><div style="text-align:right;margin-top:10px"><button class="btn1" id="rvWrong" ${nWrong ? '' : 'disabled'}>다시 풀기</button></div></div>
      <div class="card2"><div class="rv-row"><span class="big">${gotU.length ? Math.min(10, [].concat(...gotU).length) : 0}</span><div><b>섞어서 복습</b><span>${gotU.length ? '이미 맞힌 문제를 무작위로 섞어 다시 확인해요.' : '퀴즈에서 문제를 맞히면 여기서 섞어 복습할 수 있어요.'}</span></div></div><div style="text-align:right;margin-top:10px"><button class="btn1" id="rvMix" ${gotU.length ? '' : 'disabled'}>섞어서 풀기</button></div></div>
      <div class="card2"><b style="font-size:16px">포지션별 숙련도</b><div class="qz-mgrid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${grid}</div><span style="font-size:12.5px;color:var(--mute)">그 포지션 문제 중 맞힌 수${stt.xp ? ` · 누적 ${stt.xp}XP · ${stt.streak}일 연속` : ''}</span></div>`;
    if (nWrong) $('rvWrong').onclick = () => start(take(shuffle(wrongU), 15), 'review');
    if (gotU.length) $('rvMix').onclick = () => start(take(shuffle(gotU), 10), 'review');
  }
  document.addEventListener('btm:view', (e) => { badge(); if (e.detail === 'v-path') { pathView.scrolled = false; pathView(); } if (e.detail === 'v-review') review(); });
  window.__BTMQUIZ = { QS, ALL, one: (k) => { Q.on = true; Q.list = [ALL().find((q) => q.k === k)]; Q.i = 0; Q.score = 0; Q.xp = 0; Q.retried = new Set(); Q.got = []; document.body.classList.add('quizzing'); go(); } };
})();
