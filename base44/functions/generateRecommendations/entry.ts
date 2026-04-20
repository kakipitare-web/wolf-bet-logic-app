import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await req.json();
    const { match_id, markets, step1_score, step2_score, step3_score, step4_score, step5_score } = payload;

    if (!match_id || !markets || markets.length === 0) {
      return Response.json({ error: 'Missing required data' }, { status: 400 });
    }

    // Get match details
    const match = await base44.asServiceRole.entities.Match.get(match_id);

    // Calculate scores
    const scores = {
      step1: step1_score || 4,
      step2: step2_score || 4,
      step3: step3_score || 4,
      step4: step4_score || 4,
      step5: step5_score || 4
    };

    const overallScore = (
      (scores.step1 * 0.15) +
      (scores.step2 * 0.15) +
      (scores.step3 * 0.15) +
      (scores.step4 * 0.15) +
      (scores.step5 * 0.25)
    );

    // Process markets
    const validMarkets = [];
    for (const market of markets) {
      if (!market.bet365_odds || !market.winner_odds) continue;

      const avgOdds = (market.bet365_odds + market.winner_odds) / 2;
      const impliedProb = (1 / avgOdds) * 100;
      const gap = Math.abs(market.bet365_odds - market.winner_odds);

      // Estimate probability based on analysis
      const estimatedProb = calculateProbability(market, scores);

      const ev = calculateEV(estimatedProb, avgOdds);

      // Filter conditions
      if (avgOdds < 1.30 || ev < 0 || gap > 0.15) continue;

      validMarkets.push({
        ...market,
        implied_probability: Math.round(impliedProb),
        estimated_probability: Math.round(estimatedProb),
        ev: parseFloat(ev.toFixed(2)),
        gap: parseFloat(gap.toFixed(3)),
        aligned: gap <= 0.10
      });
    }

    // Rank by EV
    validMarkets.sort((a, b) => b.ev - a.ev);
    const topRecommendations = validMarkets.slice(0, 5);

    // Confidence mapping
    const getConfidence = (ev) => {
      if (ev > 15) return 'very_high';
      if (ev > 10) return 'high';
      if (ev > 5) return 'medium';
      return 'low';
    };

    // Bet builder - top 2-3 aligned markets
    const alignedMarkets = topRecommendations.filter(m => m.aligned).slice(0, 3);
    let betBuilder = null;
    if (alignedMarkets.length >= 2) {
      const combinedOdds = alignedMarkets.reduce((acc, m) => acc * m.bet365_odds, 1);
      const combinedConfidence = getConfidence(
        alignedMarkets.reduce((sum, m) => sum + m.ev, 0) / alignedMarkets.length
      );

      betBuilder = {
        combined_selections: alignedMarkets.map(m => `${m.market} - ${m.selection}`),
        combined_odds: parseFloat(combinedOdds.toFixed(2)),
        combined_confidence: combinedConfidence
      };
    }

    // Best pick
    const bestPick = topRecommendations[0] || null;

    // Summary
    const summary = {
      total_markets: markets.length,
      aligned_markets: validMarkets.filter(m => m.aligned).length,
      risk_level: overallScore >= 7 ? 'low' : overallScore >= 5 ? 'medium' : 'high',
      value_detected: topRecommendations.length > 0,
      notes: []
    };

    if (topRecommendations.length === 0) {
      summary.notes.push('לא נמצאו משחקים עם EV חיובי');
    }
    if (gap > 0.15) {
      summary.notes.push('הפער בין ספורים גדול - דרוש זהירות');
    }

    const recommendations = topRecommendations.map((m, idx) => ({
      rank: idx + 1,
      medal: idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '⭐',
      bet: `${m.market} - ${m.selection}`,
      market_category: m.category,
      bet365_odds: m.bet365_odds,
      winner_odds: m.winner_odds,
      gap: m.gap,
      implied_probability: m.implied_probability,
      estimated_probability: m.estimated_probability,
      ev: m.ev,
      confidence: getConfidence(m.ev),
      status: 'approved'
    }));

    return Response.json({
      match: `${match.home_team} vs ${match.away_team}`,
      overall_score: parseFloat(overallScore.toFixed(1)),
      recommendations,
      bet_builder: betBuilder,
      best_pick: bestPick ? {
        bet: `${bestPick.market} - ${bestPick.selection}`,
        reason: `EV של +${bestPick.ev.toFixed(1)}% עם ביטחון ${getConfidence(bestPick.ev)}`
      } : null,
      summary
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});

function calculateProbability(market, scores) {
  let baseProb = 50;

  if (market.market?.includes('Over') || market.market?.includes('Under')) {
    baseProb = 45 + (scores.step4 * 2); // Forebet heavy
  } else if (market.market?.includes('1X2')) {
    baseProb = 40 + (scores.step2 * 1.5); // Form heavy
  } else if (market.market?.includes('BTTS')) {
    baseProb = 42 + (scores.step1 * 1.5); // H2H heavy
  }

  return Math.min(Math.max(baseProb, 20), 95);
}

function calculateEV(probability, odds) {
  return ((probability / 100) * (odds - 1)) - ((1 - (probability / 100)) * 1);
}