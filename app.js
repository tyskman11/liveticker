(() => {
  const TZ = 'Europe/Berlin';
  const $ = id => document.getElementById(id);
  const savedRefresh = (() => { try { return Number(localStorage.getItem('liveticker:refresh-ms')) || 45000; } catch { return 45000; } })();
  const state = { data: null, filter: 'all', apiMode: 'checking', refreshMs: [15000, 45000, 90000].includes(savedRefresh) ? savedRefresh : 45000, refreshTimer: null, loading: false };
  const loggedErrors = new Set();
  const SPORT = { hockey: 'Eishockey', football: 'Fußball', motorsport: 'Motorsport' };

  // Browser-Fehler bleiben für die Diagnose erhalten, auch wenn die Konsole geschlossen war.
  const LOG_KEY = 'liveticker:log';
  function log(level, message, meta) {
    const entry = { time: new Date().toISOString(), level, message, ...(meta ? { meta } : {}) };
    console[level === 'error' ? 'error' : 'log']('[Liveticker]', entry);
    try {
      const entries = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      entries.push(entry); localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-50)));
    } catch { /* lokaler Speicher ist optional */ }
  }
  window.LivetickerLog = { entries: () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; } }, clear: () => localStorage.removeItem(LOG_KEY) };
  window.addEventListener('error', e => log('error', 'Unbehandelter Browserfehler', { message: e.message, source: e.filename, line: e.lineno }));
  window.addEventListener('unhandledrejection', e => log('error', 'Unbehandelte Promise-Ablehnung', { error: String(e.reason) }));

  const fmtDay = d => new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: TZ }).format(d);
  const fmtTime = d => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(d);
  const fmtLong = d => new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: '2-digit', month: 'long', timeZone: TZ }).format(d);

  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  const PORTRAITS = {
    marquez: 'https://store.motogp.com/content/ws/all/99f040b9-4a23-4081-a264-e70fd6e7a359__800X1080.png?w=800'
  };
  // Bekannte Vereine und Länder, deren jeweilige Quelle kein Bild mitsendet.
  // Damit bleiben Karten auch während eines Quell- oder API-Fallbacks vollständig.
  const KNOWN_LOGOS = {
    'Straubing Tigers': 'https://www.straubing-tigers.de/wp-content/themes/straubing-tigers-theme/assets/img/logo.svg',
    'Augsburger Panther': 'https://www.straubing-tigers.de/wp-content/uploads/2021/07/logo-augsburger-panther.png',
    'Dresdner Eislöwen': 'https://assets.holema.de/core/image/GE4DQXZRGAYF6XZTGBTDMYJX',
    'EHC Freiburg': 'https://shop.ehcf.de/cdn/shop/files/kopf_ehc_freiburg_4c_weiss_c732ac38-a9e8-4c25-8055-0b1fc0039546_1420x1420.png?v=1717668211',
    'Krefeld Pinguine': 'https://krefeld-pinguine.de/wp-content/uploads/2022/10/krefeld-pinguine-yellow.svg',
    'Mountfield HK': 'https://www.mountfieldhk.cz/favicon/apple-touch-icon.png',
    'Banes Motor České Budějovice': 'https://www.hcmotor.cz/img/logo-var-1.svg',
    'Steinbach Black Wings Linz': 'https://www.blackwings.at/media/logo-black-wings-linz_png.png',
    // Der noch laufende ältere API-Prozess liefert hier vereinzelt keine Wappen.
    // Vollständige Zuordnung für alle derzeit darin vorkommenden DEL2-/DEL-Gegner.
    'Starbulls Rosenheim': 'https://assets.holema.de/core/image/G42TKMC7GEYDAX27MQZDEYTBHA',
    'Eisbären Regensburg': 'https://assets.holema.de/core/image/G4ZTCM27GEYDAX27MY3GKMBSGY',
    'EC Bad Nauheim': 'https://assets.holema.de/core/image/G4ZTAOC7GEYDAX27GRSTAOJWGY',
    'EC Kassel Huskies': 'https://assets.holema.de/core/image/G43DSMK7GEYDAX27GIZGEYZUMY',
    'Ravensburg Towerstars': 'https://assets.holema.de/core/image/G43TANS7GEYDAX27HA3GCZTDMM',
    'Lausitzer Füchse': 'https://assets.holema.de/core/image/G43DSNC7GEYDAX27GJQTIYLEMI',
    'Düsseldorfer EG': 'https://assets.holema.de/core/image/G43DSMS7GEYDAX27HEYTEMZYGA',
    'Blue Devils Weiden': 'https://assets.holema.de/core/image/GY3DINS7GEYDAX27ME4TENLFGQ',
    'EV Landshut': 'https://assets.holema.de/core/image/G42DOMS7GEYDAX27GFTDAMBZMU',
    'Bietigheim Steelers': 'https://assets.holema.de/core/image/G4ZTAOK7GEYDAX27GM4DCMRWGY',
    'Eispiraten Crimmitschau': 'https://assets.holema.de/core/image/G42DOMC7GEYDAX27MQ4GEMLGMY',
    'ECDC Memmingen Indians': 'https://assets.holema.de/core/image/HA2TSOC7GEYDAX27ME4TCNBVGA',
    'Kölner Haie': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/koelner-haie-logo.png',
    'EHC Red Bull München': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/ehc_red_bull_muenchen.png',
    'Pinguins Bremerhaven': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/Logo-FischtownPinguins.png',
    'ERC Ingolstadt': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/erc-ingolstadt.png',
    'Grizzlys Wolfsburg': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/grizzlys-wolfsburg.svg',
    'Löwen Frankfurt': 'https://www.straubing-tigers.de/wp-content/uploads/2022/07/loewenfrankfurt.png',
    'Adler Mannheim': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/logo-mannheim.png',
    'Iserlohn Roosters': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/roosters-logo.png',
    'Schwenninger Wild Wings': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/Schwenninger_Wild_Wings_Logo_2013.png',
    'Nürnberg Ice Tigers': 'https://www.straubing-tigers.de/wp-content/uploads/2021/02/nuernberg-ice-tigers.png',
    'Deutschland': FLAG('de'), 'JPN': FLAG('jp'), 'AUT': FLAG('at'), 'DEN': FLAG('dk'), 'LAT': FLAG('lv'), 'SVK': FLAG('sk'), 'SUI': FLAG('ch'), 'USA': FLAG('us'), 'Serbien': FLAG('rs'), 'Niederlande': FLAG('nl')
  };
  function FLAG(code) { return `https://flagcdn.com/w80/${code}.png`; }
  function badge(label) {
    const letters = String(label || '?').split(/[\s-]+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1d3152"/><path d="M0 0h64v6H0z" fill="#e94f37"/><text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="white">${letters}</text></svg>`);
  }
  function img(src, cls, label, special) {
    const fallback = badge(label);
    const actual = src || PORTRAITS[special] || KNOWN_LOGOS[label] || fallback;
    return `<img class="${cls || ''}" src="${esc(actual)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(fallback)}'">`;
  }
  const sideLogo = side => side?.logo || KNOWN_LOGOS[side?.name] || KNOWN_LOGOS[side?.short] || '';
  const teamLogo = team => team.logo || [team.live, team.next, ...(team.upcoming || []), team.last]
    .filter(Boolean).flatMap(g => [g.home, g.away]).find(s => s?.me)?.logo || KNOWN_LOGOS[team.name] || '';
  function standingText(s) {
    if (!s?.pos) return '';
    const label = s.label || 'Tabellenplatz';
    return `${label} <b>${s.pos}.${s.total ? ` / ${s.total}` : ''}</b> · ${s.points ?? 0} Pkt · ${s.games ?? 0} Spiele`;
  }

  function countdown(iso) {
    const ms = new Date(iso) - Date.now();
    if (ms <= 0) return 'Beginn steht bevor';
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d >= 2) return `in ${d} Tagen`;
    if (d === 1) return `in 1 Tag ${h % 24} Std.`;
    if (h >= 1) return `in ${h} Std. ${m % 60} Min.`;
    return `in ${m} Min.`;
  }

  // ---------- Ereignisse: Tore mit Vorlagen, Strafen ----------
  function eventsOf(g, newestFirst, limit) {
    const ev = [...(g.goals || []).map(o => ({ ...o, k: 'goal' })), ...(g.penalties || []).map(o => ({ ...o, k: 'pen' }))].sort((a, b) => (a.s || 0) - (b.s || 0));
    if (newestFirst) ev.reverse();
    return limit ? ev.slice(0, limit) : ev;
  }
  function eventRow(g, o) {
    const sd = g.kind ? '' : `<i class="sd">${esc(g[o.side]?.short || '')}</i>`;
    if (o.k === 'pen') return `<div class="ev pen ${o.side}"><span class="tm">${esc(o.time)}</span><span class="who">${sd}Strafe ${o.minutes ? o.minutes + ' Min. ' : ''}· ${esc(o.player)}<small>${esc(o.reason)}</small></span><span class="sc">⏱</span></div>`;
    return `<div class="ev goal ${o.side}"><span class="tm">${esc(o.time)}</span><span class="who">${sd}<b>${esc(o.player || 'Tor')}</b>${o.tag ? `<em>${esc(o.tag)}</em>` : ''}${o.assists?.length ? `<small>Vorlage: ${esc(o.assists.join(', '))}</small>` : ''}</span><span class="sc">${esc(o.score)}</span></div>`;
  }
  const eventsHtml = (g, limit) => eventsOf(g, true, limit).map(o => eventRow(g, o)).join('');

  // ---------- MotoGP ----------
  function motoBlock(g, live) {
    const r = g.rider;
    const pos = `<div class="pos">${r ? 'P' + r.pos : '–'}</div>`;
    if (live) {
      const gap = r ? (r.pit ? 'In der Box' : r.pos === 1 ? 'Führend' : r.gap ? '+' + esc(r.gap) : '') : '';
      return `<div class="moto">${pos}<div class="minfo"><b>${esc(g.session)}</b><span>${esc([g.period, g.clock].filter(Boolean).join(' · ') || 'läuft')}</span><span>${gap}${r?.lastLap ? ' · Letzte Runde ' + esc(r.lastLap) : ''}</span></div></div>`;
    }
    if (g.status === 'final') {
      const d = r ? (r.pos === 1 ? esc(r.time) : r.gap ? '+' + esc(r.gap) : esc(r.time)) : '';
      return `<div class="moto">${pos}<div class="minfo"><b>${esc(g.session)}</b><span>${esc(g.competition)}</span><span>${d}${r?.points ? ' · ' + r.points + ' Pkt' : ''}</span></div></div>`;
    }
    return `<div class="moto next"><div class="minfo"><b>${esc(g.session)}</b><span>${esc(g.competition)}</span></div></div>`;
  }

  function matchBlock(team, g, live) {
    if (g.kind === 'moto') return motoBlock(g, live);
    const mine = s => s.me ? ' me' : '';
    const hasScore = g.home.score != null && g.away.score != null;
    const mid = hasScore
      ? `<div class="score">${g.home.score}:${g.away.score}</div>${live ? `<div class="sub">${esc([g.period, g.clock].filter(Boolean).join(' · ') || 'LIVE')}</div>` : (g.note ? `<div class="sub" style="color:var(--mut)">${esc(g.note)}</div>` : '')}`
      : `<div class="vs">vs</div>`;
    return `<div class="match">
      <div class="side${mine(g.home)}">${img(sideLogo(g.home), '', g.home.short)}<span>${esc(g.home.name)}</span></div>
      <div class="mid">${mid}</div>
      <div class="side${mine(g.away)}">${img(sideLogo(g.away), '', g.away.short)}<span>${esc(g.away.name)}</span></div></div>`;
  }

  function lastLine(team) {
    const g = team.last;
    if (!g) return '<span class="last">Noch kein Spiel</span>';
    if (g.kind === 'moto') return `<span class="last">Letztes Rennen/Session <b>${g.rider ? 'P' + g.rider.pos : '–'}</b> · ${esc(g.session)} ${esc(g.competition)}</span>`;
    return `<span class="last">Zuletzt <b>${esc(g.home.short)} ${g.home.score ?? '–'}:${g.away.score ?? '–'} ${esc(g.away.short)}</b>${g.note ? ' ' + esc(g.note) : ''}</span>`;
  }

  const formChip = f => typeof f === 'number'
    ? `<i class="${f <= 3 ? 'W' : f <= 10 ? 'D' : 'L'}">${f}</i>`
    : `<i class="${f}">${f === 'W' ? 'S' : f === 'L' ? 'N' : 'U'}</i>`;

  function card(team) {
    const live = team.live;
    // Rückwärtskompatibel zur laufenden API: `upcoming[0]` ist dieselbe
    // Begegnung wie `next` und verhindert leere Karten bei älteren Snapshots.
    const g = live || team.next || team.upcoming?.[0] || null;
    let pill = '<span class="pill">KEIN TERMIN</span>', body = `<div class="empty">${team.sport === 'motorsport' ? 'Keine Session angesetzt.' : 'Kein Spiel angesetzt.'}</div>`;
    if (team.pending) { pill = '<span class="pill">QUELLE</span>'; body = '<div class="empty">Offizieller Spielplan wird gerade angebunden.</div>'; }
    else if (team.notice) { pill = '<span class="pill">VORGEMERKT</span>'; body = `<div class="empty">${esc(team.notice)}</div>`; }
    if (live) pill = '<span class="pill live">● LIVE</span>';
    else if (g) pill = `<span class="pill">${esc(fmtDay(new Date(g.start)))}</span>`;
    if (g) {
      body = matchBlock(team, g, !!live);
      if (live && (g.goals?.length || g.penalties?.length)) body += `<div class="mini">${eventsHtml(g, 2)}</div>`;
      const d = new Date(g.start);
      body += live
        ? `<div class="when"><span>${esc(g.competition)}</span><b>${esc(g.venue)}</b></div>`
        : `<div class="when"><b>${esc(fmtTime(d))} Uhr</b><span class="cd" data-cd="${esc(g.start)}">${countdown(g.start)}</span><span>${esc(g.kind ? g.venue : g.competition)}</span></div>`;
    }
    return `<button class="card${live ? ' is-live' : ''}" data-id="${team.id}" style="--c:${team.color};--c2:${team.color2};--c3:${team.color3}">
      <div class="ch">${img(teamLogo(team), 'logo', team.short, team.id)}<div><h3>${esc(team.name)}</h3><p>${esc(team.role || 'Team')} · ${esc(team.league)} · ${SPORT[team.sport] || ''}</p></div>${pill}</div>
      ${body}
      <div class="foot">${lastLine(team)}<div class="form" title="${team.sport === 'motorsport' ? 'Letzte Rennen' : 'Letzte Spiele'}">${team.form.map(formChip).join('')}</div></div>
      ${team.standing ? `<div class="stand">${standingText(team.standing)}</div>` : ''}
      ${team.pending ? `<div class="empty" style="margin-top:8px">Offizielle Quelle wird angebunden</div>` : ''}${team.error ? `<div class="empty" style="margin-top:8px">⚠ Daten gerade nicht erreichbar</div>` : team.stale ? `<div class="empty" style="margin-top:8px">⚠ Quelle gestört – letzter bekannter Stand</div>` : ''}
    </button>`;
  }

  function visible(t) {
    const f = state.filter;
    return f === 'all' || (f === 'live' && t.live) || t.sport === f;
  }

  function render() {
    const d = state.data; if (!d) return;
    const nextAt = t => t.live?.start || t.next?.start || t.upcoming?.[0]?.start || '9999-12-31T23:59:59Z';
    const teams = d.teams.slice().sort((a, b) => Number(!!b.live) - Number(!!a.live) || nextAt(a).localeCompare(nextAt(b)) || a.name.localeCompare(b.name, 'de'));
    const liveTeams = d.teams.filter(t => t.live);
    $('liveCount').textContent = liveTeams.length;
    $('grid').setAttribute('aria-busy', 'false');
    const banner = $('liveBanner');
    banner.hidden = !liveTeams.length;
    if (liveTeams.length) {
      banner.innerHTML = `<h3>● JETZT LIVE</h3><div class="banner-row">${liveTeams.map(t => {
        const g = t.live;
        if (g.kind === 'moto') return `<button class="chip" data-id="${t.id}">${img(t.logo)}<span class="sc">${g.rider ? 'P' + g.rider.pos : '–'}</span><small>${esc(t.short)} · ${esc(g.session)} · ${esc(g.competition)}</small></button>`;
        return `<button class="chip" data-id="${t.id}">${img(g.home.logo)}<span class="sc">${g.home.score ?? 0}:${g.away.score ?? 0}</span>${img(g.away.logo)}<small>${esc(g.home.short)} – ${esc(g.away.short)} · ${esc(g.period || 'LIVE')}</small></button>`;
      }).join('')}</div>`;
    }
    const shown = teams.filter(visible);
    $('grid').innerHTML = shown.length ? shown.map(card).join('') : '<div class="empty">Aktuell läuft kein Spiel.</div>';

    const ag = d.teams.flatMap(t => t.upcoming.slice(0, t.sport === 'motorsport' ? 2 : 4).map(g => ({ t, g }))).sort((a, b) => a.g.start.localeCompare(b.g.start)).slice(0, 8);
    $('agenda').innerHTML = ag.map(({ t, g }) => {
      const dt = new Date(g.start);
      const title = g.kind === 'moto' ? `${esc(t.short)} · ${esc(g.session)}` : `${esc(g.home.name)} – ${esc(g.away.name)}`;
      return `<button class="ag" data-id="${t.id}" style="--c:${t.color};--c2:${t.color2};--c3:${t.color3}">
        <div class="d"><b>${esc(new Intl.DateTimeFormat('de-DE', { day: '2-digit', timeZone: TZ }).format(dt))}</b><span>${esc(new Intl.DateTimeFormat('de-DE', { month: 'short', timeZone: TZ }).format(dt))}</span></div>
        <div class="t">${title}<small>${esc(fmtTime(dt))} Uhr · ${esc(g.competition)}</small></div></button>`;
    }).join('') || '<div class="empty">Keine Spiele angesetzt.</div>';
    $('upd').textContent = 'Stand ' + fmtTime(new Date(d.updated)) + ' Uhr';
    const mode = $('apiState');
    if (mode) { mode.textContent = state.apiMode === 'server' ? 'Python-API verbunden' : 'API-Verbindung gestört'; mode.className = 'api-state ' + (state.apiMode === 'server' ? 'ok' : 'fallback'); }
    const base = $('apiBase');
    if (base) { const root = location.pathname.replace(/[^/]*$/, ''); base.textContent = root + 'api/v1/'; }
    const refresh = $('refreshEvery'); if (refresh) refresh.value = String(state.refreshMs);
  }

  function openSheet(id) {
    const t = state.data?.teams.find(x => x.id === id); if (!t) return;
    const wasOpen = !!state.openId;
    if (!wasOpen) state.opener = document.activeElement;
    state.openId = id;
    const moto = t.sport === 'motorsport';
    const evs = g => eventsOf(g, false).map(o => eventRow(g, o)).join('') || '<div class="empty">Noch keine Tore oder Strafen.</div>';
    const when = x => esc(fmtDay(new Date(x.start))) + ' · ' + esc(fmtTime(new Date(x.start)));
    let h = `<button class="x" aria-label="Schließen">×</button><h3 id="sheetTitle">${esc(t.name)}</h3><p class="sheet-meta">${esc(t.role || 'Team')} · ${esc(t.league)}</p>`;
    if (t.standing) h += `<div class="when"><span>${esc(t.standing.label || 'Tabellenplatz')}</span><b>${t.standing.pos}.${t.standing.total ? ` / ${t.standing.total}` : ''} · ${t.standing.points ?? 0} Pkt · ${t.standing.games ?? 0} Spiele</b></div>`;
    if (t.live) {
      h += `<h4>Live · ${esc(t.live.competition)}</h4>${matchBlock(t, t.live, true)}`;
      if (!moto && t.live.home.sog != null) h += `<div class="when"><span>Schüsse</span><b>${t.live.home.sog} : ${t.live.away.sog}</b></div>`;
      h += moto
        ? `<h4>Top 8 live</h4>${t.live.grid.map(r => `<div class="ev ${r.me ? 'goal home' : ''}"><span class="tm">P${r.pos}</span><span class="who">${r.me ? '<b>' + esc(r.name) + '</b>' : esc(r.name)}<small>#${esc(r.number)}</small></span><span class="sc">${r.pos === 1 ? '' : '+' + esc(r.gap)}</span></div>`).join('')}`
        : `<h4>Tore &amp; Strafen</h4>${evs(t.live)}`;
    }
    if (t.last) {
      h += `<h4>${moto ? 'Zuletzt' : 'Letztes Spiel'} · ${esc(fmtLong(new Date(t.last.start)))}</h4>${matchBlock(t, t.last, false)}`;
      if (!moto) h += `<div style="margin-top:10px">${evs(t.last)}</div>`;
    }
    const archive = (t.history || []).filter(g => g.id !== t.last?.id);
    if (archive.length) h += `<h4>Spielarchiv</h4><div class="ups">${archive.map(g => `<div class="row"><span>${esc(fmtDay(new Date(g.start)))} · ${esc(g.home.short)} – ${esc(g.away.short)}</span><b>${g.home.score ?? '–'}:${g.away.score ?? '–'}</b></div>`).join('')}</div>`;
    if (t.upcoming.length) h += `<h4>${moto ? 'Nächste Sessions' : 'Nächste Spiele'}</h4><div class="ups">${t.upcoming.map(x => `<div class="row"><span>${moto ? esc(x.session) + ' · ' + esc(x.competition) : esc(x.home.short) + ' – ' + esc(x.away.short)}</span><span>${when(x)}</span></div>`).join('')}</div>`;
    $('sheet').innerHTML = h; $('sheet').hidden = false; $('sheetBg').hidden = false;
    document.body.style.overflow = 'hidden';
    if (!wasOpen) $('sheet').focus();
  }
  function closeSheet() { state.openId = null; $('sheet').hidden = true; $('sheetBg').hidden = true; document.body.style.overflow = ''; try { state.opener?.focus?.(); } catch { } state.opener = null; }

  document.addEventListener('click', e => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'toggle-api') { const panel = $('apiPanel'); panel.hidden = !panel.hidden; const button = e.target.closest('[data-action]'); button.setAttribute('aria-expanded', String(!panel.hidden)); return; }
    if (action === 'refresh-now') { load(true); return; }
    if (action === 'restart-api') {
      if (!confirm('Die Liveticker-API wird neu gestartet. Die Anzeige ist für wenige Sekunden nicht verfügbar. Jetzt fortfahren?')) return;
      const button = e.target.closest('[data-action]'); button.disabled = true; button.textContent = 'Neustart läuft …';
      const root = location.pathname.replace(/[^/]*$/, '');
      fetch(root + 'api/v1/admin/restart', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({confirm:'restart'}) })
        .then(r => { if (!r.ok) throw new Error('HTTP '+r.status); log('info','API-Neustart angefordert'); $('upd').textContent='API startet neu …'; setTimeout(() => { button.disabled=false; button.textContent='API neu starten'; load(true); }, 4500); })
        .catch(err => { log('error','API-Neustart fehlgeschlagen',{error:String(err)}); button.disabled=false; button.textContent='API neu starten'; $('upd').textContent='Neustart konnte nicht angefordert werden'; });
      return;
    }
    const f = e.target.closest('#filters button');
    if (f) { state.filter = f.dataset.f; document.querySelectorAll('#filters button').forEach(b => b.classList.toggle('on', b === f)); return render(); }
    if (e.target.closest('.x') || e.target === $('sheetBg')) return closeSheet();
    const c = e.target.closest('[data-id]'); if (c) openSheet(c.dataset.id);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  $('refreshEvery')?.addEventListener('change', e => {
    state.refreshMs = Number(e.target.value);
    try { localStorage.setItem('liveticker:refresh-ms', String(state.refreshMs)); } catch { }
    log('info', 'Aktualisierungsintervall geändert', { milliseconds: state.refreshMs });
    load(true);
  });

  function scheduleLoad() {
    clearTimeout(state.refreshTimer);
    // Direkt nach einem Serverstart kann der Hintergrund-Cache noch leer
    // sein. Dann zügig erneut anfragen statt 45 Sekunden lang leer zu bleiben.
    const delay = !state.data?.teams?.length ? 5000 : state.data.teams.some(t => t.live) ? 12000 : state.refreshMs;
    state.refreshTimer = setTimeout(load, delay);
  }
  async function load() {
    // Sichtbarkeitswechsel, der manuelle Knopf und der Timer dürfen niemals
    // zwei parallele Datenaufbauten auslösen.
    if (state.loading) return;
    clearTimeout(state.refreshTimer); state.loading = true;
    try {
      const root = location.pathname.replace(/[^/]*$/, '');
      const response = await fetch(root + 'api/v1/ticker', { signal: AbortSignal.timeout(12000), cache: 'no-store' });
      if (!response.ok) throw new Error('API antwortet mit HTTP ' + response.status);
      state.data = await response.json();
      state.apiMode = 'server';
      if (!Array.isArray(state.data?.teams)) throw new Error('Ungültige API-Antwort');
      for (const team of state.data.teams.filter(t => t.error)) {
        const signature = team.id + ':' + team.error;
        if (!loggedErrors.has(signature)) { loggedErrors.add(signature); log('error', 'Datenquelle nicht erreichbar', { team: team.id, error: team.error }); }
      }
      render();
      // Detailfenster live mitaktualisieren
      if (!$('sheet').hidden && state.openId) { const top = $('sheet').scrollTop; openSheet(state.openId); $('sheet').scrollTop = top; }
    } catch (apiError) {
      const apiSignature = 'api:' + String(apiError.message || apiError);
      if (!loggedErrors.has(apiSignature)) {
        loggedErrors.add(apiSignature);
        log('error', 'API-Abruf fehlgeschlagen; Direktabruf wird versucht', { error: String(apiError.message || apiError) });
      }
      state.apiMode = 'fallback';
      $('upd').textContent = state.data ? 'API-Verbindung gestört – zeige letzten Stand' : 'API-Verbindung gestört …';
    }
    finally { state.loading = false; scheduleLoad(); }
  }

  setInterval(() => {
    $('clock').textContent = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: TZ }).format(new Date());
    document.querySelectorAll('[data-cd]').forEach(el => { el.textContent = countdown(el.dataset.cd); });
  }, 1000);
  // Beim Zurückkehren in einen zuvor offenen Tab sofort nachladen, statt bis
  // zum nächsten 45-Sekunden-Takt einen alten Spielstand stehen zu lassen.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(true); });
  fetch(location.pathname.replace(/[^/]*$/, '') + 'api/v1/health', { cache: 'no-store' }).then(r => r.json()).then(h => { const f = $('ver'); if (f && h.version) f.textContent = 'v' + h.version; }).catch(() => {});
  load();
})();
