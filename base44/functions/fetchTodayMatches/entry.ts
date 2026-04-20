import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = Deno.env.get('API_FOOTBALL_DATA_KEY');
    if (!apiKey) {
      console.error('[fetchTodayMatches] Missing API_FOOTBALL_DATA_KEY');
      return Response.json({ success: false, error: 'Missing API key configuration' }, { status: 500 });
    }

    console.log('[fetchTodayMatches] Starting fetch...');

    const today = new Date();
    const dateFrom = new Date(today);
    dateFrom.setDate(today.getDate() - 1);
    const dateTo = new Date(today);
    dateTo.setDate(today.getDate() + 3);

    const dateFromStr = dateFrom.toISOString().split('T')[0];
    const dateToStr = dateTo.toISOString().split('T')[0];

    console.log(`[fetchTodayMatches] Fetching matches from ${dateFromStr} to ${dateToStr}`);

    const competitionIds = [2001, 2146, 2154, 2021, 2002, 2019, 2014, 2015, 2003, 2017, 2013];
    const allApiMatches = [];

    for (const compId of competitionIds) {
      try {
        const apiUrl = `https://api.football-data.org/v4/competitions/${compId}/matches?dateFrom=${dateFromStr}&dateTo=${dateToStr}&status=SCHEDULED,TIMED,LIVE`;
        const response = await fetch(apiUrl, {
          headers: { 'X-Auth-Token': apiKey }
        });

        if (response.ok) {
          const data = await response.json();
          allApiMatches.push(...(data?.matches || []));
        } else if (response.status === 429) {
          await new Promise(r => setTimeout(r, 6000));
          const retry = await fetch(apiUrl, { headers: { 'X-Auth-Token': apiKey } });
          if (retry.ok) {
            const data = await retry.json();
            allApiMatches.push(...(data?.matches || []));
          }
        }
      } catch (err) {
        console.error(`[fetchTodayMatches] Error fetching competition ${compId}:`, err?.message);
      }
    }

    try {
      const genericUrl = `https://api.football-data.org/v4/matches?dateFrom=${dateFromStr}&dateTo=${dateToStr}`;
      const resp = await fetch(genericUrl, { headers: { 'X-Auth-Token': apiKey } });
      if (resp.ok) {
        const data = await resp.json();
        allApiMatches.push(...(data?.matches || []));
      }
    } catch (err) {
      console.error('[fetchTodayMatches] Generic endpoint error:', err?.message);
    }

    console.log(`[fetchTodayMatches] Total API matches before dedup: ${allApiMatches.length}`);

    const apiDedup = new Map();
    for (const m of allApiMatches) {
      if (!m?.homeTeam?.name || !m?.awayTeam?.name || !m?.utcDate) continue;
      if (m.status !== 'SCHEDULED' && m.status !== 'LIVE' && m.status !== 'TIMED') continue;
      const key = `${m.homeTeam.name}|${m.awayTeam.name}|${m.utcDate}`;
      if (!apiDedup.has(key)) apiDedup.set(key, m);
    }

    let allExisting = [];
    let page = 0;
    const pageSize = 200;
    while (true) {
      const batch = await base44.asServiceRole.entities.Match.list(pageSize, page * pageSize);
      if (!batch || batch.length === 0) break;
      allExisting.push(...batch);
      if (batch.length < pageSize) break;
      page++;
    }

    const existingSet = new Set();
    for (const m of allExisting) {
      existingSet.add(`${m.home_team}|${m.away_team}|${m.match_date}`);
      const dateOnly = m.match_date ? m.match_date.split('T')[0] : '';
      existingSet.add(`${m.home_team}|${m.away_team}|${dateOnly}`);
    }

    let savedCount = 0;
    const saveErrors = [];

    for (const [key, m] of apiDedup) {
      try {
        const homeTeam = m.homeTeam.name;
        const awayTeam = m.awayTeam.name;
        const matchDate = m.utcDate;
        const dateOnly = matchDate.split('T')[0];

        if (existingSet.has(key) || existingSet.has(`${homeTeam}|${awayTeam}|${dateOnly}`)) {
          const existing = allExisting.find(e =>
            e.home_team === homeTeam && e.away_team === awayTeam &&
            (e.match_date === matchDate || (e.match_date && e.match_date.split('T')[0] === dateOnly))
          );
          if (existing && (!existing.home_logo || !existing.away_logo) && m.homeTeam?.crest) {
            await base44.asServiceRole.entities.Match.update(existing.id, {
              home_logo: m.homeTeam.crest || existing.home_logo,
              away_logo: m.awayTeam.crest || existing.away_logo,
              league_logo: m.competition?.emblem || existing.league_logo
            });
          }
          continue;
        }

        await base44.asServiceRole.entities.Match.create({
          home_team: homeTeam,
          away_team: awayTeam,
          league: m.competition?.name || 'Unknown',
          match_date: matchDate,
          home_logo: m.homeTeam?.crest || '',
          away_logo: m.awayTeam?.crest || '',
          league_logo: m.competition?.emblem || '',
          status: 'draft',
          match_context: `${homeTeam} vs ${awayTeam}`
        });

        existingSet.add(key);
        existingSet.add(`${homeTeam}|${awayTeam}|${dateOnly}`);
        savedCount++;
      } catch (err) {
        saveErrors.push(`${m.homeTeam?.name} vs ${m.awayTeam?.name}: ${err?.message}`);
      }
    }

    console.log(`[fetchTodayMatches] Complete. Saved: ${savedCount}, Total unique: ${apiDedup.size}`);

    return Response.json({
      success: true,
      total_from_api: apiDedup.size,
      saved: savedCount,
      errors: saveErrors.length > 0 ? saveErrors : null
    });

  } catch (error) {
    console.error('[fetchTodayMatches] Critical error:', error?.message, error?.stack);
    return Response.json({
      success: false,
      error: error?.message || 'Unknown error'
    });
  }
});