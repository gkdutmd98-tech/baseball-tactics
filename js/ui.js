/* 야구 전술 교본 — 화면, 재생, 카메라 */
{
  const BTM = window.BTM;
  const { POS, POS_KO, CATALOG, STAGES, ROLE, D, posAt, ballAt } = BTM;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    again: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor"/></svg>',
    chev: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  // ---------- 라우팅 ----------
  const views = ['v-title', 'v-home', 'v-pos', 'v-sc', 'v-path', 'v-review', 'v-rules', 'v-rule'];
  const TABV = { 'v-home': 'home', 'v-path': 'path', 'v-review': 'review', 'v-rules': 'rules', 'v-rule': 'rules' };
  function show(id, tabFor) {
    for (const v of views) $(v).hidden = v !== id; window.scrollTo(0, 0);
    const tb = tabFor || TABV[id]; $('tabbar').hidden = !tb; document.body.classList.toggle('tabbed', !!tb);
    if (tb) for (const a of $('tabbar').querySelectorAll('a')) { if (a.dataset.t === tb) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    document.dispatchEvent(new CustomEvent('btm:view', { detail: id }));
  }
  function go(hash) { if (location.hash === '#' + hash) route(); else location.hash = hash; }
  function back() { if (history.length > 1 && document.referrer !== '' || sessionStorageSafe.get('nav')) history.back(); else go('home'); }
  const sessionStorageSafe = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  for (const b of document.querySelectorAll('.back')) b.onclick = () => { if (sessionStorageSafe.get('nav')) history.back(); else go('home'); };

  function route() {
    const h = location.hash.slice(1);
    stop();
    if (h !== 'home') $('tut').hidden = true;
    if (!h) { show('v-title'); return; }
    sessionStorageSafe.set('nav', '1');
    if (h === 'home') { renderHome(); show('v-home'); maybeTut(); return; }
    if (h === 'path' || h === 'review' || h === 'rules') { show('v-' + h); return; }
    let rm = h.match(/^rule-([a-z0-9]+)$/);
    if (rm) { location.replace('#rl-' + rm[1]); return; }
    rm = h.match(/^rl-([a-z0-9]+)((?:-[vp][A-Za-z0-9]+)*)$/);
    if (rm && BTM.getRuleScene && BTM.getRuleScene(rm[1])) {
      const o = {}; for (const tk of rm[2].split('-').filter(Boolean)) o[tk[0]] = tk.slice(1);
      openScenario('rl-' + rm[1], o.v, POS.includes(o.p) ? o.p : null, null, false);
      show('v-sc', 'rules'); return;
    }
    let m = h.match(/^pos-(P|C|1B|2B|3B|SS|LF|CF|RF)$/);
    if (m) { renderPos(m[1]); show('v-pos'); return; }
    m = h.match(/^([A-Za-z0-9]+)((?:-[vpbo][A-Za-z0-9]+)*)$/);
    if (m && CATALOG.some((c) => c.id === m[1])) {
      const o = {};
      for (const tk of m[2].split('-').filter(Boolean)) o[tk[0]] = tk.slice(1);
      const me = POS.includes(o.p) ? o.p : null;
      openScenario(m[1], o.v, me, o.b != null && /^\d+$/.test(o.b) ? +o.b : null, o.o === '2');
      show('v-sc'); return;
    }
    go('home');
  }
  window.addEventListener('hashchange', route);
  $('start').onclick = () => go('home');

  // ---------- 홈 ----------
  const RUN = [['none', '주자 없음', []], ['1B', '1루', ['1B']], ['2B', '2루', ['2B']], ['3B', '3루', ['3B']], ['1B2B', '1·2루', ['1B', '2B']], ['1B3B', '1·3루', ['1B', '3B']], ['2B3B', '2·3루', ['2B', '3B']], ['1B2B3B', '만루', ['1B', '2B', '3B']]];
  const runLabel = (rk) => { const r = RUN.find((x) => x[0] === rk); return rk === 'none' ? '주자 없음' : rk === '1B2B3B' ? '만루' : '주자 ' + r[1]; };
  const TYPES = [
    ['single', '안타', '공이 내야를 빠져나감'], ['gap', '장타', '외야를 가르는 타구'], ['grounder', '땅볼', '내야 땅볼·병살'],
    ['bunt', '번트', '희생·기습번트 수비'], ['steal', '도루·견제', '주자가 뛰거나 견제'], ['ifin', '전진 수비', '1점을 막는 내야 전진']
  ];
  const DIRS = { single: [['L', '좌전'], ['C', '중전'], ['R', '우전']], gap: [['LL', '좌선상'], ['LC', '좌중간'], ['RC', '우중간'], ['RL', '우선상']] };
  const TYPE_ICON = {
    single: '<svg viewBox="0 0 24 24"><path d="M12 21 21 12 12 3 3 12Z" fill="none" stroke="#1f8a4c" stroke-width="2"/><circle cx="17" cy="5" r="3" fill="#1f8a4c"/></svg>',
    gap: '<svg viewBox="0 0 24 24"><path d="M3 21C3 11 11 3 21 3" fill="none" stroke="#1f8a4c" stroke-width="2.2" stroke-linecap="round"/><circle cx="14" cy="8" r="3" fill="#1f8a4c"/></svg>',
    grounder: '<svg viewBox="0 0 24 24"><path d="M3 18h18" stroke="#1f8a4c" stroke-width="2.2" stroke-linecap="round"/><circle cx="9" cy="14" r="3" fill="#1f8a4c"/><path d="M14 14q2-4 4 0" fill="none" stroke="#1f8a4c" stroke-width="2"/></svg>',
    bunt: '<svg viewBox="0 0 24 24"><path d="M4 16 18 6" stroke="#1f8a4c" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="15" r="3" fill="#1f8a4c"/></svg>',
    ifin: '<svg viewBox="0 0 24 24"><path d="M6 4.5l6 4 6-4M6 10l6 4 6-4" fill="none" stroke="#1f8a4c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.5 17.5h7v2.2L12 22l-3.5-2.3z" fill="#1f8a4c"/></svg>',
    steal: '<svg viewBox="0 0 24 24"><path d="M4 12h12M12 7l5 5-5 5" fill="none" stroke="#1f8a4c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="18" y="9" width="5" height="5" transform="rotate(45 20.5 11.5)" fill="#1f8a4c"/></svg>'
  };
  // 목록에서는 주자 정보가 부제에 있으니 제목 앞의 주자 부분을 뺍니다.
  const short = (t) => t.replace(/^(?:(?:무사|1사|2사) (?:[1-3·]+루|만루)|(?:(?:무사|1사|2사) )?(?:주자 없음|주자 [1-3·]+루|만루))\s+/, '');
  const typeKo = (k) => TYPES.find((t) => t[0] === k)[1];
  const subOf = (c, rk, two) => [two ? '2사' : c.outs === '무사' ? '무사' : null, runLabel(rk), typeKo(c.type)].filter(Boolean).join(' · ');
  const runKey = (rs) => (rs.length ? [...rs].sort().join('') : 'none');
  // 고를 수 있는 모든 장면(변형 포함)
  const ENTRIES = [];
  for (const c of CATALOG) {
    const outs = [false, ...(c.two ? [true] : [])];
    for (const two of outs) {
      if (c.type === 'gap' && c.variants) {
        for (const [v] of c.variants) ENTRIES.push({ c, v, two, rk: v === 'main' ? '1B' : 'none', type: 'gap', dir: c.dir, title: v === 'main' ? c.title : `주자 없음 ${BTM.dirKo[c.dir]} 장타: ${v === 'cut' ? '외야수가 끊음' : '완전히 빠짐'}` });
      } else ENTRIES.push({ c, v: null, two, rk: runKey(c.runners), type: c.type, dir: c.dir || null, title: c.title });
    }
  }
  const F = { rk: null, type: null, dir: null, two: false, pos: null };
  const matches = (e, f) => e.two === f.two && (!f.rk || e.rk === f.rk) && (!f.type || e.type === f.type) && (!f.dir || e.dir === f.dir);
  function miniDiamond(rs) {
    const on = (b) => rs.includes(b);
    const d = (x, y, b) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" transform="rotate(45 ${x} ${y})" fill="${on(b) ? '#e0453a' : 'var(--bg)'}" stroke="${on(b) ? '#e0453a' : 'var(--mute)'}" stroke-width="1.6"/>`;
    return `<svg viewBox="0 -4 46 42" aria-hidden="true"><path d="M23 34 39 19 23 5 7 19Z" fill="none" stroke="var(--line)" stroke-width="2"/>${d(23, 6, '2B')}${d(7, 19, '3B')}${d(39, 19, '1B')}<path d="M20 31h6v3l-3 3-3-3z" fill="var(--mute)"/></svg>`;
  }
  function fanIcon(k) {
    const ang = { L: -30, C: 0, R: 30, LC: -18, RC: 18, LL: -36, RL: 36 }[k];
    const r = (a) => [28 + 30 * Math.sin((a * Math.PI) / 180), 32 - 30 * Math.cos((a * Math.PI) / 180)];
    const [x1, y1] = r(ang - 9), [x2, y2] = r(ang + 9);
    return `<svg viewBox="0 0 56 34" aria-hidden="true"><path d="M28 32 7 11A30 30 0 0 1 49 11Z" fill="var(--green-soft)"/><path d="M28 32 ${x1.toFixed(1)} ${y1.toFixed(1)}A30 30 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z" fill="#1f8a4c"/></svg>`;
  }
  function chipIcon(look = 1) {
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="15" fill="#2f7be0"/><path d="M6.5 20A13.5 12.5 0 0 1 33.5 20C29 18 11 18 6.5 20Z" fill="#1a5fc4"/><path d="M${20 + 6 * look} 19C${20 + 11 * look} 17.5 ${20 + 16 * look} 18 ${20 + 18 * look} 20C${20 + 16 * look} 23 ${20 + 10 * look} 23 ${20 + 6 * look} 21.5Z" fill="#1752ab"/><ellipse cx="15.5" cy="27" rx="3.2" ry="3.6" fill="#fff"/><ellipse cx="24.5" cy="27" rx="3.2" ry="3.6" fill="#fff"/><circle cx="${16 + look}" cy="27" r="2" fill="#17221b"/><circle cx="${25 + look}" cy="27" r="2" fill="#17221b"/></svg>`;
  }
  function thumb(e) {
    const rs = e.rk === 'none' ? [] : e.rk.match(/\dB/g);
    return `<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 40 40 22A26 26 0 0 0 4 22Z" fill="#469a57"/><path d="M22 38 33 27 22 16 11 27Z" fill="#c98a5e"/>${['1B', '2B', '3B'].map((b) => { const p = { '1B': [33, 27], '2B': [22, 16], '3B': [11, 27] }[b]; return `<rect x="${p[0] - 2.5}" y="${p[1] - 2.5}" width="5" height="5" transform="rotate(45 ${p[0]} ${p[1]})" fill="${rs.includes(b) ? '#e0453a' : '#fff'}"/>`; }).join('')}</svg>`;
  }
  function resultCard(e) {
    const pills = e.c.freeze ? '<i class="pill fz">주자 묶기</i>' : '';
    let mine = '';
    if (F.pos) {
      const sc = BTM.getScenario(e.c.id, e.v || undefined, e.two);
      const r = ROLE[sc.roles[F.pos]] || ROLE.hold;
      mine = `<span class="mytask"><i style="border-color:${r.c}">${r.name}</i>${esc((sc.tasks[F.pos] || []).join(' → '))}</span>`;
    }
    return `<button class="rcard" data-go="${e.c.id}${e.v && e.v !== 'main' ? '-v' + e.v : ''}${e.two ? '-o2' : ''}${F.pos ? '-p' + F.pos : ''}"><span class="thumb">${thumb(e)}</span><span class="tx"><b>${esc(short(e.title))}${pills}</b><span>${subOf(e.c, e.rk, e.two)}</span>${mine}</span>${(() => { const k = e.c.id + (e.v && e.v !== 'main' && !(e.c.variants && e.v === e.c.variants[0][0]) ? '-v' + e.v : '') + (e.two ? '-o2' : ''); return seenGet()[k] ? '<span class="seen" aria-label="본 장면">✓</span>' : ''; })()}<span class="pl">${ICON.play}</span></button>`;
  }
  function renderHome() {
    { const sn = seenGet(), keys = new Set(ENTRIES.map((e) => e.c.id + (e.v && e.v !== 'main' && !(e.c.variants && e.v === e.c.variants[0][0]) ? '-v' + e.v : '') + (e.two ? '-o2' : ''))), n = [...keys].filter((k) => sn[k]).length;
      $('heroProg').innerHTML = n ? `본 장면 ${n} / ${keys.size}<i><u style="width:${(n / keys.size) * 100}%"></u></i>` : ''; }
    const availR = new Set(ENTRIES.filter((e) => matches(e, { ...F, rk: null })).map((e) => e.rk));
    $('outsOpts').innerHTML = [[false, '무사·1사'], [true, '2사']].map(([v, l]) => `<button data-v="${v ? 1 : 0}" aria-pressed="${F.two === v}">${l}</button>`).join('');
    $('runnerOpts').innerHTML = RUN.filter(([k]) => availR.has(k) || F.rk === k).map(([k, l, rs]) => `<button class="ropt" data-k="${k}" aria-pressed="${F.rk === k}">${miniDiamond(rs)}${l}</button>`).join('');
    const availT = new Set(ENTRIES.filter((e) => matches(e, { ...F, type: null, dir: null })).map((e) => e.type));
    $('typeOpts').innerHTML = TYPES.filter(([k]) => availT.has(k)).map(([k, l, sub]) => `<button class="topt" data-k="${k}" aria-pressed="${F.type === k}"><span class="ic">${TYPE_ICON[k]}</span><span><b>${l}</b><small>${sub}</small></span></button>`).join('');
    const dirs = DIRS[F.type];
    $('step3').hidden = !dirs;
    if (dirs) {
      const availD = new Set(ENTRIES.filter((e) => matches(e, { ...F, dir: null })).map((e) => e.dir));
      $('dirOpts').innerHTML = dirs.filter(([k]) => availD.has(k)).map(([k, l]) => `<button class="dopt" data-k="${k}" aria-pressed="${F.dir === k}">${fanIcon(k)}${l}</button>`).join('');
    }
    $('posOpts').innerHTML = POS.map((k, i) => `<button class="pchip" data-k="${k}" aria-pressed="${F.pos === k}" aria-label="${POS_KO[k]}">${chipIcon(i % 2 ? -1 : 1)}<b>${k}</b><span>${POS_KO[k]}</span></button>`).join('');
    const ap = $('allPos'); ap.hidden = !F.pos; if (F.pos) { ap.textContent = `${POS_KO[F.pos]} 임무 전체 보기 ›`; ap.href = '#pos-' + F.pos; }
    const any = F.rk || F.type || F.dir || F.two;
    const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
    const chips = [];
    if (F.pos) chips.push(['pos', POS_KO[F.pos]]);
    if (F.rk) chips.push(['rk', runLabel(F.rk)]);
    if (F.two) chips.push(['two', '2사']);
    if (F.type) chips.push(['type', typeKo(F.type)]);
    if (F.dir) chips.push(['dir', (DIRS[F.type] || []).find((d) => d[0] === F.dir)?.[1] || F.dir]);
    $('pickBar').hidden = !chips.length;
    $('pickChips').innerHTML = chips.map(([k, l]) => `<button class="chip" data-k="${k}" aria-label="${esc(l)} 지우기">${esc(l)}${X}</button>`).join('');
    if (!any && F.pos) {
      const core = ENTRIES.filter((e) => !e.two && !(e.c.type === 'gap' && e.v && e.v !== 'main')).filter((e) => ['field', 'cut'].includes((BTM.getScenario(e.c.id, e.v || undefined).roles[F.pos])));
      $('resTitle').textContent = `${POS_KO[F.pos]}가 공을 잡거나 중계하는 장면 ${core.length}개`;
      $('results').innerHTML = core.map(resultCard).join('');
    } else if (!any) {
      $('resTitle').textContent = '처음이라면 여기서 시작해 보세요';
      $('results').innerHTML = ['s1', 's5', 's11'].map((id) => resultCard(ENTRIES.find((e) => e.c.id === id && !e.two))).join('');
    } else {
      const list = ENTRIES.filter((e) => matches(e, F));
      $('resTitle').textContent = list.length ? `${F.pos ? POS_KO[F.pos] + ' 기준 · ' : ''}이 상황의 수비 ${list.length}개` : '이 조합은 아직 없어요. 다른 플레이를 골라 보세요';
      $('results').innerHTML = list.map(resultCard).join('');
    }
    const SD = { '기초': '모든 플레이의 기본: 송구 뒤의 백업과 커버', '단타 중계': '외야로 빠진 안타, 주자 상황별 2루·3루·홈 승부', '장타': '외야를 가른 타구의 이중 중계', '내야 땅볼': '주자 묶기, 정위치, 병살', '작전 대응': '번트, 도루·견제, 더블스틸, 협공, 전진 수비' };
    const open = new Set(); document.querySelectorAll('#map details[open]').forEach((d) => open.add(d.dataset.st));
    $('map').innerHTML = STAGES.map((st) => { const cs = CATALOG.filter((c) => c.stage === st); return `<details class="stagecard" data-st="${esc(st)}"${open.has(st) ? ' open' : ''}><summary><span class="sx"><h3>${esc(st)}</h3><p>${esc(SD[st] || '')}</p></span><span class="cnt">${(() => { const sn = seenGet(), n = cs.filter((c) => Object.keys(sn).some((k) => k === c.id || k.startsWith(c.id + '-'))).length; return n ? `${n}/${cs.length} 봄` : cs.length + '개'; })()}</span><span class="chev">${ICON.chev}</span></summary><div class="list">${cs.map((c) => `<button class="row" data-go="${c.id}"><span class="tx"><b>${esc(short(c.title))}${c.freeze ? '<i class="pill fz">주자 묶기</i>' : ''}</b><span>${subOf(c, runKey(c.runners), false)}</span></span>${Object.keys(seenGet()).some((k) => k === c.id || k.startsWith(c.id + '-')) ? '<span class="seen" aria-label="본 장면">✓</span>' : ''}<span class="ar">${ICON.chev}</span></button>`).join('')}</div></details>`; }).join('');
  }
  $('runnerOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; F.rk = F.rk === b.dataset.k ? null : b.dataset.k; renderHome(); };
  $('typeOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; F.type = F.type === b.dataset.k ? null : b.dataset.k; F.dir = null; renderHome(); };
  $('dirOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; F.dir = F.dir === b.dataset.k ? null : b.dataset.k; renderHome(); };
  $('clearAll').onclick = () => { F.rk = F.type = F.dir = F.pos = null; F.two = false; renderHome(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); };
  $('pickChips').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (k === 'two') F.two = false; else if (k === 'type') { F.type = null; F.dir = null; } else F[k] = null; renderHome(); };
  $('outsOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; F.two = b.dataset.v === '1'; renderHome(); };
  $('posOpts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; F.pos = F.pos === b.dataset.k ? null : b.dataset.k; renderHome(); };
  document.addEventListener('click', (e) => { const r = e.target.closest('[data-go]'); if (r) { autoPlayNext = true; go(r.dataset.go); } });
  let autoPlayNext = false;

  // ---------- 사용법 ----------
  const TUT = [
    ['주자 상황을 골라요', '1번에서 주자가 어디 있는지 고르세요. 2번에서 어떤 플레이인지 고르면 맞는 수비 장면만 아래에 추려져요.', `<svg viewBox="0 0 120 100"><path d="M60 92 104 50 60 8 16 50Z" fill="#fff" stroke="#1f8a4c" stroke-width="3"/><rect x="92" y="38" width="22" height="22" transform="rotate(45 103 49)" fill="#e0453a"/><text x="103" y="53" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">주자</text></svg>`],
    ['장면을 누르면 바로 재생돼요', '공과 9명이 실제 거리로 움직이고, 오른쪽(휴대폰은 아래) 지시문이 장면에 맞춰 바뀌어요. 막대를 끌면 앞뒤로 볼 수 있어요.', `<svg viewBox="0 0 120 100"><rect x="10" y="10" width="100" height="62" rx="10" fill="#3f8f4f"/><circle cx="40" cy="44" r="9" fill="#2f7be0" stroke="#f4c22b" stroke-width="3"/><circle cx="78" cy="30" r="9" fill="#2f7be0" stroke="#ff7a1a" stroke-width="3"/><path d="M47 40 71 33" stroke="#fff" stroke-dasharray="2 4" stroke-width="2"/><rect x="10" y="82" width="100" height="6" rx="3" fill="#cfe6d4"/><rect x="10" y="82" width="56" height="6" rx="3" fill="#1f8a4c"/></svg>`],
    ['내 포지션부터 골라도 돼요', '맨 위에서 내 포지션을 고르면 장면 카드마다 내 임무가 바로 보여요. 장면 안에서는 그 선수만 밝게 보이고, "내 포지션" 시점은 그 선수 뒤에서 공을 바라봐요.', `<svg viewBox="0 0 120 100">${['P', 'C', '1B', 'SS'].map((k, i) => `<rect x="${8 + i * 27}" y="38" width="24" height="24" rx="7" fill="${k === 'SS' ? '#17221b' : '#fff'}"/><text x="${20 + i * 27}" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="${k === 'SS' ? '#fff' : '#17221b'}">${k}</text>`).join('')}</svg>`],
    ['무엇부터 볼지 모르겠다면', '홈 화면 맨 아래 "단계별로 배우기"에서 기초부터 차례로 보면 돼요. 아래 버튼을 누르면 바로 그곳으로 이동해요.', `<svg viewBox="0 0 120 100">${[0, 1, 2, 3].map((j) => `<rect x="14" y="${10 + j * 21}" width="92" height="16" rx="6" fill="${j === 0 ? '#1f8a4c' : '#fff'}"/><rect x="22" y="${16 + j * 21}" width="${[34, 46, 28, 40][j]}" height="4" rx="2" fill="${j === 0 ? '#fff' : '#cfe6d4'}"/><path d="M94 ${14 + j * 21}l4 4-4 4" fill="none" stroke="${j === 0 ? '#fff' : '#9fb8a8'}" stroke-width="2" stroke-linecap="round"/>`).join('')}</svg>`]
  ];
  let tutI = 0;
  function showTut(i) {
    tutI = i; const [h, p, pic] = TUT[i];
    $('tutStep').textContent = `${i + 1} / ${TUT.length}`; $('tutH').textContent = h; $('tutP').textContent = p; $('tutPic').innerHTML = pic;
    $('tutDots').innerHTML = TUT.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
    const last = i === TUT.length - 1;
    $('tutNext').textContent = last ? '단계별로 배우기' : '다음';
    $('tutSkip').textContent = last ? '직접 고를게요' : '건너뛰기';
    $('tut').hidden = false; $('tutNext').focus();
  }
  function closeTut() { $('tut').hidden = true; try { localStorage.setItem('btm_tut_done', '1'); } catch (e) {} }
  function goLearn() {
    closeTut();
    const first = document.querySelector('#map details'); if (first) first.open = true;
    $('learnH').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  $('tutNext').onclick = () => (tutI < TUT.length - 1 ? showTut(tutI + 1) : goLearn());
  $('tutSkip').onclick = closeTut;
  $('howBtn').onclick = () => showTut(0);
  function maybeTut() { let done = false; try { done = !!localStorage.getItem('btm_tut_done'); } catch (e) {} if (!done) showTut(0); }

  // ---------- 포지션 ----------
  function renderPos(k) {
    $('posTitle').textContent = `${k} ${POS_KO[k]}`;
    $('posH').textContent = `${POS_KO[k]}의 임무`;
    $('posList').innerHTML = STAGES.map((st, i) => `<details class="posgroup"${i === 0 ? ' open' : ''}><summary><span class="sx">${esc(st)}</span><span class="chev">${ICON.chev}</span></summary><div class="list" style="gap:8px">${CATALOG.filter((c) => c.stage === st).map((c) => {
      const sc = BTM.getScenario(c.id);
      const t = sc.tasks[k] || [];
      return `<button class="ptask" data-go="${c.id}-p${k}"><b>${esc(short(c.title))}</b><small>${subOf(c, runKey(c.runners), false)}</small><ol>${t.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></button>`;
    }).join('')}</div></details>`).join('');
  }

  // ---------- 시나리오 ----------
  const st = { sc: null, t: 0, playing: false, speed: 1, mode: 'flow', view: 'top', me: null, camO: null, camP: null, pauseAtBeat: -1, bkOn: (() => { try { return localStorage.getItem('btm_bk') !== '0'; } catch (e) { return true; } })() };
  const cv = $('cv'), ctx = cv.getContext('2d'), fig = $('fig');
  let W = 0, H = 0, dpr = 1;
  function resize() { dpr = Math.min(3, devicePixelRatio || 1); W = fig.clientWidth; H = fig.clientHeight; if (!W) return; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); st.camO = null; st.camP = null; draw(); }
  const ro = new ResizeObserver(resize); ro.observe(fig);

  function openScenario(id, v, me, beat, two) {
    closeEnd();
    const rid = id.match(/^rl-(.+)$/), rule = rid && (window.__BTMRULES || []).find((r) => r.id === rid[1]);
    const meta = rid ? { id, stage: '규칙', title: rule ? rule.t : rid[1], outs: '', hit: rule ? rule.s : '', variants: (BTM.RULE_SC.find((r) => r.id === rid[1]) || {}).variants, rule } : CATALOG.find((c) => c.id === id);
    if (!meta) return go('home');
    const sc = rid ? BTM.getRuleScene(rid[1], v) : BTM.getScenario(id, v, two);
    if (rid) sc.meta = meta;
    st.sc = sc; st.me = me; st.camO = null; st.camP = null; st.pauseAtBeat = -1; st.lookDir = null; st.lookAng = null;
    if (st.view === 'mine' && !st.me) st.view = 'top';
    $('scNo').textContent = meta.stage;
    $('scTitle').textContent = short(meta.title) + (meta.type === 'gap' && sc.variant === 'cut' ? ' (외야수가 끊음)' : '');
    const runners = Object.keys(sc.runners).filter((k) => k !== 'BR').map((k) => k[1] + '루');
    const pur = typeof meta.purpose === 'function' ? meta.purpose(sc.variant, sc.two) : meta.purpose;
    $('scPurpose').hidden = !pur; $('scPurpose').textContent = pur || '';
    const vOuts = meta.variants && /^o[01]$/.test(sc.variant || '') ? (sc.variant === 'o0' ? '무사' : '1사') : null;
    if (meta.rule) {
      $('scPurpose').hidden = false; $('scPurpose').textContent = meta.rule.sum;
      $('scSit').innerHTML = `<span class="tag">규칙</span><span class="tag">${esc(meta.hit)}</span>`;
    } else $('scSit').innerHTML = `<span class="tag">${esc(sc.two ? '2사' : vOuts || meta.outs)}</span><span class="tag">${runners.length === 3 ? '만루' : runners.length ? '주자 ' + runners.map((r) => r[0]).join('·') + '루' : '주자 없음'}</span><span class="tag">우타자</span><span class="tag">${esc(meta.hit)}</span>${meta.freeze && sc.variant !== 'in' ? '<span class="tag fz">주자 묶기</span>' : ''}`;
    let sw = '';
    if (meta.family) {
      const fam = CATALOG.filter((c) => c.family === meta.family);
      sw += `<div class="seg" id="famSeg" role="group" aria-label="타구 방향 비교">${fam.map((c) => `<button data-id="${c.id}" aria-pressed="${c.id === id}">${BTM.dirKo[c.dir]}</button>`).join('')}</div>`;
    }
    if (meta.two) sw += `<div class="seg" id="outSeg" role="group" aria-label="아웃 카운트">${[[0, '무사·1사'], [1, '2사']].map(([k, l]) => `<button data-o="${k}" aria-pressed="${!!k === sc.two}">${l}</button>`).join('')}</div>`;
    if (meta.variants) sw += `<div class="seg" id="varSeg" role="group" aria-label="변형">${meta.variants.map(([k, l]) => `<button data-v="${k}" aria-pressed="${k === sc.variant}">${esc(l)}</button>`).join('')}</div>`;
    if (sc.backs && sc.backs.length) sw += `<div class="seg" role="group" aria-label="백업선"><button data-bk="1" aria-pressed="${st.bkOn}">백업선</button></div>`;
    $('switches').innerHTML = sw;
    $('shareBox').hidden = true;
    const scrub = $('scrub'); scrub.min = sc.T0; scrub.max = sc.T1;
    $('ticks').innerHTML = sc.beats.map((b, i) => `<button data-i="${i}" style="left:${(((b.t - sc.T0) / (sc.T1 - sc.T0)) * 100).toFixed(2)}%" aria-label="${esc(b.name)}"></button>`).join('');
    {
      const pos = (t) => (((t - sc.T0) / (sc.T1 - sc.T0)) * 100).toFixed(2) + '%';
      const m = sc.meta, pk = /견제/.test(m.hit || ''), stl = m.type === 'steal' && !pk;
      let mk = '';
      for (const x of sc.ball || []) {
        if (x.k === 'throw' && x.t0 >= 0) { mk += `<i class="th" data-t="${x.t0}" style="left:${pos(x.t0)}" title="송구">⚾</i><i class="ct" data-t="${x.t1}" style="left:${pos(x.t1)}" title="포구">🧤</i>`; }
      }
      const f = (sc.ball || []).find((x) => x.k === 'held' && x.t0 > 0.3 && !(sc.ball || []).some((y) => y.k === 'throw' && Math.abs(y.t1 - x.t0) < 0.02));
      if (f) mk += `<i class="ct" data-t="${f.t0}" style="left:${pos(f.t0)}" title="포구">🧤</i>`;
      if (sc.T0 < 0 && sc.T1 > 0 && !m.rule) mk += `<span style="left:${pos(0)}">${pk ? '견제' : stl ? '포수 포구' : '타격'}</span>`;
      $('marks').innerHTML = mk;
    }
    $('legend').innerHTML = Object.values(ROLE).map((r) => `<span><i style="border-color:${r.c}"></i>${r.name}</span>`).join('') + '<span><i style="border-color:#e0453a;background:#e0453a;border-radius:4px"></i>주자</span>' + '<span class="tlg">⚾ 송구 🧤 포구 (재생 막대)</span>';
    document.querySelector('#v-sc .chk').hidden = !!meta.rule; document.querySelector('#v-sc .note').hidden = !!meta.rule;
    $('ruleMore').innerHTML = meta.rule && window.BTM_RULE_TEXT ? window.BTM_RULE_TEXT(meta.rule) : '';
    $('checks').innerHTML = sc.lint.map(([ok, t]) => `<li><b style="color:${ok ? 'var(--green)' : '#d63b3b'}">${ok ? '✓' : '!'}</b>${esc(t)}</li>`).join('');
    if (meta.rule) { if (!st.ruleSlow) { st.prevSpeed = st.speed; st.ruleSlow = true; } st.speed = 0.5; } else if (st.ruleSlow) { st.speed = st.prevSpeed || 1; st.ruleSlow = false; }
    renderSegs(); renderWho(); renderBeats();
    st.mode = 'flow'; renderSegs();
    st.t = beat != null && sc.beats[beat] ? sc.beats[beat].t + 0.001 : sc.T0;
    st.camFix = null;
    stepCam(0, true); draw(); syncUI(true);
    requestAnimationFrame(() => { resize(); });
    if (beat == null) setTimeout(() => { if (st.sc === sc && !$('v-sc').hidden && !st.playing) play(); }, 500);
  }
  function hashFor(withBeat) {
    const sc = st.sc; let h = sc.meta.id;
    if (sc.meta.variants && sc.variant && sc.variant !== sc.meta.variants[0][0]) h += '-v' + sc.variant;
    if (sc.two) h += '-o2';
    if (st.me) h += '-p' + st.me;
    if (withBeat) h += '-b' + beatIndex(st.t);
    return h;
  }
  function renderSegs() {
    $('speed').innerHTML = [[0.25, '슬로'], [0.5, '0.5배'], [1, '1배']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${st.speed === v}">${l}</button>`).join('');
    $('mode').innerHTML = [['flow', '이어서'], ['step', '장면마다']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${st.mode === v}">${l}</button>`).join('');
    $('viewSeg').innerHTML = [['top', '위에서'], ['tv', '중계 시점'], ['mine', '내 포지션']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${st.view === v}">${l}</button>`).join('');
  }
  function renderWho() {
    $('who').innerHTML = `<button data-v="" aria-pressed="${!st.me}">전체</button>` + POS.map((k) => `<button data-v="${k}" aria-pressed="${st.me === k}" aria-label="${POS_KO[k]}">${k}</button>`).join('');
  }
  function renderBeats() {
    const sc = st.sc;
    $('beats').innerHTML = sc.beats.map((b, i) => {
      const ls = Object.entries(b.lines).map(([k, txt]) => {
        const r = ROLE[sc.roles[k]] || ROLE.hold; const cls = st.me ? (st.me === k ? 'me' : 'dim') : '';
        return `<li class="${cls}"><span class="pos" style="border-color:${r.c}">${k}</span><span>${esc(txt)}</span></li>`;
      }).join('');
      return `<li class="beat" data-i="${i}"><button data-i="${i}"><span class="t">${b.t < 0 ? (/견제/.test(st.sc.meta.hit || '') ? '견제 전' : '투구 전') : b.t.toFixed(1) + '초'}</span><h3>${esc(b.name)}</h3></button><div class="body"><p>${esc(b.body)}</p>${ls ? `<ul class="lines">${ls}</ul>` : ''}</div></li>`;
    }).join('');
    const m = $('mine');
    if (st.me) {
      const r = ROLE[sc.roles[st.me]] || ROLE.hold;
      m.hidden = false;
      m.innerHTML = `<h2>${st.me} ${POS_KO[st.me]} · ${r.name}</h2><ol>${(sc.tasks[st.me] || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
    } else m.hidden = true;
    lastBeat = -1; syncUI(true);
  }
  const beatIndex = (t) => { let i = 0; st.sc.beats.forEach((b, j) => { if (t >= b.t - 1e-6) i = j; }); return i; };
  let lastBeat = -1;
  function syncUI(force) {
    const sc = st.sc; if (!sc) return;
    const bi = beatIndex(st.t);
    $('beatName').textContent = sc.beats[bi].name;
    const m = st.sc.meta, pk = /견제/.test(m.hit || ''), stl = m.type === 'steal' && !pk;
    $('clock').textContent = st.t < 0 ? (pk ? '견제 전' : '투구 전') : `${pk ? '견제 후' : stl ? '포구 후' : '타구 후'} ${st.t.toFixed(1)}초`;
    $('scrub').value = st.t;
    const ended = st.t >= sc.T1 - 1e-3;
    $('play').innerHTML = st.playing ? ICON.pause : ended ? ICON.again : ICON.play;
    $('play').setAttribute('aria-label', st.playing ? '일시정지' : ended ? '처음부터' : '재생');
    const msg = $('msg');
    if (st.view === 'mine' && !st.me) { msg.hidden = false; msg.textContent = '아래에서 포지션을 고르면 그 선수 시점으로 보여 드려요'; }
    else if (!st.playing && st.mode === 'step' && st.pauseAtBeat === bi && bi < sc.beats.length - 1) { msg.hidden = false; msg.textContent = '다음 플레이를 예상해 보고 ▶를 누르세요'; }
    else msg.hidden = true;
    if (bi !== lastBeat || force) {
      document.querySelectorAll('#beats .beat').forEach((el, i) => { el.classList.toggle('now', i === bi); el.classList.toggle('past', i < bi); });
      document.querySelectorAll('#ticks button').forEach((el, i) => el.classList.toggle('done', i <= bi));
      lastBeat = bi;
    }
  }

  // ---------- ⑤ 장면 끝: 다음 장면 제안 ----------
  const seenGet = () => { try { return JSON.parse(localStorage.getItem('btm_seen')) || {}; } catch (e) { return {}; } };
  function closeEnd() { const c = $('endCard'); if (c) c.remove(); }
  function endCard() {
    const sc = st.sc; if (!sc || st.playing || st.t < sc.T1 - 0.01 || document.body.classList.contains('quizzing') || $('v-sc').hidden) return;
    const meta = sc.meta, vTok = (m, v) => (m.variants && v && v !== m.variants[0][0] ? '-v' + v : '');
    const base = meta.id + vTok(meta, sc.variant) + (sc.two ? '-o2' : '');
    const seen = seenGet(); seen[base] = 1; try { localStorage.setItem('btm_seen', JSON.stringify(seen)); } catch (e) {}
    const wasSeen = (id) => Object.keys(seen).some((k) => k === id || k.startsWith(id + '-'));
    const items = [];
    if (meta.family) {
      const fam = CATALOG.filter((c) => c.family === meta.family), i = fam.findIndex((c) => c.id === meta.id);
      const order = fam.slice(i + 1).concat(fam.slice(0, i)), nx = order.find((c) => !wasSeen(c.id)) || order[0];
      if (nx) items.push({ ic: '↔', h: '같은 상황, 다른 방향', s: short(nx.title), go: nx.id + (sc.two && nx.two ? '-o2' : '') });
    }
    if (meta.variants && meta.variants.length > 1) {
      const i = meta.variants.findIndex((x) => x[0] === sc.variant), nx = meta.variants[(i + 1) % meta.variants.length];
      items.push({ ic: '⇄', h: meta.rule ? '다른 경우도 보기' : '변형 보기', s: nx[1], go: meta.id + vTok(meta, nx[0]) + (sc.two ? '-o2' : '') });
    } else if (meta.two) items.push({ ic: '⇄', h: '아웃카운트 바꿔 보기', s: sc.two ? '무사·1사' : '2사', go: meta.id + (sc.two ? '' : '-o2') });
    if (meta.rule) {
      const RS = window.__BTMRULES || [], i = RS.indexOf(meta.rule), nx = RS[i + 1];
      if (nx) items.push({ ic: '→', h: '다음 규칙', s: nx.t, go: 'rl-' + nx.id });
    } else {
      const i = CATALOG.findIndex((c) => c.id === meta.id), order = CATALOG.slice(i + 1).concat(CATALOG.slice(0, i));
      const nx = order.find((c) => c.family !== meta.family && !wasSeen(c.id)) || order.find((c) => c.family !== meta.family || !meta.family);
      if (nx) items.push({ ic: '→', h: wasSeen(nx.id) ? '다음 장면' : '다음 장면 (아직 안 봄)', s: nx.title, go: nx.id });
    }
    closeEnd();
    const d = document.createElement('div'); d.className = 'endcard'; d.id = 'endCard';
    d.innerHTML = `<div class="ec-h"><b>다음으로 볼 장면</b><button class="ec-x" aria-label="닫기">✕</button></div>${items.map((x) => `<button class="ec-go" data-go="${esc(x.go)}"><i>${x.ic}</i><span><b>${esc(x.h)}</b><small>${esc(x.s)}</small></span></button>`).join('')}<button class="ec-re">↺ 다시 보기</button>`;
    d.onclick = (e) => {
      e.stopPropagation();
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ec-x')) closeEnd();
      else if (b.classList.contains('ec-re')) { closeEnd(); seek(st.sc.T0, true); play(); }
      else if (b.dataset.go) { closeEnd(); const me = st.me ? '-p' + st.me : ''; location.hash = b.dataset.go + me; }
    };
    $('fig').appendChild(d);
  }

  // ---------- 재생 ----------
  let prev = 0, raf = 0;
  function loop(now) {
    if (!st.playing) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const before = beatIndex(st.t);
    st.t += dt * st.speed;
    const after = beatIndex(st.t);
    if (st.mode === 'step' && after > before) { st.t = st.sc.beats[after].t; st.playing = false; st.pauseAtBeat = after; }
    if (st.t >= st.sc.T1) { st.t = st.sc.T1; st.playing = false; setTimeout(endCard, 350); }
    stepCam(dt); draw(); syncUI();
    if (st.playing) raf = requestAnimationFrame(loop);
  }
  function play() { closeEnd(); if (st.t >= st.sc.T1 - 1e-3) seek(st.sc.T0, true); st.pauseAtBeat = -1; st.playing = true; prev = performance.now(); raf = requestAnimationFrame(loop); syncUI(); }
  function stop() { st.playing = false; cancelAnimationFrame(raf); }
  function pause() { stop(); syncUI(); }
  function seek(t, snap) { if (t < st.sc.T1 - 0.05) closeEnd(); st.t = Math.max(st.sc.T0, Math.min(st.sc.T1, t)); st.pauseAtBeat = -1; stepCam(0, snap); draw(); syncUI(); }
  $('play').onclick = () => (st.playing ? pause() : play());
  fig.onclick = () => (st.playing ? pause() : play());
  $('scrub').oninput = () => { pause(); seek(+$('scrub').value, true); };
  $('restart').onclick = () => { seek(st.sc.T0, true); play(); };
  // 재생 막대: 마우스·손가락으로 직접 잡아 끌기 (눈금 버튼은 그대로 클릭)
  {
    const tl = document.querySelector('.tl'), sb = $('scrub');
    let drag = false;
    const at = (e) => { const r = sb.getBoundingClientRect(), pad = 10; const u = Math.min(1, Math.max(0, (e.clientX - r.left - pad) / (r.width - pad * 2))); seek(st.sc.T0 + u * (st.sc.T1 - st.sc.T0), true); };
    tl.addEventListener('pointerdown', (e) => { if (e.target.closest('#ticks button')) return; const mkEl = e.target.closest('#marks [data-t]'); if (mkEl) { pause(); seek(+mkEl.dataset.t + 0.001, true); e.preventDefault(); return; } drag = true; pause(); try { tl.setPointerCapture(e.pointerId); } catch (x) {} at(e); e.preventDefault(); });
    tl.addEventListener('pointermove', (e) => { if (drag) at(e); });
    const end = () => { drag = false; };
    tl.addEventListener('pointerup', end); tl.addEventListener('pointercancel', end);
  }
  $('prev').onclick = () => { pause(); const i = beatIndex(st.t - 0.05); const b = st.sc.beats[Math.abs(st.t - st.sc.beats[i].t) < 0.05 && i > 0 ? i - 1 : i]; seek(b.t + 0.001, true); };
  $('next').onclick = () => { pause(); const i = beatIndex(st.t); const b = st.sc.beats[Math.min(st.sc.beats.length - 1, i + 1)]; seek(b.t + 0.001, true); };
  $('ticks').onclick = (e) => { const b = e.target.closest('button'); if (b) { pause(); seek(st.sc.beats[+b.dataset.i].t + 0.001, true); } };
  $('beats').onclick = (e) => { const b = e.target.closest('button'); if (b) { pause(); seek(st.sc.beats[+b.dataset.i].t + 0.001, true); } };
  $('speed').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st.speed = +b.dataset.v; renderSegs(); };
  $('mode').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; renderSegs(); syncUI(); };
  $('viewSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st.view = b.dataset.v; st.camP = null; renderSegs(); stepCam(0, true); draw(); syncUI(); };
  $('who').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st.me = b.dataset.v || null; st.camP = null; st.lookDir = null; st.lookAng = null; renderWho(); renderBeats(); stepCam(0, !st.playing); draw(); history.replaceState(null, '', '#' + hashFor(false)); };
  $('switches').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.bk) { st.bkOn = !st.bkOn; try { localStorage.setItem('btm_bk', st.bkOn ? '1' : '0'); } catch (er) {} b.setAttribute('aria-pressed', st.bkOn); draw(); return; }
    const t = st.t, view = st.view;
    const sc = st.sc, me = st.me ? '-p' + st.me : '';
    const vTok = (meta, v) => (meta.variants && v && v !== meta.variants[0][0] ? '-v' + v : '');
    if (b.dataset.id) { const meta = CATALOG.find((c) => c.id === b.dataset.id); location.replace('#' + meta.id + vTok(meta, sc.variant) + (sc.two && meta.two ? '-o2' : '') + me); }
    else if (b.dataset.v) location.replace('#' + sc.meta.id + vTok(sc.meta, b.dataset.v) + (sc.two ? '-o2' : '') + me);
    else if (b.dataset.o) location.replace('#' + sc.meta.id + vTok(sc.meta, sc.variant) + (b.dataset.o === '1' ? '-o2' : '') + me);
    setTimeout(() => { st.view = view; renderSegs(); if (st.sc.meta.rule) { seek(st.sc.T0, true); play(); } else seek(Math.min(t, st.sc.T1), true); }, 0);
  };
  $('homeBtn').onclick = () => { closeEnd(); go(st.sc && st.sc.meta && st.sc.meta.rule ? 'rules' : 'home'); };
  $('share').onclick = async () => {
    const url = location.href.split('#')[0] + '#' + hashFor(true);
    try { await navigator.clipboard.writeText(url); toast('이 장면 링크를 복사했어요'); }
    catch (e) { $('shareBox').hidden = false; $('shareInput').value = url; $('shareInput').select(); }
  };
  $('shareClose').onclick = () => { $('shareBox').hidden = true; };
  function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), 1800); }
  document.addEventListener('keydown', (e) => {
    if ($('v-sc').hidden || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); st.playing ? pause() : play(); }
    if (e.code === 'ArrowRight') { pause(); seek(st.t + 0.2, true); }
    if (e.code === 'ArrowLeft') { pause(); seek(st.t - 0.2, true); }
  });

  // ---------- 카메라 ----------
  const INFIELD = ['P', 'C', '1B', '2B', '3B', 'SS'];
  function orthoTarget() {
    const sc = st.sc, key = sc.meta.id + sc.variant + (st.me || '') + W + 'x' + H;
    if (st.camFix && st.camFix.key === key) return st.camFix.cam;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); };
    let maxBall = 0;
    for (let t = sc.T0; t <= sc.T1; t += 0.2) maxBall = Math.max(maxBall, D([0, 0], ballAt(sc, t).p));
    const infieldPlay = maxBall < 45;
    for (let t = sc.T0; t <= sc.T1; t += 0.2) {
      for (const k of [...POS, ...Object.keys(sc.runners)]) {
        if (infieldPlay && ['LF', 'CF', 'RF'].includes(k) && k !== st.me) continue;
        add(posAt(sc.actors[k].w, t));
      }
      add(ballAt(sc, t).p);
    }
    if (infieldPlay) { x0 -= 16; x1 += 16; y0 -= 8; y1 += 24; } else { x0 -= 8; x1 += 8; y0 -= 6; y1 += 10; }
    if (sc.frame && !st.me) [x0, x1, y0, y1] = sc.frame;
    const mn = sc.frame && !st.me ? 20 : 60, w = Math.max(x1 - x0, mn), h = Math.max(y1 - y0, mn);
    const s = Math.min(W / w, (H - 56) / h);
    const cam = { type: 'ortho', cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s };
    st.camFix = { key, cam };
    return cam;
  }
  function perspTarget() {
    const sc = st.sc;
    if (st.view === 'tv' || !st.me) return { eye: [0, -17, 16], tgt: [0, 36, 0], F: Math.min(W * 0.8, H * 0.85) };
    const p = posAt(sc.actors[st.me].w, st.t);
    const ang = st.lookAng == null ? Math.atan2(...(() => { const d = wantLook(p); return [d[1], d[0]]; })()) : st.lookAng;
    const u = [Math.cos(ang), Math.sin(ang)];
    return { eye: [p[0] - u[0] * 9, p[1] - u[1] * 9, 8], tgt: [p[0] + u[0] * 22, p[1] + u[1] * 22, 0], F: W * 0.85 };
  }
  // 내 포지션 시점: 볼을 보다가, 공을 들고 곧 던질 때는 송구 방향, 공을 들고 있으면 내야 쪽을 봅니다.
  function wantLook(p) {
    const sc = st.sc, t = st.t;
    const lk = [...(sc.looks || []), ...(sc.gaze || [])].find((l) => l.who === st.me && t >= l.t0 && t < l.t1);
    if (lk) return BTM.unit(p, lk.at);
    const nx = sc.ball.find((s) => s.k === 'throw' && s.t0 >= t - 0.02 && s.t0 - t < 1.0 && D(s.a, p) < 6);
    if (nx) return BTM.unit(p, nx.b);
    const bp = ballAt(sc, t).p;
    if (D(p, bp) > 5) return BTM.unit(p, bp);
    return BTM.unit(p, [0, 20]);
  }
  function turnLook(dt, snap) {
    if (!st.me || st.view !== 'mine') return;
    const p = posAt(st.sc.actors[st.me].w, st.t), d = wantLook(p), want = Math.atan2(d[1], d[0]);
    if (st.lookAng == null || snap || reduce) { st.lookAng = want; return; }
    let diff = ((want - st.lookAng + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    if (Math.abs(diff) > 2.6 && diff < 0) diff += 2 * Math.PI; // 크게 돌 때는 송구 동작처럼 반시계 방향
    const fast = (st.sc.looks || []).some((l) => l.who === st.me && st.t >= l.t0 && st.t < l.t1);
    st.lookAng += Math.sign(diff) * Math.min(Math.abs(diff), dt * (fast ? 6 : 4.2));
  }
  function stepCam(dt, snap) {
    if (!W || !st.sc) return;
    turnLook(dt, snap);
    if (st.view === 'top' || (st.view === 'mine' && !st.me)) {
      st.camO = orthoTarget();
    } else {
      const tg = perspTarget();
      if (st.view === 'mine' && st.me) { st.camP = { type: 'persp', eye: tg.eye.slice(), tgt: tg.tgt.slice(), F: tg.F }; return; }
      if (!st.camP || snap || reduce) { st.camP = { type: 'persp', eye: tg.eye.slice(), tgt: tg.tgt.slice(), F: tg.F }; return; }
      const k = Math.min(1, dt * 3), c = st.camP;
      for (let i = 0; i < 3; i++) { c.eye[i] += (tg.eye[i] - c.eye[i]) * k; c.tgt[i] += (tg.tgt[i] - c.tgt[i]) * k; }
      c.F += (tg.F - c.F) * k;
    }
  }

  // ---------- 그리기 ----------
  function pulse(ev, who, t, kind, dur) { for (const e of ev) if (e.who === who && e.k === kind && t >= e.t && t < e.t + dur) return (t - e.t) / dur; return -1; }
  function draw() {
    const sc = st.sc; if (!W || !sc) return;
    if ((st.view === 'top' || (st.view === 'mine' && !st.me)) && !st.camO) stepCam(0, true);
    if (st.view !== 'top' && st.me && !st.camP) stepCam(0, true);
    if (st.view === 'tv' && !st.camP) stepCam(0, true);
    const usePersp = st.view === 'tv' || (st.view === 'mine' && st.me);
    const view = BTM.makeView(usePersp ? st.camP : st.camO, W, H, 40);
    st.lastView = view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    BTM.drawField(ctx, view);
    const t = st.t, reacted = t >= 0.3;
    const ball = ballAt(sc, t);
    const bs = view.P(ball.p[0], ball.p[1], ball.h);
    // 이동 경로
    if (reacted && !st.noTrails) {
      for (const k of POS) {
        const a = sc.actors[k], dim = st.me && st.me !== k, role = ROLE[sc.roles[k]] || ROLE.hold;
        const now = posAt(a.w, t), end = a.end()[1], start = a.w[0][1];
        ctx.strokeStyle = role.c; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.globalAlpha = dim ? 0.08 : 0.3; ctx.setLineDash([]);
        if (BTM.polyPath(ctx, view, [start, now], false)) ctx.stroke();
        if (D(now, end) > 0.8) {
          ctx.globalAlpha = dim ? 0.12 : 0.85; ctx.setLineDash([5, 6]);
          if (BTM.polyPath(ctx, view, [now, end], false)) ctx.stroke();
          ctx.setLineDash([]);
          const e = view.P(end[0], end[1]); if (e) { ctx.beginPath(); ctx.arc(e.x, e.y, 5, 0, 7); ctx.stroke(); }
        }
      }
      ctx.globalAlpha = 1;
    }
    // 백업선: 던지는 사람 → 베이스 → 백업 위치 (그 송구 구간 동안, 선수의 마지막 선은 계속)
    if (!st.noTrails && st.bkOn && sc.backs) {
      const lastT0 = {};
      for (const b of sc.backs) if (b.t0 <= t) lastT0[b.who] = Math.max(lastT0[b.who] ?? -99, b.t0);
      for (const b of sc.backs) {
        if (st.me && st.me !== b.who) continue;
        if (b.t0 > t || (t > b.t1 + 0.02 && b.t0 !== lastT0[b.who])) continue;
        const c = '64,140,255', al = b.lvl === 2 ? 0.45 : 0.95;
        ctx.save(); ctx.strokeStyle = `rgba(${c},${al})`; ctx.lineWidth = b.lvl === 2 ? 1.6 : 2.4; ctx.lineCap = 'round';
        ctx.setLineDash([7, 6]);
        if (BTM.polyPath(ctx, view, [b.a, b.b, b.to], false)) ctx.stroke();
        ctx.setLineDash([]); const e = view.P(b.to[0], b.to[1]);
        if (e) { ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, 7); ctx.stroke(); ctx.globalAlpha = al * 0.25; ctx.fillStyle = `rgb(${c})`; ctx.fill(); }
        ctx.restore();
      }
    }
    // 중계 라인
    for (const r of st.noTrails ? [] : sc.checks?.relays || []) {
      if (t < r.t - 1.8 || t > r.t + 1.6) continue;
      ctx.save(); ctx.strokeStyle = 'rgba(244,194,43,.8)'; ctx.lineWidth = 2; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
      if (BTM.polyPath(ctx, view, [r.a, r.b], false)) ctx.stroke(); ctx.restore();
    }
    for (const z of sc.zones || []) {
      ctx.save(); ctx.fillStyle = z.c; ctx.strokeStyle = z.s || z.c; ctx.lineWidth = 1.5;
      if (BTM.polyPath(ctx, view, z.pts, true)) { ctx.fill(); ctx.stroke(); }
      if (z.label) { const cx = z.pts.reduce((s, p) => s + p[0], 0) / z.pts.length, cy = z.pts.reduce((s, p) => s + p[1], 0) / z.pts.length, q = view.P(cx, cy, 0); if (q) { ctx.font = '700 11px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(z.label, q.x, q.y + 4); } }
      ctx.restore();
    }
    { let pb = $('poseBox'); if (sc.pose && BTM.poseSVG) { if (!pb) { pb = document.createElement('div'); pb.id = 'poseBox'; pb.className = 'posebox'; $('fig').appendChild(pb); } pb.innerHTML = BTM.poseSVG(sc, t); pb.hidden = false; } else if (pb) pb.hidden = true; }
    for (const u of sc.umps || []) { const q = view.P(u[0], u[1], 0); if (!q) continue; ctx.save(); ctx.globalAlpha = st.me ? 0.5 : 0.9; ctx.fillStyle = '#26302a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q.x, q.y - (view.persp ? 8 : 0), 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '700 9px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('심', q.x, q.y - (view.persp ? 8 : 0) + 0.5); ctx.restore(); }
    // 사람들(먼 순서대로)
    const people = [];
    const fpos = POS.map((k) => posAt(sc.actors[k].w, t));
    for (const k of [...POS, ...Object.keys(sc.runners)]) {
      let p = posAt(sc.actors[k].w, t);
      if (sc.runners[k]) { // 주자가 수비수와 겹치면 바깥쪽으로 살짝 비켜 그립니다
        for (const f of fpos) { const d = D(p, f); if (d < 1.6) { const u = d > 0.05 ? BTM.unit(f, p) : [0.7, 0.7]; p = [f[0] + u[0] * 1.6, f[1] + u[1] * 1.6]; } }
      }
      const q = view.P(p[0], p[1], 0);
      if (q) people.push({ k, p, q });
    }
    people.sort((a, b) => b.q.z - a.q.z);
    for (const o of people) {
      const { k, q } = o;
      if (st.hide && st.hide.has(k)) continue;
      if (sc.runners[k]) { const ro = sc.runOut && sc.runOut[k] != null && t >= sc.runOut[k]; BTM.drawRunner(ctx, q.x, q.y - (view.persp ? 8 : 0), ro ? sc.runners[k] + ' 아웃' : sc.runners[k], ro ? 0.5 : st.me ? 0.6 : 1); continue; }
      const r = view.persp ? Math.max(9, Math.min(24, q.k * 0.8)) : 13;
      const pc = pulse(sc.events, k, t, 'catch', 0.3);
      const pt = pulse(sc.events, k, t, 'throw', 0.25);
      BTM.drawChip(ctx, {
        x: q.x, y: q.y - (view.persp ? r : 0), r, role: reacted ? (ROLE[sc.roles[k]] || ROLE.hold).c : '#ffffff', label: k,
        ...(() => { const gz = (sc.gaze || []).find((g) => g.who === k && t >= g.t0 && t < g.t1); const gq = gz && view.P(gz.at[0], gz.at[1], 0); return gq ? { lx: gq.x, ly: gq.y } : { lx: bs ? bs.x : q.x, ly: bs ? bs.y : q.y - 10 }; })(), alpha: st.me && st.me !== k ? 0.32 : 1,
        pop: (sc.ducks || []).some((d) => d.who === k && t >= d.t0 && t < d.t1 + 0.2) ? 1.65 : pc >= 0 ? 1 + 0.22 * Math.sin(pc * Math.PI) : 1, lean: pt >= 0, me: st.me === k
      });
    }
    BTM.drawBall(ctx, view, ball.held ? ball.p : ball.p, ball.h);
    // 콜 말풍선
    for (const s of sc.say) {
      if (st.noSay || (st.hide && s.who && st.hide.has(s.who))) continue;
      if (t < s.t0 || t > s.t1) continue; if (st.me && s.who && st.me !== s.who) continue;
      const p = s.at || posAt(sc.actors[s.who].w, t), q = view.P(p[0], p[1], 0); if (!q) continue;
      const r = view.persp ? Math.max(9, Math.min(24, q.k * 0.8)) : 13;
      const a = Math.min(1, (t - s.t0) * 5, (s.t1 - t) * 5);
      BTM.drawBubble(ctx, q.x, q.y - (view.persp ? r * 2 : r) - 20, s.text, a);
    }
  }

  // ---------- 시작 ----------
  document.fonts && document.fonts.ready.then(() => draw());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route); else setTimeout(route, 0);
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window && !/claude\.ai|claudeusercontent/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch (e) {}
  window.__BTM = { st, play, pause, seek: (t) => seek(t, true), draw, setView: (v) => { st.view = v; st.camP = null; renderSegs(); stepCam(0, true); draw(); } };
}
