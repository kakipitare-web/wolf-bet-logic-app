import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

export default function TrackRecord() {
  const { data: tips = [], isLoading } = useQuery({
    queryKey: ['all-tips'],
    queryFn: async () => base44.entities.Tip.list() || []
  });

  // Calculate stats
  const completedTips = tips.filter(t => t.result !== 'pending');
  const winningTips = tips.filter(t => t.result === 'win');
  const hitRate = completedTips.length > 0 
    ? ((winningTips.length / completedTips.length) * 100).toFixed(1)
    : 0;

  const totalProfit = tips.reduce((sum, t) => sum + (t.profit_loss || 0), 0);
  const totalStake = tips.reduce((sum, t) => sum + (t.stake || 1), 0);
  const roi = totalStake > 0 ? ((totalProfit / totalStake) * 100).toFixed(1) : 0;

  // By market
  const byMarket = {};
  tips.forEach(t => {
    if (!byMarket[t.market]) {
      byMarket[t.market] = { total: 0, wins: 0 };
    }
    byMarket[t.market].total++;
    if (t.result === 'win') byMarket[t.market].wins++;
  });

  const resultColors = {
    win: 'bg-green-500/20 text-green-400',
    loss: 'bg-red-500/20 text-red-400',
    void: 'bg-gray-500/20 text-gray-400',
    pending: 'bg-yellow-500/20 text-yellow-400'
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">מעקב ביצועים</h1>
          <p className="text-muted-foreground mt-1">סטטיסטיקות וביצועי ההימורים</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">Hit Rate</p>
              <p className="text-3xl font-bold text-foreground">{hitRate}%</p>
              <p className="text-xs text-muted-foreground mt-1">{winningTips.length}/{completedTips.length}</p>
            </CardContent>
          </Card>

          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">ROI</p>
              <p className={`text-3xl font-bold ${roi >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {roi}%
              </p>
            </CardContent>
          </Card>

          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">סה״כ הימור</p>
              <p className="text-3xl font-bold text-foreground">${totalStake.toFixed(0)}</p>
            </CardContent>
          </Card>

          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">סה״כ רווח/הפסד</p>
              <p className={`text-3xl font-bold ${totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ${totalProfit.toFixed(0)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Performance by Market */}
        {Object.keys(byMarket).length > 0 && (
          <Card className="glass border-border mb-8">
            <CardHeader>
              <CardTitle>ביצועים לפי שוק</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(byMarket).map(([market, stats]) => (
                  <div key={market} className="p-4 rounded glass border border-border">
                    <p className="font-semibold text-sm">{market}</p>
                    <p className="text-2xl font-bold mt-2">{((stats.wins / stats.total) * 100).toFixed(0)}%</p>
                    <p className="text-xs text-muted-foreground">{stats.wins}/{stats.total}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* All Tips Table */}
        <Card className="glass border-border">
          <CardHeader>
            <CardTitle>כל ההימורים</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : tips.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">אין הימורים עדיין</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>משחק</TableHead>
                      <TableHead>שוק</TableHead>
                      <TableHead>בחירה</TableHead>
                      <TableHead>סכום הימור</TableHead>
                      <TableHead>הסכומים</TableHead>
                      <TableHead>תוצאה</TableHead>
                      <TableHead>P/L</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tips.map((tip) => (
                      <TableRow key={tip.id}>
                        <TableCell className="text-xs">{tip.match_label}</TableCell>
                        <TableCell className="text-xs">{tip.market}</TableCell>
                        <TableCell className="text-xs">{tip.selection}</TableCell>
                        <TableCell className="text-xs">${tip.stake || 1}</TableCell>
                        <TableCell className="text-xs font-semibold text-primary">{tip.odds}</TableCell>
                        <TableCell>
                          <Badge className={resultColors[tip.result]}>
                            {tip.result === 'win' ? '✓ ניצחון' : tip.result === 'loss' ? '✗ הפסד' : tip.result === 'void' ? '○ בטל' : '⏳ ממתין'}
                          </Badge>
                        </TableCell>
                        <TableCell className={`text-xs font-semibold ${(tip.profit_loss || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          ${(tip.profit_loss || 0).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}