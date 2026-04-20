import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Step5({ match, onUpdate }) {
  const [score, setScore] = useState(match.step5_score || 4);
  const [markets, setMarkets] = useState(match.step5_data?.markets || []);

  // All market categories
  const categories = {
    result: {
      icon: '🏆',
      name: 'תוצאה (1X2)',
      markets: ['ניצחון בית (1)', 'תיקו (X)', 'ניצחון חוץ (2)', 'סיכוי כפול 1X', 'סיכוי כפול X2', 'סיכוי כפול 12']
    },
    goals: {
      icon: '⚽',
      name: 'שערים',
      markets: ['Over 1.5', 'Over 2.5', 'Over 3.5', 'Under 1.5', 'Under 2.5', 'Under 3.5', 'BTTS Yes', 'BTTS No']
    },
    handicap: {
      icon: '📐',
      name: 'הנדיקאפ',
      markets: ['Asian HC -0.5', 'Asian HC -1', 'Asian HC -1.5', 'Asian HC +0.5', 'Asian HC +1', 'Asian HC +1.5']
    },
    corners: {
      icon: '🚩',
      name: 'קרנות',
      markets: ['סה״כ Over 8.5', 'סה״כ Over 9.5', 'סה״כ Over 10.5', 'סה״כ Over 11.5', 'קרנות בית Over 4.5', 'קרנות בית Over 5.5', 'קרנות חוץ Over 4.5']
    },
    cards: {
      icon: '🟨',
      name: 'כרטיסים',
      markets: ['סה״כ Over 3.5', 'סה״כ Over 4.5', 'סה״כ Over 5.5', 'כרטיס אדום כן', 'כרטיס אדום לא']
    },
    goalscorers: {
      icon: '⚡',
      name: 'כובשים',
      markets: []
    }
  };

  const handleAddMarket = (categoryKey, marketName) => {
    const category = categories[categoryKey];
    const newMarket = {
      id: Date.now(),
      category: category.name,
      market: marketName,
      bet365_odds: '',
      winner_odds: '',
      gap: 0,
      status: 'red',
      implied_prob: 0,
      ev: 0
    };
    setMarkets([...markets, newMarket]);
  };

  const updateMarket = (id, field, value) => {
    const updated = markets.map(m => {
      if (m.id !== id) return m;

      const updated_m = { ...m, [field]: field === 'bet365_odds' || field === 'winner_odds' ? parseFloat(value) || '' : value };

      if (field === 'bet365_odds' || field === 'winner_odds') {
        const bet365 = updated_m.bet365_odds;
        const winner = updated_m.winner_odds;

        if (bet365 && winner) {
          const gap = Math.abs(bet365 - winner);
          updated_m.gap = parseFloat(gap.toFixed(2));

          // Implied probability
          const avg_odds = (bet365 + winner) / 2;
          updated_m.implied_prob = Math.round((1 / avg_odds) * 100);

          // Status color
          if (gap <= 0.10) {
            updated_m.status = 'green';
          } else if (gap <= 0.15) {
            updated_m.status = 'yellow';
          } else {
            updated_m.status = 'red';
          }

          // EV calculation (estimated as implied probability × expected profit)
          const estProb = updated_m.implied_prob / 100;
          const stake = 100;
          const profit = (avg_odds - 1) * stake;
          updated_m.ev = parseFloat((estProb * profit - (1 - estProb) * stake).toFixed(2));
        }
      }

      return updated_m;
    });

    setMarkets(updated);
    onUpdate('step5_data', { markets: updated }, score);
  };

  const removeMarket = (id) => {
    const updated = markets.filter(m => m.id !== id);
    setMarkets(updated);
    onUpdate('step5_data', { markets: updated }, score);
  };

  const statusColors = {
    green: 'bg-green-500/20 text-green-400',
    yellow: 'bg-yellow-500/20 text-yellow-400',
    red: 'bg-red-500/20 text-red-400'
  };

  const isRejected = (market) => {
    const odds = (market.bet365_odds + market.winner_odds) / 2;
    return odds < 1.30 || market.ev < 0;
  };

  return (
    <div className="space-y-6">
      {/* Market Categories */}
      {Object.entries(categories).map(([key, cat]) => {
        // For goalscorers, show the auto-populated ones
        if (key === 'goalscorers') {
          const goalscorers = markets.filter(m => m.category === 'כובשים');
          return (
            <Card key={key} className="glass border-border">
              <CardHeader>
                <CardTitle className="text-sm">{cat.icon} {cat.name} (אוטומטי)</CardTitle>
              </CardHeader>
              <CardContent>
                {goalscorers.length === 0 ? (
                  <p className="text-xs text-muted-foreground">לחץ על 'נתח משחק' כדי למלא אוטומטית</p>
                ) : (
                  <div className="space-y-2">
                    {goalscorers.map((m) => (
                      <div key={m.id} className="text-xs px-2 py-1 rounded glass border border-border">
                        {m.market}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        }

        return (
          <Card key={key} className="glass border-border">
            <CardHeader>
              <CardTitle className="text-sm">{cat.icon} {cat.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-4">
                {cat.markets.map((market) => (
                  <button
                    key={market}
                    onClick={() => handleAddMarket(key, market)}
                    className="text-xs px-2 py-1.5 rounded glass border border-border hover:bg-primary/20 transition"
                  >
                    + {market}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Markets Table */}
      {markets.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">שוק</TableHead>
                <TableHead className="text-xs">Bet365</TableHead>
                <TableHead className="text-xs">Winner</TableHead>
                <TableHead className="text-xs">פער</TableHead>
                <TableHead className="text-xs">סטטוס</TableHead>
                <TableHead className="text-xs">%</TableHead>
                <TableHead className="text-xs">EV</TableHead>
                <TableHead className="text-xs">פעולה</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {markets.map((m) => {
                const odds = (m.bet365_odds + m.winner_odds) / 2;
                const rejected = isRejected(m);
                return (
                  <TableRow key={m.id} className={rejected ? 'bg-muted/30' : ''}>
                    <TableCell className="text-xs font-medium">{m.market}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="1.50"
                        value={m.bet365_odds || ''}
                        onChange={(e) => updateMarket(m.id, 'bet365_odds', e.target.value)}
                        className="w-16 h-7 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="1.50"
                        value={m.winner_odds || ''}
                        onChange={(e) => updateMarket(m.id, 'winner_odds', e.target.value)}
                        className="w-16 h-7 text-xs"
                      />
                    </TableCell>
                    <TableCell className="text-xs font-semibold">{m.gap.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[m.status]}>
                        {m.status === 'green' ? '✓' : m.status === 'yellow' ? '⚠' : '✗'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">{m.implied_prob}%</TableCell>
                    <TableCell className={`text-xs font-bold ${m.ev >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {m.ev >= 0 ? '+' : ''}{m.ev.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => removeMarket(m.id)}
                        className="text-xs px-2 py-1 rounded hover:bg-destructive/20 hover:text-destructive transition"
                      >
                        ✕
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Score Slider */}
      <div>
        <Label>ניקוד שלב 5: {score}/10</Label>
        <Input
          type="range"
          min="1"
          max="10"
          value={score}
          onChange={(e) => {
            const newScore = parseInt(e.target.value);
            setScore(newScore);
            onUpdate('step5_data', { markets }, newScore);
          }}
          className="mt-2"
        />
      </div>

      <p className="text-xs text-muted-foreground">
        🔴 יחס {'<'} 1.30 או EV שלילי = פסול | 🟡 פער 0.10-0.15 = בעיה | 🟢 מיושר
      </p>
    </div>
  );
}