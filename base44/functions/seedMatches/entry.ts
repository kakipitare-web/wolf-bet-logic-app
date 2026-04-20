import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  let created = 0;
  let skipped = 0;
  const errors = [];

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

const apiKey = Deno.env.get('API_FOOTBALL_DATA_KEY');
    const today = new Date();
    const dateFrom = new Date(today);
    dateFrom.setDate(today.getDate() - 1);
    const dateTo = new Date(today);
    dateTo.setDate(today.getDate() + 3);

    const dateFromStr = dateFrom.toISOString().split('T')[0];
    const dateToStr = dateTo.toISOString().split('T')[0];

    console.log(`[seedMatches] Fetching matches from ${dateFromStr} to ${dateToStr}`);

    // Competition IDs for football-data.org free tier:
    // CL=2001, PL=2021, BL1=2002, SA=2019, PD=2014, FL1=2015, ELC=2016, DED=2003, PPL=2017, BSA=2013
const competitionIds = [2001, 2146, 2154, 2021, 2002, 2019, 2014, 2015, 2003, 2017, 2013];
    const allApiMatches = [];

    // Fetch from each competition separately to ensure coverage
    for (const compId of competitionIds) {
      try {
        const apiUrl = `https://api.football-data.org/v4/competitions/${compId}/matches?dateFrom=${dateFromStr}&dateTo=${dateToStr}&status=SCHEDULED,TIMED,LIVE`;
        const response = await fetch(apiUrl, {
          headers: { 'X-Auth-Token': apiKey }
        });

        if (response.ok) {
          const data = await response.json();
          const matches = data?.matches || [];
          console.log(`[seedMatches] Competition ${compId}: ${matches.length} matches`);
          allApiMatches.push(...matches);
        } else if (response.status === 429) {
          console.log(`[seedMatches] Rate limited on competition ${compId}, waiting 6s...`);
          await new Promise(r => setTimeout(r, 6000));
          const retryResponse = await fetch(apiUrl, {
            headers: { 'X-Auth-Token': apiKey }
          });
          if (retryResponse.ok) {
            const data = await retryResponse.json();
            allApiMatches.push(...(data?.matches || []));
          }
        } else {
          console.log(`[seedMatches] Competition ${compId} returned ${response.status}`);
        }
      } catch (err) {
        console.error(`[seedMatches] Error fetching competition ${compId}:`, err?.message);
      }
    }

    // Also fetch the generic /matches endpoint as fallback
    try {
      const genericUrl = `https://api.football-data.org/v4/matches?dateFrom=${dateFromStr}&dateTo=${dateToStr}`;
      const genericResponse = await fetch(genericUrl, {
        headers: { 'X-Auth-Token': apiKey }
      });
      if (genericResponse.ok) {
        const genericData = await genericResponse.json();
        const genericMatches = genericData?.matches || [];
        console.log(`[seedMatches] Generic endpoint: ${genericMatches.length} matches`);
        allApiMatches.push(...genericMatches);
      }
    } catch (err) {
      console.error(`[seedMatches] Error fetching generic matches:`, err?.message);
    }

    console.log(`[seedMatches] Total API matches before dedup: ${allApiMatches.length}`);

    // Deduplicate API results (same match can come from competition endpoint AND generic endpoint)
    const apiDedup = new Map();
    for (const m of allApiMatches) {
      const homeTeam = m?.homeTeam?.name;
      const awayTeam = m?.awayTeam?.name;
      const matchDate = m?.utcDate;
      if (!homeTeam || !awayTeam || !matchDate) continue;
      if (m?.status !== 'SCHEDULED' && m?.status !== 'TIMED' && m?.status !== 'LIVE') continue;

      const key = `${homeTeam}|${awayTeam}|${matchDate}`;
      if (!apiDedup.has(key)) {
        apiDedup.set(key, m);
      }
    }

    console.log(`[seedMatches] Unique matches after API dedup: ${apiDedup.size}`);

    // Fetch ALL existing matches from DB (handle pagination)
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

    console.log(`[seedMatches] Existing matches in DB: ${allExisting.length}`);

    // Build set of existing match keys using date-only comparison to catch near-duplicates
    const existingSet = new Set();
    for (const m of allExisting) {
      existingSet.add(`${m.home_team}|${m.away_team}|${m.match_date}`);
      const dateOnly = m.match_date ? m.match_date.split('T')[0] : '';
      existingSet.add(`${m.home_team}|${m.away_team}|${dateOnly}`);
    }

    // Create only truly new matches
    for (const [key, m] of apiDedup) {
      try {
        const homeTeam = m.homeTeam.name;
        const awayTeam = m.awayTeam.name;
        const matchDate = m.utcDate;
        const dateOnly = matchDate.split('T')[0];

        if (existingSet.has(key) || existingSet.has(`${homeTeam}|${awayTeam}|${dateOnly}`)) {
          skipped++;
          continue;
        }

        await base44.asServiceRole.entities.Match.create({
          home_team: homeTeam,
          away_team: awayTeam,
          league: m?.competition?.name ?? 'Unknown',
          match_date: matchDate,
          home_logo: m?.homeTeam?.crest ?? '',
          away_logo: m?.awayTeam?.crest ?? '',
          league_logo: m?.competition?.emblem ?? '',
          status: 'draft',
          match_context: `${homeTeam} vs ${awayTeam}`
        });

        existingSet.add(key);
        existingSet.add(`${homeTeam}|${awayTeam}|${dateOnly}`);
        created++;
      } catch (err) {
        errors.push(err?.message ?? 'unknown error');
        skipped++;
      }
    }

    console.log(`[seedMatches] Done. Created: ${created}, Skipped: ${skipped}`);
    return Response.json({ success: true, created, skipped, total_from_api: apiDedup.size, errors: errors.length ? errors : null });

  } catch (err) {
    console.error('[seedMatches] Fatal error:', err?.message);
    return Response.json({ success: false, error: err?.message ?? 'Unknown error', created, skipped });
  }
});