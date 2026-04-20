import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Copy, Share2 } from 'lucide-react';

export default function Step6({ match, onUpdate }) {
  const [finalDecision, setFinalDecision] = useState(match.final_decision || 'approved');
  const [confidence, setConfidence] = useState(match.confidence_level || 'medium');
  const [weightedScore, setWeightedScore] = useState(match.weighted_score || 7.0);
  const [recommendations, setRecommendations] = useState(null);
  const [generating, setGenerating] = useState(false);

  // Calculate weighted score
  const step1_score = match.step1_score || 4;
  const step2_score = match.step2_score || 4;
  const step3_score = match.step3_score || 4;
  const step4_score = match.step4_score || 4;
  const step5_score = match.step5_score || 4;

  const calculated = (
    (step1_score * 0.15) +
    (step2_score * 0.15) +
    (step3_score * 0.15) +
    (step4_score * 0.15) +
    (step5_score * 0.25)
  ).toFixed(1);

  const confidenceColors = {
    low: 'bg-red-500/20 text-red-400',
    medium: 'bg-yellow-500/20 text-yellow-400',
    high: 'bg-blue-500/20 text-blue-400',
    very_high: 'bg-green-500/20 text-green-400'
  };

  const handleGenerateRecommendations = async () => {
    if (!match.step5_data?.markets) {
      alert('אנא הזן שווקים בשלב 5');
      return;
    }

    setGenerating(true);
    try {
      const result = await base44.functions.invoke('generateRecommendations', {
        match_id: match.id,
        markets: match.step5_data.markets,
        step1_score: match.step1_score || 4,
        step2_score: match.step2_score || 4,
        step3_score: match.step3_score || 4,
        step4_score: match.step4_score || 4,
        step5_score: match.step5_score || 4
      });

      setRecommendations(result.data);
    } catch (error) {
      alert('שגיאה ביצירת המלצות');
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  const copyRecommendations = () => {
    if (!recommendations) return;
    const text = recommendations.recommendations
      .map((r, i) => `${r.medal} בחירה #${r.rank}: ${r.bet} @ ${r.bet365_odds} (EV: +${r.ev}%)`)
      .join('\n');
    navigator.clipboard.writeText(text);
    alert('הועתק להעתק');
  };

  return (
    <div className="space-y-6">
      <Card className="glass border-border">
        <CardHeader>
          <CardTitle>ניקוד משוקלל</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center">
            <p className="text-4xl font-bold text-primary">{calculated}/10</p>
            <p className="text-sm text-muted-foreground mt-2">
              בסיס: 15% H2H + 15% Momentum + 15% Lineups + 15% Forebet + 25% Market Alignment + 15% EV
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2 text-xs">
            <div className="text-center p-2 rounded glass">
              <p className="text-muted-foreground">H2H</p>
              <p className="font-semibold">{step1_score}/10</p>
            </div>
            <div className="text-center p-2 rounded glass">
              <p className="text-muted-foreground">Momentum</p>
              <p className="font-semibold">{step2_score}/10</p>
            </div>
            <div className="text-center p-2 rounded glass">
              <p className="text-muted-foreground">Lineups</p>
              <p className="font-semibold">{step3_score}/10</p>
            </div>
            <div className="text-center p-2 rounded glass">
              <p className="text-muted-foreground">Forebet</p>
              <p className="font-semibold">{step4_score}/10</p>
            </div>
            <div className="text-center p-2 rounded glass">
              <p className="text-muted-foreground">Markets</p>
              <p className="font-semibold">{step5_score}/10</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Final Decision */}
      <div>
        <Label>החלטה סופית</Label>
        <Select value={finalDecision} onValueChange={setFinalDecision}>
          <SelectTrigger className="mt-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="approved">✓ אושר</SelectItem>
            <SelectItem value="rejected">✗ דחוי</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Confidence Level */}
      <div>
        <Label>רמת ביטחון</Label>
        <Select value={confidence} onValueChange={setConfidence}>
          <SelectTrigger className="mt-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">נמוכה</SelectItem>
            <SelectItem value="medium">בינונית</SelectItem>
            <SelectItem value="high">גבוהה</SelectItem>
            <SelectItem value="very_high">גבוהה מאוד</SelectItem>
          </SelectContent>
        </Select>
        {confidence && (
          <Badge className={`mt-2 ${confidenceColors[confidence]}`}>
            {confidence === 'low' ? 'נמוכה' : confidence === 'medium' ? 'בינונית' : confidence === 'high' ? 'גבוהה' : 'גבוהה מאוד'}
          </Badge>
        )}
      </div>

      {/* Action Buttons */}
      <Button 
        onClick={handleGenerateRecommendations}
        disabled={generating}
        className="w-full bg-primary hover:bg-primary/90 text-lg py-6"
      >
        🎯 {generating ? 'יוצר...' : 'ייצר המלצות'}
      </Button>

      {recommendations && (
        <div className="space-y-4 pt-6 border-t border-border">
          {/* Recommendations */}
          <div className="space-y-3">
            <h3 className="font-semibold">המלצות מדורגות</h3>
            {recommendations.recommendations.map((rec) => (
              <Card key={rec.rank} className="glass border-border">
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-semibold">{rec.medal} בחירה #{rec.rank}: {rec.bet}</p>
                      <p className="text-xs text-muted-foreground mt-1">{rec.market_category}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-sm font-bold text-primary">{rec.bet365_odds}</p>
                      <Badge className={confidenceColors[rec.confidence]}>
                        {rec.confidence}
                      </Badge>
                      <p className="text-xs font-semibold text-green-400">+{rec.ev}% EV</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Bet Builder */}
          {recommendations.bet_builder && (
            <Card className="glass border-border bg-accent/10">
              <CardHeader>
                <CardTitle className="text-sm">🃏 משולב מומלץ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {recommendations.bet_builder.combined_selections.map((sel, i) => (
                  <p key={i} className="text-xs">✓ {sel}</p>
                ))}
                <p className="text-lg font-bold text-primary pt-2">
                  {recommendations.bet_builder.combined_odds}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Best Pick */}
          {recommendations.best_pick && (
            <Card className="glass border-border border-primary/50 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-sm">🐺 הבחירה של הזאב</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-semibold">{recommendations.best_pick.bet}</p>
                <p className="text-xs text-muted-foreground mt-1">{recommendations.best_pick.reason}</p>
              </CardContent>
            </Card>
          )}

          {/* Share */}
          <Button 
            variant="outline" 
            onClick={copyRecommendations}
            className="w-full"
          >
            <Copy className="w-4 h-4 mr-2" />
            העתק המלצות
          </Button>
        </div>
      )}

      <p className="text-xs text-muted-foreground text-center">
        {calculated >= 7 ? '✓ משחק זה עומד בסף ההאשרה (7.0+)' : '✗ משחק זה אינו עומד בסף ההאשרה'}
      </p>
    </div>
  );
}