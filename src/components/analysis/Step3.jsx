import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

export default function Step3({ match, onUpdate }) {
  const [data, setData] = useState(match.step3_data || {});
  const [score, setScore] = useState(match.step3_score || 4);

  const handleDataChange = (newData) => {
    setData(newData);
    onUpdate('step3_data', newData, score);
  };

  return (
    <div className="space-y-6">
      <div>
        <Label>הרכב הקבוצה הביתית</Label>
        <Textarea
          value={data.home_lineup || ''}
          onChange={(e) => setData({ ...data, home_lineup: e.target.value })}
          placeholder="הרכב הקבוצה הביתית..."
          className="mt-2"
        />
      </div>

      <div>
        <Label>הרכב הקבוצה האורחת</Label>
        <Textarea
          value={data.away_lineup || ''}
          onChange={(e) => setData({ ...data, away_lineup: e.target.value })}
          placeholder="הרכב הקבוצה האורחת..."
          className="mt-2"
        />
      </div>

      {/* Auto-populated Attackers */}
      <div className="space-y-2">
        <Label>כובשים עיקריים - קבוצה ביתית</Label>
        <div className="space-y-2">
          {data.home_key_attackers?.map((player, i) => (
            <Badge key={i} className="bg-accent/20 text-accent-foreground">
              {player.name} ({player.position})
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>כובשים עיקריים - קבוצה אורחת</Label>
        <div className="space-y-2">
          {data.away_key_attackers?.map((player, i) => (
            <Badge key={i} className="bg-accent/20 text-accent-foreground">
              {player.name} ({player.position})
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <Label>שחקנים חסרים / מופסקים - בית</Label>
        <Input
          value={data.missing_players_home?.join(', ') || ''}
          onChange={(e) => setData({ ...data, missing_players_home: e.target.value.split(',').map(s => s.trim()) })}
          placeholder="שחקנים חסרים..."
          className="mt-2"
        />
      </div>

      <div>
        <Label>שחקנים חסרים / מופסקים - אורח</Label>
        <Input
          value={data.missing_players_away?.join(', ') || ''}
          onChange={(e) => setData({ ...data, missing_players_away: e.target.value.split(',').map(s => s.trim()) })}
          placeholder="שחקנים חסרים..."
          className="mt-2"
        />
      </div>

      <div>
        <Label>ניקוד שלב 3: {score}/10</Label>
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