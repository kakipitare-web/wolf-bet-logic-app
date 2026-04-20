import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function MatchCard({ match }) {
  const matchTime = format(new Date(match.match_date), 'HH:mm', { locale: he });

  return (
    <Link to={`/analysis/${match.id}?home_team=${encodeURIComponent(match.home_team)}&away_team=${encodeURIComponent(match.away_team)}`} className="h-full">
      <div className="glass border border-border rounded-lg p-4 hover:border-primary/50 transition cursor-pointer flex flex-col">
        {/* Header: League Logo + Time */}
        <div className="flex items-center justify-between mb-4">
          <img src={match.league_logo} alt={match.league} className="h-6 w-6" />
          <span className="text-xs text-muted-foreground">{matchTime}</span>
        </div>

        {/* Home Team */}
        <div className="flex items-center gap-2.5 mb-2">
          <img src={match.home_logo} alt={match.home_team} className="h-8 w-8 rounded flex-shrink-0" />
          <span className="text-sm font-semibold text-foreground break-words">{match.home_team}</span>
        </div>

        {/* VS Separator */}
        <div className="text-center text-xs text-accent font-medium mb-2">vs</div>

        {/* Away Team */}
        <div className="flex items-center gap-2.5 mb-4">
          <img src={match.away_logo} alt={match.away_team} className="h-8 w-8 rounded flex-shrink-0" />
          <span className="text-sm font-semibold text-foreground break-words">{match.away_team}</span>
        </div>

        {/* Button */}
        <Button
          size="sm"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground min-h-11"
        >
          🔍 נתח
        </Button>
      </div>
    </Link>
  );
}