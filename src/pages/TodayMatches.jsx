import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RefreshCw, Download, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';
import MatchCard from '../components/MatchCard';
import DateFilter from '../components/DateFilter';

export default function TodayMatches() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLeague, setActiveLeague] = useState('הכל');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [seeding, setSeeding] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const { toast } = useToast();

  const handleCleanDuplicates = async () => {
    setCleaning(true);
    try {
      const result = await base44.functions.invoke('removeDuplicateMatches', {});
      if (result.data?.success) {
        toast({ title: `✓ נמחקו ${result.data.deleted} כפילויות` });
        refetch();
      } else {
        toast({ title: 'שגיאה', description: result.data?.error || 'שגיאה לא ידועה', variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: 'שגיאה', description: err?.message, variant: 'destructive' });
    } finally {
      setCleaning(false);
    }
  };

  const handleSeedMatches = async () => {
    setSeeding(true);
    try {
      const result = await base44.functions.invoke('seedMatches', {});
      if (result.data?.success) {
        toast({ title: `✓ ${result.data.created} משחקים נטענו` });
        refetch();
      } else {
        toast({ title: 'שגיאה', description: result.data?.error || 'שגיאה לא ידועה', variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: 'שגיאה', description: err?.message, variant: 'destructive' });
    } finally {
      setSeeding(false);
    }
  };

  const { data: matches = [], isLoading, refetch } = useQuery({
    queryKey: ['matches', selectedDate],
    queryFn: async () => {
      // Load matches from DB for the selected date range
      const allMatches = await base44.entities.Match.list();
      return allMatches.filter(m => {
        if (!m.match_date) return false;
        const matchDay = m.match_date.split('T')[0];
        return matchDay === selectedDate;
      });
    }
  });

  // Group matches by league
  const groupedMatches = matches.reduce((acc, match) => {
    const league = match.league || 'אחר';
    if (!acc[league]) acc[league] = [];
    acc[league].push(match);
    return acc;
  }, {});

  const topLeagues = ['Champions League', 'Europa League', 'Premier League', 'La Liga', 'Bundesliga', 'Serie A', 'Ligue 1'];
  
  const sortedLeagues = Object.keys(groupedMatches).sort((a, b) => {
    const aIndex = topLeagues.indexOf(a);
    const bIndex = topLeagues.indexOf(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  // Filter by search
  const filteredMatches = matches.filter(match =>
    match.home_team.toLowerCase().includes(searchQuery.toLowerCase()) ||
    match.away_team.toLowerCase().includes(searchQuery.toLowerCase()) ||
    match.league.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter by league
  const finalMatches = activeLeague === 'הכל'
    ? filteredMatches
    : filteredMatches.filter(m => m.league === activeLeague);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">משחקי היום</h1>
            <p className="text-muted-foreground mt-1">{matches.length} משחקים זמינים</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleCleanDuplicates}
              disabled={cleaning}
              variant="outline"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {cleaning ? 'מנקה...' : 'נקה כפילויות'}
            </Button>
            <Button
              onClick={handleSeedMatches}
              disabled={seeding}
              variant="outline"
              size="sm"
            >
              <Download className="w-4 h-4 mr-2" />
              {seeding ? 'טוען...' : 'טען משחקים'}
            </Button>
            <Button
              onClick={() => refetch()}
              disabled={isLoading}
              className="bg-primary hover:bg-primary/90"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              {isLoading ? 'טוען...' : 'רענן'}
            </Button>
          </div>
        </div>

        {/* Date Filter */}
        <div className="mb-6 glass border border-border rounded-lg p-4">
          <DateFilter 
            selectedDate={selectedDate}
            onDateChange={(date) => setSelectedDate(date)}
          />
        </div>

        {/* Search */}
        <div className="mb-6">
          <Input
            placeholder="חפש לפי קבוצה או ליגה..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-card border-border"
          />
        </div>

        {/* Filter Tabs */}
        <Tabs value={activeLeague} onValueChange={setActiveLeague} className="mb-8">
          <TabsList className="bg-card border border-border">
            <TabsTrigger value="הכל">הכל</TabsTrigger>
            <TabsTrigger value="ליגות טופ">ליגות טופ</TabsTrigger>
            {topLeagues.map(league => (
              <TabsTrigger key={league} value={league}>{league.split(' ')[0]}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Matches Grid */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : finalMatches.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">אין משחקים זמינים</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {finalMatches.map(match => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}