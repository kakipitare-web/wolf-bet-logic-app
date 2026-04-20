import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Copy, Download } from 'lucide-react';

export default function Recommendations() {
  const { data: tips = [], isLoading } = useQuery({
    queryKey: ['tips'],
    queryFn: async () => {
      const result = await base44.entities.Tip.list();
      return result.filter(t => t.result === 'pending') || [];
    }
  });

  const confidenceColors = {
    low: 'bg-red-500/20 text-red-400',
    medium: 'bg-yellow-500/20 text-yellow-400',
    high: 'bg-blue-500/20 text-blue-400',
    very_high: 'bg-green-500/20 text-green-400'
  };

  const totalReturn = tips.reduce((sum, t) => sum + (t.profit_loss || 0), 0);
  const totalStake = tips.reduce((sum, t) => sum + (t.stake || 1), 0);

  const exportToText = () => {
    const text = tips.map(t => `${t.match_label} - ${t.selection} @ ${t.odds} (EV: ${t.ev})`).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'recommendations.txt';
    a.click();
  };

  const copyToClipboard = () => {
    const text = tips.map(t => `${t.match_label} - ${t.selection} @ ${t.odds}`).join('\n');
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">המלצות</h1>
          <p className="text-muted-foreground mt-1">המלצות מאושרות מכל המשחקים המנותחים</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">סה״כ המלצות</p>
              <p className="text-3xl font-bold text-foreground">{tips.length}</p>
            </CardContent>
          </Card>
          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">סה״כ הימור</p>
              <p className="text-3xl font-bold text-foreground">${totalStake.toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card className="glass border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-sm">תשואה צפויה</p>
              <p className={`text-3xl font-bold ${totalReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ${totalReturn.toFixed(2)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mb-8">
          <Button variant="outline" onClick={copyToClipboard} disabled={tips.length === 0}>
            <Copy className="w-4 h-4 mr-2" />
            העתק
          </Button>
          <Button variant="outline" onClick={exportToText} disabled={tips.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            ייצא
          </Button>
        </div>

        {/* Tips List */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tips.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">אין המלצות זמינות</p>
          </div>
        ) : (
          <div className="space-y-4">
            {tips.map((tip) => (
              <Card key={tip.id} className="glass border-border">
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">{tip.match_label}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{tip.selection}</p>
                      <div className="flex gap-2 mt-2">
                        <Badge className="bg-accent/20 text-accent-foreground">
                          {tip.market}
                        </Badge>
                        <Badge className={confidenceColors[tip.confidence]}>
                          {tip.confidence}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">סכום הימור</p>
                        <p className="font-semibold">${tip.stake || 1}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">הסכומים</p>
                        <p className="font-semibold text-primary">{tip.odds}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">EV</p>
                        <p className={`font-semibold ${tip.ev >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {tip.ev.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}