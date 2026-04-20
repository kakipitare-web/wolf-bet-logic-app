import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    let { home_team, away_team, match_id } = body;

    // Get team names from DB if not provided
    let matchLeague = null;
    if (match_id) {
      try {
        const m = await base44.asServiceRole.entities.Match.get(match_id);
        home_team = home_team || m.home_team;
        away_team = away_team || m.away_team;
        matchLeague = m.league;
      } catch (e) {}
    }

    if (!home_team || !away_team) {
      return Response.json({ error: 'Missing home_team or away_team' }, { status: 400 });
    }

    const apiKey = Deno.env.get('API_FOOTBALL_DATA_KEY');
    if (!apiKey) {
      return Response.json({ error: 'Missing API key' }, { status: 500 });
    }

    const API_BASE = 'https://api.football-data.org/v4';
    const headers = { 'X-Auth-Token': apiKey };

    console.log('[analyzeMatch] Starting for:', home_team, 'vs', away_team, 'league:', matchLeague);

    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // Map league name to competition code
    const leagueToCode = {
      'Premier League': 'PL', 'Champions League': 'CL', 'UEFA Champions League': 'CL',
      'La Liga': 'PD', 'Bundesliga': 'BL1', 'Serie A': 'SA', 'Ligue 1': 'FL1',
      'Eredivisie': 'DED', 'Primeira Liga': 'PPL', 'Série A': 'BSA', 'Championship': 'ELC',
      'Europa League': 'EL', 'UEFA Europa League': 'EL', 'Conference League': 'ECL'
    };

    // OPTIMIZATION: Only search in the match's league first, then fallback
    const priorityCode = matchLeague ? leagueToCode[matchLeague] : null;
    const allCompetitions = ['PL', 'CL', 'PD', 'BL1', 'SA', 'FL1', 'DED', 'PPL', 'BSA', 'ELC', 'EL'];

    // Build search order: priority league first, then others
    const competitions = [];
    if (priorityCode) {
      competitions.push(priorityCode);
    }
    for (const c of allCompetitions) {
      if (c !== priorityCode) competitions.push(c);
    }

    let homeTeamId = null, awayTeamId = null;
    let homeTeamData = null, awayTeamData = null;

    console.log('[analyzeMatch] Searching for teams, priority:', priorityCode);
    for (const code of competitions) {
      if (homeTeamId && awayTeamId) break;

      try {
        const teamsRes = await fetch(`${API_BASE}/competitions/${code}/teams`, { headers });

        if (teamsRes.status === 429) {
          console.log(`[analyzeMatch] Rate limited on ${code}, waiting 6s...`);
          await delay(6000);
          const retry = await fetch(`${API_BASE}/competitions/${code}/teams`, { headers });
          if (!retry.ok) continue;
          const { teams } = await retry.json();
          for (const team of teams) {
            const tn = team.name.toLowerCase();
            const sn = (team.shortName || '').toLowerCase();
            const ht = home_team.toLowerCase();
            const at = away_team.toLowerCase();
            if (!homeTeamId && (tn === ht || tn.includes(ht) || ht.includes(tn) || sn.includes(ht) || ht.includes(sn))) {
              homeTeamId = team.id; homeTeamData = team;
            }
            if (!awayTeamId && (tn === at || tn.includes(at) || at.includes(tn) || sn.includes(at) || at.includes(sn))) {
              awayTeamId = team.id; awayTeamData = team;
            }
          }
          continue;
        }

        if (!teamsRes.ok) continue;

        const { teams } = await teamsRes.json();

        for (const team of teams) {
          const tn = team.name.toLowerCase();
          const sn = (team.shortName || '').toLowerCase();
          const ht = home_team.toLowerCase();
          const at = away_team.toLowerCase();
          if (!homeTeamId && (tn === ht || tn.includes(ht) || ht.includes(tn) || sn.includes(ht) || ht.includes(sn))) {
            homeTeamId = team.id;
            homeTeamData = team;
            console.log(`[analyzeMatch] Found home: ${team.name} (${homeTeamId})`);
          }
          if (!awayTeamId && (tn === at || tn.includes(at) || at.includes(tn) || sn.includes(at) || at.includes(sn))) {
            awayTeamId = team.id;
            awayTeamData = team;
            console.log(`[analyzeMatch] Found away: ${team.name} (${awayTeamId})`);
          }
        }

        // Only delay if we need to keep searching
        if (!homeTeamId || !awayTeamId) await delay(350);
      } catch (error) {
        console.log(`[analyzeMatch] Error on ${code}:`, error.message);
        continue;
      }
    }

    if (!homeTeamId || !awayTeamId) {
      return Response.json({
        error: `Teams not found. Home: ${home_team} (${homeTeamId ? 'OK' : 'NOT FOUND'}), Away: ${away_team} (${awayTeamId ? 'OK' : 'NOT FOUND'})`,
        partial: true
      }, { status: 400 });
    }

    // Fetch match history and squad data
    console.log('[analyzeMatch] Fetching match data...');
    let homeMatches = [], awayMatches = [];
    let homeTeamFull = homeTeamData || {}, awayTeamFull = awayTeamData || {};

    // Fetch all 4 requests with minimal delays
    try {
      const homeMatchesRes = await fetch(`${API_BASE}/teams/${homeTeamId}/matches?status=FINISHED&limit=10`, { headers });
      if (homeMatchesRes.ok) homeMatches = (await homeMatchesRes.json()).matches || [];
    } catch (e) {}
    await delay(350);

    try {
      const awayMatchesRes = await fetch(`${API_BASE}/teams/${awayTeamId}/matches?status=FINISHED&limit=10`, { headers });
      if (awayMatchesRes.ok) awayMatches = (await awayMatchesRes.json()).matches || [];
    } catch (e) {}
    await delay(350);

    try {
      const homeFullRes = await fetch(`${API_BASE}/teams/${homeTeamId}`, { headers });
      if (homeFullRes.ok) homeTeamFull = await homeFullRes.json();
    } catch (e) {}
    await delay(350);

    try {
      const awayFullRes = await fetch(`${API_BASE}/teams/${awayTeamId}`, { headers });
      if (awayFullRes.ok) awayTeamFull = await awayFullRes.json();
    } catch (e) {}

    console.log(`[analyzeMatch] Data loaded. Home matches: ${homeMatches.length}, Away matches: ${awayMatches.length}`);

    // ===== STEP 1: H2H =====
    const h2hMatches = homeMatches.filter(m =>
      (m.homeTeam.id === homeTeamId && m.awayTeam.id === awayTeamId) ||
      (m.homeTeam.id === awayTeamId && m.awayTeam.id === homeTeamId)
    );

    let step1_score = 4;
    let step1_data = { h2h_count: 0, h2h_avg_goals: null, over25_pct_in_h2h: null, btts_pct_in_h2h: null, pattern_notes: 'No H2H in last 10', recent_meetings: [] };

    if (h2hMatches.length >= 2) {
      const totalGoals = h2hMatches.reduce((s, m) => s + m.score.fullTime.home + m.score.fullTime.away, 0);
      const avgGoals = totalGoals / h2hMatches.length;
      const over25 = h2hMatches.filter(m => (m.score.fullTime.home + m.score.fullTime.away) > 2.5).length;
      const over25Pct = Math.round((over25 / h2hMatches.length) * 100);
      const btts = h2hMatches.filter(m => m.score.fullTime.home > 0 && m.score.fullTime.away > 0).length;
      const bttsPct = Math.round((btts / h2hMatches.length) * 100);

      if (over25Pct > 70) step1_score += 2;
      else if (over25Pct > 50) step1_score += 1;
      if (bttsPct > 60) step1_score += 1;
      step1_score = Math.min(step1_score, 10);

      step1_data = {
        h2h_count: h2hMatches.length,
        h2h_avg_goals: parseFloat(avgGoals.toFixed(2)),
        over25_pct_in_h2h: over25Pct,
        btts_pct_in_h2h: bttsPct,
        pattern_notes: over25Pct > 70 ? `Over 2.5 in ${over25}/${h2hMatches.length}` : bttsPct > 60 ? `BTTS in ${btts}/${h2hMatches.length}` : 'Mixed',
        recent_meetings: h2hMatches.slice(0, 3).map(m => `${m.homeTeam.name} ${m.score.fullTime.home}-${m.score.fullTime.away} ${m.awayTeam.name}`)
      };
    }

    // ===== STEP 2: Form =====
    function getFormStats(matches) {
      if (!matches || matches.length === 0) return { wdl: '—', wins: 0, draws: 0, losses: 0, avg_for: 0, avg_against: 0, over25_pct: 0, btts_pct: 0 };
      const last10 = matches.slice(0, 10);
      let w = 0, d = 0, l = 0, gf = 0, ga = 0;
      for (const m of last10) {
        const isHome = m.homeTeam.id === matches[0].homeTeam.id;
        const f = isHome ? m.score.fullTime.home : m.score.fullTime.away;
        const a = isHome ? m.score.fullTime.away : m.score.fullTime.home;
        gf += f; ga += a;
        if (f > a) w++; else if (f === a) d++; else l++;
      }
      const o25 = last10.filter(m => (m.score.fullTime.home + m.score.fullTime.away) > 2.5).length;
      const btts = last10.filter(m => m.score.fullTime.home > 0 && m.score.fullTime.away > 0).length;
      return {
        wdl: `${w}W-${d}D-${l}L`, wins: w, draws: d, losses: l,
        avg_for: parseFloat((gf / last10.length).toFixed(2)),
        avg_against: parseFloat((ga / last10.length).toFixed(2)),
        over25_pct: Math.round((o25 / last10.length) * 100),
        btts_pct: Math.round((btts / last10.length) * 100)
      };
    }

    const homeForm = getFormStats(homeMatches);
    const awayForm = getFormStats(awayMatches);

    let step2_score = 4;
    if (homeForm.wins >= 7) step2_score += 2;
    else if (homeForm.wins >= 5) step2_score += 1;
    if (homeForm.wins > awayForm.wins) step2_score += 1;
    if (h2hMatches.length > 0) {
      const recent = h2hMatches.slice(0, 3);
      const avg = recent.reduce((s, m) => s + m.score.fullTime.home + m.score.fullTime.away, 0) / recent.length;
      if (avg > 2.5) step2_score += 1;
    }
    step2_score = Math.min(step2_score, 10);

    const step2_data = {
      team_a_form_last_10: homeForm.wdl,
      home_avg_goals: homeForm.avg_for,
      away_avg_goals: awayForm.avg_for,
      team_b_form_last_10: awayForm.wdl
    };

    // ===== STEP 3: Squad =====
    const positions = ['Centre-Forward', 'Right Winger', 'Left Winger', 'Attacking Midfield', 'Second Striker', 'Offence'];
    const homeAttackers = (homeTeamFull.squad || []).filter(p => positions.includes(p.position)).slice(0, 8).map(p => ({ id: p.id, name: p.name, position: p.position }));
    const awayAttackers = (awayTeamFull.squad || []).filter(p => positions.includes(p.position)).slice(0, 8).map(p => ({ id: p.id, name: p.name, position: p.position }));

    let step3_score = 4;
    if (homeAttackers.length >= 6) step3_score += 2;
    else if (homeAttackers.length >= 4) step3_score += 1;
    step3_score = Math.min(step3_score, 10);

    const step3_data = {
      home_coach: homeTeamFull.coach?.name || 'Unknown',
      home_key_attackers: homeAttackers,
      away_coach: awayTeamFull.coach?.name || 'Unknown',
      away_key_attackers: awayAttackers,
      form_trend: 'stable',
      missing_players_home: [],
      missing_players_away: []
    };

    // ===== STEP 4: Statistics =====
    let step4_score = 4;
    if (homeForm.over25_pct > 60) step4_score += 1;
    if (homeForm.btts_pct > 60) step4_score += 1;
    if (awayForm.over25_pct > 60) step4_score += 1;
    if (homeAttackers.length >= 6 && awayAttackers.length >= 6) step4_score += 2;
    step4_score = Math.min(step4_score, 10);

    const step4_data = {
      goals_stats: {
        home_avg_for: homeForm.avg_for,
        home_avg_against: homeForm.avg_against,
        away_avg_for: awayForm.avg_for,
        away_avg_against: awayForm.avg_against,
        home_over25_pct: homeForm.over25_pct,
        home_btts_pct: homeForm.btts_pct,
        away_over25_pct: awayForm.over25_pct,
        away_btts_pct: awayForm.btts_pct
      },
      top_scorers_home: homeAttackers.slice(0, 5).map(a => a.name),
      top_scorers_away: awayAttackers.slice(0, 5).map(a => a.name)
    };

    // ===== STEP 5: Goalscorers =====
    const goalscorersMarkets = [
      ...homeAttackers.slice(0, 5).map(p => ({ category: 'כובשים', market: p.name, selection: `${p.name} - Anytime Scorer`, bet365_odds: null, winner_odds: null })),
      ...awayAttackers.slice(0, 5).map(p => ({ category: 'כובשים', market: p.name, selection: `${p.name} - Anytime Scorer`, bet365_odds: null, winner_odds: null }))
    ];

    console.log('[analyzeMatch] Done. Scores:', step1_score, step2_score, step3_score, step4_score);

    return Response.json({
      success: true,
      home_team, away_team, league: matchLeague,
      step1_data, step1_score,
      step2_data, step2_score,
      step3_data, step3_score,
      step4_data, step4_score,
      step5_goalscorers: goalscorersMarkets
    });
  } catch (error) {
    console.error('[analyzeMatch] Critical error:', error.message);
    return Response.json({
      error: `Analysis failed: ${error.message}`,
      partial: true
    }, { status: 500 });
  }
});