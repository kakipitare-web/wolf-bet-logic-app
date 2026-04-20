import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { date } = body;

    if (!date) {
      return Response.json({ error: 'Date is required' }, { status: 400 });
    }

    const apiKey = Deno.env.get('API_FOOTBALL_DATA_KEY');
    if (!apiKey) {
      return Response.json({ error: 'Missing API key' }, { status: 500 });
    }

    const competitionIds = [2001, 2146, 2154, 2021, 2002, 2019, 2014, 2015, 2003, 2017, 2013];
    const allApiMatches = [];

    for (const compId of competitionIds) {
      try {
        const apiUrl = `https://api.football-data.org/v4/competitions/${compId}/matches?dateFrom=${date}&dateTo=${date}&status=SCHEDULED,TIMED,LIVE`;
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
        console.error(`[fetchMatchesByDate] Error fetching competition ${compId}:`, err?.message);
      }
    }

    try {
      const genericUrl = `https://api.football-data.org/v4/matches?dateFrom=${date}&dateTo=${date}`;
      const resp = await fetch(genericUrl, {
        headers: { 'X-Auth-Token': apiKey, 'Content-Type': 'application/json' }
      });
      if (resp.ok) {
        const data = await resp.json();
        allApiMatches.push(...(data?.matches || []));
      }
    } catch (err) {
      console.error('[fetchMatchesByDate] Generic endpoint error:', err?.message);
    }

    const apiDedup = new Map();
    for (const match of allApiMatches) {
      if (match.status !== 'SCHEDULED' && match.status !== 'LIVE' && match.status !== 'TIMED') continue;
      if (!match?.homeTeam?.name || !match?.awayTeam?.name) continue;
      const matchKey = `${match.homeTeam.name}|${match.awayTeam.name}|${match.utcDate}`;
      if (!apiDedup.has(matchKey)) apiDedup.set(matchKey, match);
    }

    const processedMatches = [];
    for (const [, match] of apiDedup) {
      processedMatches.push({
        home_team: match.homeTeam.name,
        away_team: match.awayTeam.name,
        league: match.competition.name,
        match_date: match.utcDate,
        home_logo: match.homeTeam.crest || '',
        away_logo: match.awayTeam.crest || '',
        league_logo: match.competition.emblem || '',
        status: 'draft',
        match_context: `${match.homeTeam.name} vs ${match.awayTeam.name}`
      });
    }

    if (processedMatches.length > 0) {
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

      for (const newMatch of processedMatches) {
        const exactKey = `${newMatch.home_team}|${newMatch.away_team}|${newMatch.match_date}`;
        const dateOnly = newMatch.match_date ? newMatch.match_date.split('T')[0] : '';
        const dateKey = `${newMatch.home_team}|${newMatch.away_team}|${dateOnly}`;

        if (existingSet.has(exactKey) || existingSet.has(dateKey)) {
          const existing = allExisting.find(m =>
            m.home_team === newMatch.home_team && m.away_team === newMatch.away_team &&
            (m.match_date === newMatch.match_date || (m.match_date && m.match_date.split('T')[0] === dateOnly))
          );
          if (existing && (!existing.home_logo || !existing.away_logo) && newMatch.home_logo) {
            await base44.asServiceRole.entities.Match.update(existing.id, {
              home_logo: newMatch.home_logo || existing.home_logo,
              away_logo: newMatch.away_logo || existing.away_logo,
              league_logo: newMatch.league_logo || existing.league_logo
            });
          }
        } else {
          await base44.asServiceRole.entities.Match.create(newMatch);
          existingSet.add(exactKey);
          existingSet.add(dateKey);
        }
      }
    }

    return Response.json({
      matches: processedMatches,
      count: processedMatches.length,
      date
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});