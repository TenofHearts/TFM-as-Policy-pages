/* Interactive results tables, TFM backend toggles, and citation copy. */
(function () {
  'use strict';

  const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
  const fmtDec = (n, d = 1) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtSigned = (n, d = 0) => {
    const sign = n > 0 ? '+' : n < 0 ? '−' : '';
    const abs = Math.abs(n);
    return sign + (d > 0 ? fmtDec(abs, d) : fmtInt(abs));
  };
  const deltaClass = (v) => (v > 0 ? 'delta-pos' : v < 0 ? 'delta-neg' : 'delta-zero');

  // =========================================================================
  // 1. META-WORLD DATA (Table 1 & Table A2)
  // =========================================================================
  const metaWorldSummary = {
    tabpfn: {
      label: 'TabPFN-3.5',
      allSuccess: 2037, allTotal: 2500, allPct: 81.48,
      tasks: 23, demoSuccess: 687, demoTotal: 1150, demoPct: 59.74,
      afterSuccess: 755, afterTotal: 1150, afterPct: 65.65, gainPp: 5.91,
      improved: 13, declined: 6, unchanged: 4, median: '+3', range: '−44 to +31',
    },
    tabicl: {
      label: 'TabICLv2',
      allSuccess: 1967, allTotal: 2500, allPct: 78.68,
      tasks: 25, demoSuccess: 717, demoTotal: 1250, demoPct: 57.36,
      afterSuccess: 770, afterTotal: 1250, afterPct: 61.60, gainPp: 4.24,
      improved: 12, declined: 9, unchanged: 4, median: '0', range: '−26 to +25',
    },
  };

  const metaWorldTasks = {
    tabpfn: [
      ['Assembly', 0, 0], ['Basketball', 0, 0], ['Box-close', 31, 29],
      ['Button-press-topdown', 27, 40], ['Button-press-wall', 47, 47], ['Coffee-pull', 49, 5],
      ['Coffee-push', 48, 47], ['Disassemble', 47, 46], ['Door-open', 36, 47],
      ['Drawer-close', 48, 42], ['Handle-pull', 48, 50], ['Handle-pull-side', 47, 50],
      ['Lever-pull', 40, 45], ['Peg-insert-side', 1, 9], ['Peg-unplug-side', 29, 33],
      ['Pick-out-of-hole', 17, 12], ['Pick-place', 42, 50], ['Pick-place-wall', 7, 30],
      ['Push', 30, 33], ['Push-back', 32, 44], ['Shelf-place', 1, 32],
      ['Soccer', 30, 30], ['Stick-pull', 30, 34],
    ],
    tabicl: [
      ['Assembly', 0, 19], ['Basketball', 25, 23], ['Bin-picking', 33, 46],
      ['Box-close', 30, 33], ['Button-press-wall', 47, 44], ['Coffee-pull', 0, 0],
      ['Coffee-push', 43, 41], ['Disassemble', 20, 3], ['Faucet-open', 37, 40],
      ['Hammer', 49, 49], ['Hand-insert', 47, 47], ['Handle-pull', 0, 25],
      ['Handle-pull-side', 49, 41], ['Lever-pull', 37, 38], ['Peg-insert-side', 0, 0],
      ['Peg-unplug-side', 24, 39], ['Pick-out-of-hole', 11, 23], ['Pick-place', 48, 39],
      ['Pick-place-wall', 10, 31], ['Push', 34, 32], ['Push-back', 32, 34],
      ['Shelf-place', 34, 8], ['Soccer', 16, 27], ['Stick-pull', 46, 49],
      ['Sweep-into', 45, 39],
    ],
  };

  let mwBackend = 'tabpfn';
  let mwFilter = 'all';
  let mwQuery = '';

  function matchOutcome(delta, filter) {
    if (filter === 'improved') return delta > 0;
    if (filter === 'declined') return delta < 0;
    if (filter === 'unchanged') return delta === 0;
    return true;
  }

  function renderMetaWorldPanel(key, filter, query) {
    const rows = metaWorldTasks[key].filter(([name, d, a]) => {
      const delta = a - d;
      if (!matchOutcome(delta, filter)) return false;
      if (query && !name.toLowerCase().includes(query)) return false;
      return true;
    });
    const meta = metaWorldSummary[key];
    const body = rows.length
      ? rows.map(([name, d, a]) => {
          const delta = a - d;
          return `<tr><td>${name}</td><td>${d}/50</td><td>${a}/50</td><td class="${deltaClass(delta)}">${fmtSigned(delta)}</td></tr>`;
        }).join('')
      : `<tr><td colspan="4" class="muted-cell">No matching tasks.</td></tr>`;
    const totalRow = (filter === 'all' && !query)
      ? `<tr class="summary-row"><td>Total (${meta.tasks} tasks)</td><td>${meta.demoSuccess}/${meta.demoTotal}</td><td>${meta.afterSuccess}/${meta.afterTotal}</td><td class="delta-pos">${fmtSigned(meta.afterSuccess - meta.demoSuccess)}</td></tr>`
      : '';
    return `<div class="table-scroll">
      <table>
        <caption>${meta.label} imperfect-acquisition subset (${meta.tasks} tasks): ${meta.improved} improved, ${meta.declined} declined, ${meta.unchanged} unchanged.</caption>
        <thead><tr><th>Task</th><th>Demo</th><th>After 5 ep.</th><th>Δ</th></tr></thead>
        <tbody>${body}${totalRow}</tbody>
      </table>
    </div>`;
  }

  function renderMetaWorld() {
    const kpiEl = document.querySelector('#mw-kpi-container');
    const sumEl = document.querySelector('#mw-summary-wrap');
    const perTaskEl = document.querySelector('#mw-per-task-container');
    const noteEl = document.querySelector('#mw-note');

    if (mwBackend === 'both') {
      const p = metaWorldSummary.tabpfn;
      const t = metaWorldSummary.tabicl;
      kpiEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">TabPFN-3.5 (50 tasks)</span><span class="kpi-value">${p.allPct.toFixed(2)}%</span><span class="kpi-sub">${fmtInt(p.allSuccess)} / 2,500 demo successes</span></div>
        <div class="kpi-card"><span class="kpi-label">TabPFN-3.5 Adaptation</span><span class="kpi-value delta-pos">+${p.gainPp.toFixed(2)} pp</span><span class="kpi-sub">${p.demoPct.toFixed(2)}% → ${p.afterPct.toFixed(2)}% (${p.tasks} tasks)</span></div>
        <div class="kpi-card"><span class="kpi-label">TabICLv2 (50 tasks)</span><span class="kpi-value">${t.allPct.toFixed(2)}%</span><span class="kpi-sub">${fmtInt(t.allSuccess)} / 2,500 demo successes</span></div>
        <div class="kpi-card"><span class="kpi-label">TabICLv2 Adaptation</span><span class="kpi-value delta-pos">+${t.gainPp.toFixed(2)} pp</span><span class="kpi-sub">${t.demoPct.toFixed(2)}% → ${t.afterPct.toFixed(2)}% (${t.tasks} tasks)</span></div>`;
      sumEl.innerHTML = `<table>
        <caption>Table 1. Meta-World success before and after 5 adaptation episodes. Adaptation columns cover each model's own tasks below 50/50 at acquisition.</caption>
        <thead>
          <tr><th>Model</th><th>All 50 tasks (demo)</th><th>Subset tasks</th><th>Subset demo</th><th>After 5 ep.</th><th>Gain</th></tr>
        </thead>
        <tbody>
          <tr><td>TabPFN-3.5</td><td>2,037/2,500 (81.48%)</td><td>23</td><td>687/1,150 (59.74%)</td><td>755/1,150 (65.65%)</td><td class="delta-pos">+5.91 pp</td></tr>
          <tr><td>TabICLv2</td><td>1,967/2,500 (78.68%)</td><td>25</td><td>717/1,250 (57.36%)</td><td>770/1,250 (61.60%)</td><td class="delta-pos">+4.24 pp</td></tr>
        </tbody>
      </table>`;
      perTaskEl.innerHTML = `<div class="dual-panels">${renderMetaWorldPanel('tabpfn', mwFilter, mwQuery)}${renderMetaWorldPanel('tabicl', mwFilter, mwQuery)}</div>`;
      noteEl.innerHTML = '<strong>Aggregate gains with per-task variance.</strong> Both frozen models improve aggregate success (+5.91 pp for TabPFN-3.5; +4.24 pp for TabICLv2), yet individual tasks can diverge sharply—for instance, Shelf-place rises from 1 to 32 with TabPFN-3.5 while falling from 34 to 8 with TabICLv2.';
    } else {
      const m = metaWorldSummary[mwBackend];
      const deltaSucc = m.afterSuccess - m.demoSuccess;
      kpiEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">All 50 Tasks (Demo)</span><span class="kpi-value">${m.allPct.toFixed(2)}%</span><span class="kpi-sub">${fmtInt(m.allSuccess)} / 2,500 successes (${50 - m.tasks} perfect)</span></div>
        <div class="kpi-card"><span class="kpi-label">Adaptation Subset</span><span class="kpi-value">${m.tasks} tasks</span><span class="kpi-sub">Demo: ${m.demoSuccess}/${m.demoTotal} (${m.demoPct.toFixed(2)}%)</span></div>
        <div class="kpi-card"><span class="kpi-label">After 5 Episodes</span><span class="kpi-value delta-pos">${m.afterPct.toFixed(2)}%</span><span class="kpi-sub">${m.afterSuccess}/${m.afterTotal} (+${m.gainPp.toFixed(2)} pp, +${deltaSucc})</span></div>
        <div class="kpi-card"><span class="kpi-label">Per-Task Outcomes</span><span class="kpi-value">${m.improved}↑ · ${m.declined}↓ · ${m.unchanged}=</span><span class="kpi-sub">Median ${m.median}, range ${m.range}</span></div>`;
      sumEl.innerHTML = `<table>
        <caption>Table 1 (${m.label}). Acquisition covers all 50 tasks; adaptation covers the ${m.tasks} tasks below 50/50 at acquisition on matched reset seeds.</caption>
        <thead>
          <tr><th>Model</th><th>All 50 tasks (demo)</th><th>Subset tasks</th><th>Subset demo</th><th>After 5 ep.</th><th>Gain</th></tr>
        </thead>
        <tbody>
          <tr class="highlight"><td>${m.label}</td><td>${fmtInt(m.allSuccess)}/2,500 (${m.allPct.toFixed(2)}%)</td><td>${m.tasks}</td><td>${m.demoSuccess}/${fmtInt(m.demoTotal)} (${m.demoPct.toFixed(2)}%)</td><td>${m.afterSuccess}/${fmtInt(m.afterTotal)} (${m.afterPct.toFixed(2)}%)</td><td class="delta-pos">+${m.gainPp.toFixed(2)} pp</td></tr>
        </tbody>
      </table>`;
      perTaskEl.innerHTML = renderMetaWorldPanel(mwBackend, mwFilter, mwQuery);
      noteEl.innerHTML = mwBackend === 'tabpfn'
        ? '<strong>TabPFN-3.5 adaptation.</strong> Achieves 50/50 on 27 tasks from demonstrations alone. On the remaining 23 tasks, five autonomous episodes add +68 successes (+5.91 pp), with standout gains on Shelf-place (+31) and Pick-place-wall (+23), alongside a sharp regression on Coffee-pull (−44).'
        : '<strong>TabICLv2 adaptation.</strong> Achieves 50/50 on 25 tasks from demonstrations alone. On the remaining 25 tasks, five autonomous episodes add +53 successes (+4.24 pp), with strong gains on Handle-pull (+25), Pick-place-wall (+21), and Assembly (+19), alongside regressions on Shelf-place (−26) and Disassemble (−17).';
    }
  }

  // =========================================================================
  // 2. ATARI 56-GAME DATA (Table A1)
  // [game, decisionCap, pfnDemo, pfnDemoSd, pfn10, pfn10Sd, iclDemo, iclDemoSd, icl10, icl10Sd]
  // =========================================================================
  const atari = [
    ['Alien', false, 953.0, 276.3, 860.0, 202.0, 333.0, 132.7, 767.0, 616.0],
    ['Amidar', false, 63.1, 47.5, 65.7, 8.1, 128.1, 30.5, 86.0, 28.2],
    ['Assault', false, 550.9, 137.1, 554.1, 140.0, 588.9, 174.9, 696.8, 123.9],
    ['Asterix', false, 805.0, 466.9, 600.0, 478.4, 795.0, 583.8, 695.0, 466.9],
    ['Asteroids', false, 1987.0, 774.1, 2092.0, 744.4, 1373.0, 317.4, 1441.0, 539.2],
    ['Atlantis', true, 437170.0, 263161.0, 420550.0, 281494.6, 316370.0, 299583.9, 440450.0, 254908.2],
    ['BankHeist', false, 1134.0, 11.7, 1135.0, 17.8, 1104.0, 15.1, 1117.0, 22.6],
    ['BattleZone', false, 4000.0, 3055.1, 3300.0, 2790.9, 5900.0, 4724.6, 8000.0, 5033.2],
    ['BeamRider', false, 751.2, 138.5, 657.6, 84.3, 698.0, 190.5, 764.8, 243.2],
    ['Berzerk', false, 504.0, 98.6, 654.0, 103.4, 545.0, 160.6, 570.0, 111.1],
    ['Bowling', true, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['Boxing', false, 89.0, 3.8, 86.5, 5.3, 89.7, 5.3, 84.1, 8.6],
    ['Breakout', true, 2.8, 2.1, 0.8, 0.6, 9.4, 8.9, 14.8, 12.1],
    ['Centipede', false, 2329.9, 821.4, 2812.8, 2196.7, 2868.9, 824.7, 1580.1, 699.5],
    ['ChopperCommand', false, 1230.0, 362.2, 780.0, 198.9, 3400.0, 1701.0, 1330.0, 817.9],
    ['CrazyClimber', false, 71680.0, 27196.2, 62540.0, 21983.0, 68530.0, 29073.7, 65520.0, 17648.0],
    ['Defender', true, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['DemonAttack', true, 46.0, 20.1, 46.0, 27.6, 103.5, 68.3, 228.5, 167.0],
    ['DoubleDunk', true, -1.0, 2.4, -1.2, 1.7, -1.6, 1.3, -2.4, 3.0],
    ['Enduro', false, 38.7, 10.5, 0.2, 0.6, 23.0, 10.5, 0.6, 1.9],
    ['FishingDerby', false, -82.6, 17.7, -76.6, 6.7, -81.6, 3.8, -93.8, 6.2],
    ['Freeway', false, 21.2, 1.5, 21.2, 1.5, 21.2, 1.5, 21.2, 1.5],
    ['Frostbite', true, 480.0, 481.8, 212.0, 19.3, 1239.0, 821.9, 993.0, 245.4],
    ['Gopher', true, 44.0, 8.4, 50.0, 10.5, 42.0, 6.3, 72.0, 43.4],
    ['Gravitar', false, 0.0, 0.0, 0.0, 0.0, 60.0, 51.6, 0.0, 0.0],
    ['Hero', false, 3135.0, 0.0, 3010.0, 0.0, 3100.0, 24.2, 2499.0, 1238.2],
    ['IceHockey', false, -17.0, 3.2, -8.4, 3.1, -18.4, 1.6, -28.0, 0.0],
    ['Jamesbond', false, 100.0, 33.3, 65.0, 24.2, 105.0, 28.4, 100.0, 0.0],
    ['Kangaroo', false, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['Krull', false, 2744.0, 1113.2, 656.0, 1640.4, 2540.0, 1082.9, 667.0, 1241.6],
    ['KungFuMaster', false, 6420.0, 3493.4, 6660.0, 1775.9, 5340.0, 2720.8, 2120.0, 595.9],
    ['MontezumaRevenge', false, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['MsPacman', false, 90.0, 0.0, 90.0, 0.0, 90.0, 0.0, 90.0, 0.0],
    ['NameThisGame', false, 1648.0, 686.3, 2353.0, 361.4, 1852.0, 796.7, 2591.0, 369.6],
    ['Phoenix', false, 272.0, 41.3, 310.0, 27.1, 250.0, 31.6, 248.0, 25.3],
    ['Pitfall', true, -326.0, 0.0, -326.0, 0.0, -326.0, 0.0, -326.0, 0.0],
    ['Pong', false, -20.6, 0.5, -20.9, 0.3, -20.5, 1.0, -20.4, 0.7],
    ['PrivateEye', false, 80.0, 42.2, 100.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['Qbert', false, 5457.5, 3873.6, 16372.5, 5723.7, 5740.0, 3517.5, 3995.0, 1114.8],
    ['Riverraid', false, 2670.0, 408.7, 2457.0, 135.7, 2801.0, 328.6, 2455.0, 178.2],
    ['RoadRunner', false, 930.0, 48.3, 930.0, 48.3, 930.0, 48.3, 930.0, 48.3],
    ['Robotank', false, 8.6, 2.7, 7.3, 3.9, 6.1, 2.2, 12.6, 5.5],
    ['Seaquest', false, 1816.0, 18.4, 1768.0, 81.8, 1792.0, 21.5, 1786.0, 21.2],
    ['Skiing', false, -8984.1, 15.0, -8984.1, 15.0, -8984.1, 15.0, -8984.1, 15.0],
    ['Solaris', true, 64.0, 98.3, 0.0, 0.0, 80.0, 150.8, 0.0, 0.0],
    ['SpaceInvaders', false, 511.0, 69.2, 465.5, 112.1, 494.5, 114.2, 357.0, 118.5],
    ['StarGunner', false, 6580.0, 3204.4, 5020.0, 2542.4, 3080.0, 2050.4, 3080.0, 1379.9],
    ['Tennis', false, -24.0, 0.0, -24.0, 0.0, -24.0, 0.0, -24.0, 0.0],
    ['TimePilot', false, 1470.0, 1394.5, 450.0, 52.7, 620.0, 63.2, 550.0, 52.7],
    ['Tutankham', true, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['UpNDown', true, 167509.0, 30757.3, 67645.0, 66056.5, 177886.0, 23613.1, 87796.0, 79612.2],
    ['Venture', false, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['VideoPinball', true, 220.4, 103.6, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ['WizardOfWor', false, 820.0, 887.9, 80.0, 168.7, 240.0, 69.9, 60.0, 51.6],
    ['YarsRevenge', true, 16259.0, 12635.3, 4858.7, 1765.1, 12019.5, 8304.2, 17145.0, 11619.2],
    ['Zaxxon', false, 0.0, 0.0, 120.0, 379.5, 0.0, 0.0, 0.0, 0.0],
  ];

  const atariHighlights = {
    tabpfn: ['Qbert', 'NameThisGame', 'Centipede', 'KungFuMaster', 'Berzerk', 'Asteroids'],
    tabicl: ['Atlantis', 'YarsRevenge', 'BattleZone', 'NameThisGame', 'Alien', 'DemonAttack'],
    both: ['Qbert', 'Atlantis', 'NameThisGame', 'BattleZone', 'YarsRevenge', 'Centipede'],
  };

  let atariBackend = 'tabpfn';
  let atariFilter = 'all';
  let atariQuery = '';

  const fmtMeanSd = (m, s) => `${fmtDec(m, 1)} ± ${fmtDec(s, 1)}`;

  function atariModelVals(r, key) {
    return key === 'tabpfn'
      ? { d: r[2], dsd: r[3], a: r[4], asd: r[5], delta: r[4] - r[2] }
      : { d: r[6], dsd: r[7], a: r[8], asd: r[9], delta: r[8] - r[6] };
  }

  function renderAtariTable(rows, captionText) {
    if (atariBackend === 'both') {
      const body = rows.length
        ? rows.map((r) => {
            const pD = r[4] - r[2];
            const iD = r[8] - r[6];
            return `<tr>
              <td>${r[0]}${r[1] ? '†' : ''}</td>
              <td>${fmtMeanSd(r[2], r[3])}</td>
              <td class="${deltaClass(pD)}">${fmtMeanSd(r[4], r[5])}</td>
              <td>${fmtMeanSd(r[6], r[7])}</td>
              <td class="${deltaClass(iD)}">${fmtMeanSd(r[8], r[9])}</td>
            </tr>`;
          }).join('')
        : `<tr><td colspan="5" class="muted-cell">No matching Atari games.</td></tr>`;
      return `<table>
        <caption>${captionText}</caption>
        <thead>
          <tr><th rowspan="2">Game</th><th colspan="2">TabPFN-3.5</th><th colspan="2">TabICLv2</th></tr>
          <tr><th>Demo-only</th><th>After 10 ep.</th><th>Demo-only</th><th>After 10 ep.</th></tr>
        </thead>
        <tbody>${body}</tbody>
      </table>`;
    } else {
      const label = atariBackend === 'tabpfn' ? 'TabPFN-3.5' : 'TabICLv2';
      const body = rows.length
        ? rows.map((r) => {
            const v = atariModelVals(r, atariBackend);
            return `<tr>
              <td>${r[0]}${r[1] ? '†' : ''}</td>
              <td>${fmtMeanSd(v.d, v.dsd)}</td>
              <td>${fmtMeanSd(v.a, v.asd)}</td>
              <td class="${deltaClass(v.delta)}">${fmtSigned(v.delta, 1)}</td>
            </tr>`;
          }).join('')
        : `<tr><td colspan="4" class="muted-cell">No matching Atari games.</td></tr>`;
      return `<table>
        <caption>${captionText}</caption>
        <thead>
          <tr><th>Game</th><th>${label} Demo-only</th><th>${label} After 10 ep.</th><th>Δ mean return</th></tr>
        </thead>
        <tbody>${body}</tbody>
      </table>`;
    }
  }

  function renderAtari() {
    const kpiEl = document.querySelector('#atari-kpi-container');
    const hiTitleEl = document.querySelector('#atari-highlight-title');
    const hiWrapEl = document.querySelector('#atari-highlight-wrap');
    const allWrapEl = document.querySelector('#atari-all-wrap');

    const pfnImp = atari.filter((r) => r[4] > r[2]).length;
    const pfnDec = atari.filter((r) => r[4] < r[2]).length;
    const pfnUnc = atari.filter((r) => r[4] === r[2]).length;
    const iclImp = atari.filter((r) => r[8] > r[6]).length;
    const iclDec = atari.filter((r) => r[8] < r[6]).length;
    const iclUnc = atari.filter((r) => r[8] === r[6]).length;

    if (atariBackend === 'tabpfn') {
      kpiEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">Games Evaluated</span><span class="kpi-value">56 games</span><span class="kpi-sub">10 matched seeds · 20k-step cap</span></div>
        <div class="kpi-card"><span class="kpi-label">After 10 Episodes</span><span class="kpi-value">${pfnImp}↑ · ${pfnDec}↓ · ${pfnUnc}=</span><span class="kpi-sub">Improved / declined / unchanged</span></div>
        <div class="kpi-card"><span class="kpi-label">vs. TabICLv2 Leads</span><span class="kpi-value">24 → 19</span><span class="kpi-sub">Demo-only leads vs. adapted leads</span></div>
        <div class="kpi-card"><span class="kpi-label">Largest Mean Gain</span><span class="kpi-value delta-pos">Qbert +10,915</span><span class="kpi-sub">5,457.5 → 16,372.5 (+200%)</span></div>`;
      hiTitleEl.textContent = 'Notable TabPFN-3.5 improvement cases';
    } else if (atariBackend === 'tabicl') {
      kpiEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">Games Evaluated</span><span class="kpi-value">56 games</span><span class="kpi-sub">10 matched seeds · 20k-step cap</span></div>
        <div class="kpi-card"><span class="kpi-label">After 10 Episodes</span><span class="kpi-value">${iclImp}↑ · ${iclDec}↓ · ${iclUnc}=</span><span class="kpi-sub">Improved / declined / unchanged</span></div>
        <div class="kpi-card"><span class="kpi-label">vs. TabPFN-3.5 Leads</span><span class="kpi-value">19 → 22</span><span class="kpi-sub">Demo-only leads vs. adapted leads</span></div>
        <div class="kpi-card"><span class="kpi-label">Largest Mean Gain</span><span class="kpi-value delta-pos">Atlantis +124k</span><span class="kpi-sub">316,370 → 440,450 (+39%)</span></div>`;
      hiTitleEl.textContent = 'Notable TabICLv2 improvement cases';
    } else {
      kpiEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">Improved Games</span><span class="kpi-value">15 each</span><span class="kpi-sub">6 shared gains · 17 shared declines</span></div>
        <div class="kpi-card"><span class="kpi-label">Direction Agreement</span><span class="kpi-value">35 / 56</span><span class="kpi-sub">Same direction (incl. 12 both unchanged)</span></div>
        <div class="kpi-card"><span class="kpi-label">Demo Head-to-Head</span><span class="kpi-value">24 / 19 / 13</span><span class="kpi-sub">TabPFN-3.5 / TabICLv2 / ties</span></div>
        <div class="kpi-card"><span class="kpi-label">Adapted Head-to-Head</span><span class="kpi-value">19 / 22 / 15</span><span class="kpi-sub">TabPFN-3.5 / TabICLv2 / ties</span></div>`;
      hiTitleEl.textContent = 'Selected head-to-head Atari comparisons';
    }

    const hiRows = atariHighlights[atariBackend].map((name) => atari.find((r) => r[0] === name));
    hiWrapEl.innerHTML = renderAtariTable(
      hiRows,
      'Mean raw return ± sample SD over ten matched evaluation seeds (51000–51009). † At least one episode reached the 20,000-decision cap.'
    );

    const filtered = atari.filter((r) => {
      if (atariQuery && !r[0].toLowerCase().includes(atariQuery)) return false;
      if (atariFilter === 'all') return true;
      if (atariBackend === 'both') {
        const d1 = r[4] - r[2];
        const d2 = r[8] - r[6];
        if (atariFilter === 'improved') return d1 > 0 || d2 > 0;
        if (atariFilter === 'declined') return d1 < 0 || d2 < 0;
        if (atariFilter === 'unchanged') return d1 === 0 && d2 === 0;
      } else {
        const d = atariModelVals(r, atariBackend).delta;
        return matchOutcome(d, atariFilter);
      }
      return true;
    });
    allWrapEl.innerHTML = renderAtariTable(
      filtered,
      `Table A1 (${filtered.length} of 56 games shown). Mean raw return ± sample SD across ten matched evaluation seeds. † Decision cap reached.`
    );
  }

  // =========================================================================
  // 3. DUAL-SYSTEM COLLABORATION (Table 2 — Pokémon, DoorKey, Catan)
  // =========================================================================
  const collaboration = [
    ['Pokémon', 'LLM-only', '9/10', 5.15, 21.6, 594776, 1357, 'llm'],
    ['Pokémon', 'AttnRes-only', '1/10', 0.53, 0, 0, 0, 'attnres'],
    ['Pokémon', 'TabPFN 3.5-only', '0/10', 0.33, 0, 0, 0, 'tabpfn'],
    ['Pokémon', 'LLM+AttnRes', '8/10', 4.26, 8.8, 53314, 4405, 'attnres-hybrid'],
    ['Pokémon', 'LLM+TabPFN 3.5', '8/10', 2.35, 8.8, 53410, 4503, 'tabpfn-hybrid'],
    ['DoorKey', 'LLM-only', '10/10', 10.53, 68.7, 361117, 1145, 'llm'],
    ['DoorKey', 'AttnRes-only', '0/10', 0.11, 0, 0, 0, 'attnres'],
    ['DoorKey', 'TabPFN 3.5-only', '0/10', 0.30, 0, 0, 0, 'tabpfn'],
    ['DoorKey', 'LLM+AttnRes', '10/10', 3.83, 12.3, 146499, 2173, 'attnres-hybrid'],
    ['DoorKey', 'LLM+TabPFN 3.5', '10/10', 1.66, 5.5, 68101, 1035, 'tabpfn-hybrid'],
    ['Catan', 'LLM-only', '10/10', 19.51, 56.6, 1891458, 6380, 'llm'],
    ['Catan', 'AttnRes-only', '1/10', 10.94, 0, 0, 0, 'attnres'],
    ['Catan', 'TabPFN 3.5-only', '1/10', 9.81, 0, 0, 0, 'tabpfn'],
    ['Catan', 'LLM+AttnRes', '10/10', 7.80, 26.9, 78234, 4928, 'attnres-hybrid'],
    ['Catan', 'LLM+TabPFN 3.5', '10/10', 7.42, 32.7, 96791, 6120, 'tabpfn-hybrid'],
  ];

  let collabBackend = 'tabpfn';

  function renderCollaboration() {
    const tbody = document.querySelector('#collaboration-rows');
    const kpiEl = document.querySelector('#collab-kpi-container');
    const noteEl = document.querySelector('#collab-note');

    const visible = collaboration.filter((r) => {
      if (collabBackend === 'all') return true;
      if (r[7] === 'llm') return true;
      return r[7] === collabBackend || r[7] === `${collabBackend}-hybrid`;
    });

    let lastTask = null;
    tbody.innerHTML = visible.map((r) => {
      const classes = [];
      if (lastTask !== null && r[0] !== lastTask) classes.push('group-start');
      if (r[7].endsWith('-hybrid')) classes.push('highlight');
      lastTask = r[0];
      return `<tr class="${classes.join(' ')}">
        <td>${r[0]}</td>
        <td>${r[1]}</td>
        <td>${r[2]}</td>
        <td>${r[3].toFixed(2)}</td>
        <td>${r[4] === 0 ? '0' : r[4].toFixed(1)}</td>
        <td>${fmtInt(r[5])}</td>
        <td>${fmtInt(r[6])}</td>
      </tr>`;
    }).join('');

    const tasks = ['Pokémon', 'DoorKey', 'Catan'];
    const targetTag = collabBackend === 'attnres' ? 'attnres-hybrid' : 'tabpfn-hybrid';
    const targetName = collabBackend === 'attnres' ? 'LLM+AttnRes' : 'LLM+TabPFN 3.5';

    if (collabBackend === 'all') {
      kpiEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">Pokémon (8/10 vs 9/10)</span><span class="kpi-value delta-pos">−91% input tokens</span><span class="kpi-sub">Calls: 21.6 → 8.8 · Time: 5.15 → 2.35 / 4.26 min</span></div>
        <div class="kpi-card"><span class="kpi-label">DoorKey (10/10 preserved)</span><span class="kpi-value delta-pos">−64% to −84% time</span><span class="kpi-sub">Calls: 68.7 → 5.5 (TabPFN) / 12.3 (AttnRes)</span></div>
        <div class="kpi-card"><span class="kpi-label">Catan (10/10 preserved)</span><span class="kpi-value delta-pos">−60% to −62% time</span><span class="kpi-sub">Input tokens: 1.89M → 78k–97k (−95%)</span></div>`;
      noteEl.innerHTML = '<strong>Complete Table 2 comparison.</strong> Both TFM backends preserve 10/10 success on DoorKey and Catan while cutting LLM calls, input tokens, and wall-clock time substantially. Pokémon exhibits a performance–cost trade-off (8/10 vs. 9/10 for LLM-only) with ~91% fewer input tokens.';
    } else {
      kpiEl.innerHTML = tasks.map((task) => {
        const llm = collaboration.find((r) => r[0] === task && r[7] === 'llm');
        const hyb = collaboration.find((r) => r[0] === task && r[7] === targetTag);
        const timeRed = Math.round((1 - hyb[3] / llm[3]) * 100);
        const tokRed = Math.round((1 - hyb[5] / llm[5]) * 100);
        return `<div class="kpi-card">
          <span class="kpi-label">${task} (${hyb[2]} vs ${llm[2]})</span>
          <span class="kpi-value delta-pos">−${timeRed}% time · −${tokRed}% tokens</span>
          <span class="kpi-sub">LLM calls: ${llm[4].toFixed(1)} → ${hyb[4].toFixed(1)} (${targetName})</span>
        </div>`;
      }).join('');
      noteEl.innerHTML = collabBackend === 'tabpfn'
        ? '<strong>LLM + TabPFN 3.5 vs. LLM-only.</strong> Preserves 10/10 success on DoorKey (84% faster, 5.5 vs. 68.7 calls) and Catan (62% faster, 95% fewer input tokens). On Pokémon, cuts wall-clock time from 5.15 to 2.35 min and input tokens by 91%, while winning 8/10 battles versus 9/10.'
        : '<strong>LLM + AttnRes vs. LLM-only.</strong> Preserves 10/10 success on DoorKey (64% faster, 12.3 vs. 68.7 calls) and Catan (60% faster, 96% fewer input tokens). On Pokémon, reduces calls from 21.6 to 8.8 and input tokens from 594,776 to 53,314, while winning 8/10 battles versus 9/10.';
    }
  }

  // =========================================================================
  // 4. EVENT BINDING & CITATION COPY
  // =========================================================================
  function bindToggleGroup(groupName, onChange) {
    const group = document.querySelector(`[data-toggle-group="${groupName}"]`);
    if (!group) return;
    const buttons = [...group.querySelectorAll('button[role="tab"]')];
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        onChange(btn.dataset.value);
      });
    });
  }

  bindToggleGroup('metaworld', (v) => { mwBackend = v; renderMetaWorld(); });
  bindToggleGroup('atari', (v) => { atariBackend = v; renderAtari(); });
  bindToggleGroup('collab', (v) => { collabBackend = v; renderCollaboration(); });

  document.querySelectorAll('[data-mw-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mw-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      mwFilter = btn.dataset.mwFilter;
      renderMetaWorld();
    });
  });
  const mwSearch = document.querySelector('#mw-search');
  if (mwSearch) mwSearch.addEventListener('input', (e) => { mwQuery = e.target.value.trim().toLowerCase(); renderMetaWorld(); });

  document.querySelectorAll('[data-atari-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-atari-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      atariFilter = btn.dataset.atariFilter;
      renderAtari();
    });
  });
  const atariSearch = document.querySelector('#atari-search');
  if (atariSearch) atariSearch.addEventListener('input', (e) => { atariQuery = e.target.value.trim().toLowerCase(); renderAtari(); });

  const copyBtn = document.querySelector('#copy-citation');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const citation = document.querySelector('#citation');
      const status = document.querySelector('#copy-status');
      try {
        await navigator.clipboard.writeText(citation.textContent);
        status.textContent = 'BibTeX copied to clipboard.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(citation);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Citation selected. Press Ctrl+C (or Cmd+C) to copy.';
      }
    });
  }

  // Initial render
  renderMetaWorld();
  renderAtari();
  renderCollaboration();
})();
