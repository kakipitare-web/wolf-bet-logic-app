import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Get all matches
    const allMatches = await base44.asServiceRole.entities.Match.list();
    
    // Group by unique key: home_team + away_team + match_date
    const groups = {};
    for (const match of allMatches) {
      const key = `${match.home_team}|${match.away_team}|${match.match_date}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(match);
    }

    // Find duplicates and keep the best one
    let deletedCount = 0;
    const deletedIds = [];

    for (const key in groups) {
      const group = groups[key];
      if (group.length > 1) {
        // Sort: prioritize matches with logos, then by creation date
        group.sort((a, b) => {
          const aHasLogos = a.home_logo && a.away_logo && a.league_logo ? 1 : 0;
          const bHasLogos = b.home_logo && b.away_logo && b.league_logo ? 1 : 0;
          
          if (aHasLogos !== bHasLogos) {
            return bHasLogos - aHasLogos; // Prefer ones with logos
          }
          
          // Otherwise sort by creation date (keep the earliest)
          return new Date(a.created_date) - new Date(b.created_date);
        });

        // Keep first, delete the rest
        for (let i = 1; i < group.length; i++) {
          await base44.asServiceRole.entities.Match.delete(group[i].id);
          deletedIds.push(group[i].id);
          deletedCount++;
        }
      }
    }

    return Response.json({
      success: true,
      message: `Removed ${deletedCount} duplicate matches`,
      totalMatches: allMatches.length,
      deletedCount,
      deletedIds
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});