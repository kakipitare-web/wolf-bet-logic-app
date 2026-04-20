import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch ALL matches with pagination
    let all = [];
    let page = 0;
    const pageSize = 200;
    while (true) {
      const batch = await base44.asServiceRole.entities.Match.list(pageSize, page * pageSize);
      if (!batch || batch.length === 0) break;
      all.push(...batch);
      if (batch.length < pageSize) break;
      page++;
    }

    console.log(`[removeDuplicateMatches] Loaded ${all.length} matches`);

    // Group by date-only key (not exact timestamp) to catch more duplicates
    const groups = {};
    for (const m of all) {
      const dateOnly = m.match_date ? m.match_date.split('T')[0] : '';
      const key = `${m.home_team}|${m.away_team}|${dateOnly}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(m);
    }

    let deleted = 0;
    const deletePromises = [];

    for (const key in groups) {
      const records = groups[key];
      if (records.length <= 1) continue;

      // Keep the one with logos, or first one
      const withLogos = records.find(r => r.home_logo && r.away_logo && r.league_logo);
      const keep = withLogos || records[0];

      for (const r of records) {
        if (r.id !== keep.id) {
          // Batch deletes in parallel (groups of 10)
          deletePromises.push(
            base44.asServiceRole.entities.Match.delete(r.id)
              .then(() => { deleted++; })
              .catch(e => console.error(`Failed to delete ${r.id}:`, e.message))
          );

          // Execute in batches of 10 to avoid overwhelming the API
          if (deletePromises.length >= 10) {
            await Promise.all(deletePromises);
            deletePromises.length = 0;
          }
        }
      }
    }

    // Execute remaining deletes
    if (deletePromises.length > 0) {
      await Promise.all(deletePromises);
    }

    console.log(`[removeDuplicateMatches] Done. Deleted: ${deleted}`);

    return Response.json({
      success: true,
      deleted,
      total_before: all.length,
      total_after: all.length - deleted
    });

  } catch (err) {
    console.error('[removeDuplicateMatches] Error:', err.message);
    return Response.json({ success: false, error: err.message });
  }
});