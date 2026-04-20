import React, { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Step1({ match, onUpdate }) {
  const [data, setData] = useState(match.step1_data || {});
  const [score, setScore] = useState(match.step1_score || 4);

  return (
    <div className="space-y-6">
      <div className="glass border border-border rounded-lg p-4 mb-4">
        <p className="text-xs text-muted-foreground mb-3">נתונים מ-API:</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
          <div>
            <p className="text-xs text-muted-foreground">ממוצע שערים H2H</p>
<p className="text-lg font-semibold">{data.h2h_avg_goals != null ? Number(data.h2h_avg_goals).toFixed(1) : '—'}</p>          </div>
          <div>
            <p className="text-xs text-muted-foreground">Over 2.5%</p>
            <p className="text-lg font-semibold">{data.over25_pct_in_h2h != null ? `${data.over25_pct_in_h2h}%` : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">BTTS%</p>
            <p className="text-lg font-semibold">{data.btts_pct_in_h2h != null ? `${data.btts_pct_in_h2h}%` : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">מפגשים</p>
            <p className="text-lg font-semibold">{data.h2h_count || 0}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>ממוצע שערים בH2H (עריכה)</Label>
          <Input
            type="number"
            step="0.1"
            value={data.h2h_avg_goals ?? ''}
            onChange={(e) => setData({ ...data, h2h_avg_goals: e.target.value ? parseFloat(e.target.value) : null })}
            className="mt-2"
          />
        </div>
        <div>
          <Label>הקבוצה הדומיננטית</Label>
          <Input
            value={data.dominant_team || ''}
            onChange={(e) => setData({ ...data, dominant_team: e.target.value })}
            className="mt-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>אחוז Over 2.5 בH2H (עריכה)</Label>
          <Input
            type="number"
            min="0"
            max="100"
            value={data.over25_pct_in_h2h ?? ''}
            onChange={(e) => setData({ ...data, over25_pct_in_h2h: e.target.value ? parseFloat(e.target.value) : null })}
            className="mt-2"
          />
        </div>
        <div>
          <Label>אחוז BTTS בH2H (עריכה)</Label>
          <Input
            type="number"
            min="0"
            max="100"
            value={data.btts_pct_in_h2h ?? ''}
            onChange={(e) => setData({ ...data, btts_pct_in_h2h: e.target.value ? parseFloat(e.target.value) : null })}
            className="mt-2"
          />
        </div>
      </div>

      <div>
        <Label>הערות על דפוסים</Label>
        <Textarea
          value={data.pattern_notes || ''}
          onChange={(e) => setData({ ...data, pattern_notes: e.target.value })}
          placeholder="תיאור דפוסים בה2ה..."
          className="mt-2"
        />
      </div>

      <div>
        <Label>ניקוד שלב 1: {score}/10</Label>
        <Input
          type="range"
          min="1"
          max="10"
          value={score}
          onChange={(e) => setScore(parseInt(e.target.value))}
          className="mt-2"
        />
      </div>

      <p className="text-sm text-muted-foreground">
        בסיס: 4, בונוסים: דפוס ברור 70% (+2), Over 25 ב70% H2H (+2), ממוצע שערים מעל 2.5 (+1), BTTS מעל 60% (+1)
      </p>
    </div>
  );
}