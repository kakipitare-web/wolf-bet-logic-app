import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function Step4({ match, onUpdate }) {
  const [data, setData] = useState(match.step4_data || {});
  const [score, setScore] = useState(match.step4_score || 4);

  const goalsStats = data.goals_stats || {};
  const cornersStats = data.corners_stats || {};
  const cardsStats = data.cards_stats || {};

  return (
    <div className="space-y-6">
      <Tabs defaultValue="goals" className="w-full">
        <TabsList className="grid grid-cols-3 w-full bg-card">
          <TabsTrigger value="goals">⚽ שערים</TabsTrigger>
          <TabsTrigger value="corners">🚩 קרנות</TabsTrigger>
          <TabsTrigger value="cards">🟨 כרטיסים</TabsTrigger>
        </TabsList>

        <TabsContent value="goals" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <Label>ממוצע שערים בית (בית)</Label>
              <Input type="number" step="0.1" value={data.goals_stats?.home_avg_for || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, home_avg_for: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>ממוצע שערים בית (אורח)</Label>
              <Input type="number" step="0.1" value={data.goals_stats?.home_avg_against || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, home_avg_against: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>ממוצע שערים אורח (בית)</Label>
              <Input type="number" step="0.1" value={data.goals_stats?.away_avg_for || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, away_avg_for: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>ממוצע שערים אורח (אורח)</Label>
              <Input type="number" step="0.1" value={data.goals_stats?.away_avg_against || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, away_avg_against: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>Over 2.5% - בית</Label>
              <Input type="number" min="0" max="100" value={data.goals_stats?.home_over25_pct || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, home_over25_pct: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>BTTS% - בית</Label>
              <Input type="number" min="0" max="100" value={data.goals_stats?.home_btts_pct || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, home_btts_pct: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>Over 2.5% - אורח</Label>
              <Input type="number" min="0" max="100" value={data.goals_stats?.away_over25_pct || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, away_over25_pct: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
            <div>
              <Label>BTTS% - אורח</Label>
              <Input type="number" min="0" max="100" value={data.goals_stats?.away_btts_pct || ''} onChange={(e) => setData({ ...data, goals_stats: { ...goalsStats, away_btts_pct: parseFloat(e.target.value) } })} className="mt-2" />
            </div>
          </div>
          <div>
            <Label>תחזוקת Forebet (e.g., 2-1)</Label>
            <Input placeholder="e.g., 2-1" className="mt-2" />
          </div>
        </TabsContent>

        <TabsContent value="corners" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <Label>ממוצע קרנות בית</Label>
              <Input type="number" step="0.1" placeholder="0.0" className="mt-2" />
            </div>
            <div>
              <Label>ממוצע קרנות אורח</Label>
              <Input type="number" step="0.1" placeholder="0.0" className="mt-2" />
            </div>
            <div>
              <Label>סה״כ קרנות (ממוצע)</Label>
              <Input type="number" step="0.1" placeholder="0.0" className="mt-2" />
            </div>
            <div>
              <Label>Over 9.5%</Label>
              <Input type="number" min="0" max="100" placeholder="0" className="mt-2" />
            </div>
            <div>
              <Label>Over 10.5%</Label>
              <Input type="number" min="0" max="100" placeholder="0" className="mt-2" />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="cards" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <Label>ממוצע כרטיסים בית</Label>
              <Input type="number" step="0.1" placeholder="0.0" className="mt-2" />
            </div>
            <div>
              <Label>ממוצע כרטיסים אורח</Label>
              <Input type="number" step="0.1" placeholder="0.0" className="mt-2" />
            </div>
            <div>
              <Label>שם שופט</Label>
              <Input placeholder="שם השופט" className="mt-2" />
            </div>
            <div>
              <Label>ממוצע כרטיסים של השופט</Label>
              <Input type="number" step="0.1" placeholder="0.0" className="mt-2" />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div>
        <Label>ניקוד שלב 4: {score}/10</Label>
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