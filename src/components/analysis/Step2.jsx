import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Step2({ match, onUpdate }) {
  const [data, setData] = useState(match.step2_data || {});
  const [score, setScore] = useState(match.step2_score || 4);

  const handleDataChange = (newData) => {
    setData(newData);
    onUpdate('step2_data', newData, score);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>טופס הקבוצה הביתית (10 משחקים אחרונים)</Label>
          <Input
            placeholder="e.g., WWDDL"
            value={data.team_a_form_last_10 || ''}
            onChange={(e) => setData({ ...data, team_a_form_last_10: e.target.value })}
            className="mt-2"
          />
        </div>
        <div>
          <Label>טופס הקבוצה האורחת</Label>
          <Input
            placeholder="e.g., WDWLW"
            value={data.team_b_form_last_10 || ''}
            onChange={(e) => setData({ ...data, team_b_form_last_10: e.target.value })}
            className="mt-2"
          />
        </div>
      </div>

      <div className="glass border border-border rounded-lg p-4 mb-4">
        <p className="text-xs text-muted-foreground mb-3">נתונים מ-API:</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
          <div>
            <p className="text-xs text-muted-foreground">הטופס בית</p>
            <p className="text-lg font-semibold">{data.team_a_form_last_10 || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">ממוצע שערים בית</p>
<p className="text-lg font-semibold">{data.home_avg_goals != null ? Number(data.home_avg_goals).toFixed(1) : '—'}</p>          </div>
          <div>
            <p className="text-xs text-muted-foreground">הטופס אורח</p>
            <p className="text-lg font-semibold">{data.team_b_form_last_10 || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">ממוצע שערים אורח</p>
<p className="text-lg font-semibold">{data.away_avg_goals != null ? Number(data.away_avg_goals).toFixed(1) : '—'}</p>          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold">הסכומים (Odds) - עריכה</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <Label>1 (ניצחון בית)</Label>
            <Input
              type="number"
              step="0.01"
              value={data.odds?.home_1 || ''}
              onChange={(e) => setData({
                ...data,
                odds: { ...data.odds, home_1: e.target.value ? parseFloat(e.target.value) : null }
              })}
              className="mt-2"
            />
          </div>
          <div>
            <Label>X (תיקו)</Label>
            <Input
              type="number"
              step="0.01"
              value={data.odds?.draw_x || ''}
              onChange={(e) => setData({
                ...data,
                odds: { ...data.odds, draw_x: e.target.value ? parseFloat(e.target.value) : null }
              })}
              className="mt-2"
            />
          </div>
          <div>
            <Label>2 (ניצחון אורח)</Label>
            <Input
              type="number"
              step="0.01"
              value={data.odds?.away_2 || ''}
              onChange={(e) => setData({
                ...data,
                odds: { ...data.odds, away_2: e.target.value ? parseFloat(e.target.value) : null }
              })}
              className="mt-2"
            />
          </div>
          <div>
            <Label>Over 2.5</Label>
            <Input
              type="number"
              step="0.01"
              value={data.odds?.over_2_5 || ''}
              onChange={(e) => setData({
                ...data,
                odds: { ...data.odds, over_2_5: e.target.value ? parseFloat(e.target.value) : null }
              })}
              className="mt-2"
            />
          </div>
        </div>
      </div>

      <div>
        <Label>ניקוד שלב 2: {score}/10</Label>
        <Input
          type="range"
          min="1"
          max="10"
          value={score}
          onChange={(e) => setScore(parseInt(e.target.value))}
          className="mt-2"
        />
      </div>
    </div>
  );
}