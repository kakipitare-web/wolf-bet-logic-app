import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ArrowRight, Save, Zap } from 'lucide-react';
import Step1 from '../components/analysis/Step1';
import Step2 from '../components/analysis/Step2';
import Step3 from '../components/analysis/Step3';
import Step4 from '../components/analysis/Step4';
import Step5 from '../components/analysis/Step5';
import Step6 from '../components/analysis/Step6';

export default function Analysis() {
  const { matchId } = useParams();
  const searchParams = new URLSearchParams(window.location.search);
  const homeTeamParam = searchParams.get('home_team');
  const awayTeamParam = searchParams.get('away_team');
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState('step1');
  const [matchData, setMatchData] = useState({});
  const [analyzing, setAnalyzing] = useState(false);

  const { data: match, isLoading } = useQuery({
    queryKey: ['match', matchId, homeTeamParam, awayTeamParam],
    queryFn: async () => {
      if (!matchId && !homeTeamParam) return null;
      
      // Try to get by ID first
      if (matchId) {
        try {
          const result = await base44.entities.Match.get(matchId);
          if (result) return result;
        } catch (e) {
          console.log('Match ID not found, trying by team names...');
        }
      }
      
      // Fallback: find by home_team + away_team
      if (homeTeamParam && awayTeamParam) {
        const allMatches = await base44.entities.Match.list();
        const found = allMatches.find(m => 
          m.home_team === homeTeamParam && m.away_team === awayTeamParam
        );
        return found || null;
      }
      
      return null;
    },
    enabled: !!matchId || !!homeTeamParam
  });

  useEffect(() => {
    if (match) {
      setMatchData(match);
    }
  }, [match]);

  if (!matchId) {
    return (
      <div className="min-h-screen p-4 md:p-8 flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">בחר משחק מדף משחקי היום</p>
          <Button onClick={() => navigate('/')}>חזור לבית</Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen p-4 md:p-8 flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">משחק לא נמצא</p>
          <Button onClick={() => navigate('/')} className="mt-4">חזור לבית</Button>
        </div>
      </div>
    );
  }

  const handleStepUpdate = (stepName, data, score) => {
    const scoreFieldName = `${stepName.replace('_data', '')}_score`;
    setMatchData({
      ...matchData,
      [stepName]: data,
      [scoreFieldName]: score
    });
  };

  const handleSave = async () => {
    try {
      await base44.entities.Match.update(matchId, matchData);
      alert('הניתוח נשמר בהצלחה');
    } catch (error) {
      alert('שגיאה בשמירת הניתוח');
    }
  };

  const handleAutoAnalyze = async () => {
    setAnalyzing(true);
    try {
      const result = await base44.functions.invoke('analyzeMatch', {
        home_team: matchData.home_team,
        away_team: matchData.away_team
      });

      if (result.data.success) {
        // Map API response to component expectations
        const step1Data = {
          h2h_avg_goals: result.data.step1_data.avg_goals_h2h,
          over25_pct_in_h2h: result.data.step1_data.over_25_pct,
          btts_pct_in_h2h: result.data.step1_data.btts_pct,
          pattern_notes: result.data.step1_data.pattern_text,
          dominant_team: result.data.step1_data.dominant_side || ''
        };

        const step2Data = {
          team_a_form_last_10: result.data.step2_data.home_team_wdl,
          team_b_form_last_10: result.data.step2_data.away_team_wdl,
          odds: {
            home_1: '',
            draw_x: '',
            away_2: '',
            over_2_5: ''
          }
        };

        const step3Data = {
          home_coach: result.data.step3_data.home_coach || '',
          away_coach: result.data.step3_data.away_coach || '',
          home_lineup: (result.data.step3_data.home_attackers || []).join(', '),
          away_lineup: (result.data.step3_data.away_attackers || []).join(', '),
          home_key_attackers: (result.data.step3_data.home_attackers || []).map(name => ({ name, position: 'Forward' })),
          away_key_attackers: (result.data.step3_data.away_attackers || []).map(name => ({ name, position: 'Forward' }))
        };

        const step4Data = {
          goals_stats: {
            home_avg_for: result.data.step4_data.home_avg_goals,
            home_avg_against: result.data.step4_data.home_avg_conceded,
            away_avg_for: result.data.step4_data.away_avg_goals,
            away_avg_against: result.data.step4_data.away_avg_conceded,
            home_over25_pct: result.data.step4_data.home_team_over25_pct,
            home_btts_pct: result.data.step4_data.home_team_btts_pct,
            away_over25_pct: result.data.step4_data.away_team_over25_pct,
            away_btts_pct: result.data.step4_data.away_team_btts_pct
          }
        };

        // Add IDs to goalscorer markets
        const goalscorersWithIds = (result.data.step5_goalscorers || []).map((m, i) => ({
          ...m,
          id: Date.now() + i,
          category: 'כובשים'
        }));

        setMatchData({
          ...matchData,
          step1_data: step1Data,
          step1_score: result.data.step1_score,
          step2_data: step2Data,
          step2_score: result.data.step2_score,
          step3_data: step3Data,
          step3_score: result.data.step3_score,
          step4_data: step4Data,
          step4_score: result.data.step4_score,
          step5_data: {
            ...(matchData.step5_data || {}),
            markets: goalscorersWithIds
          }
        });
        alert('✓ הניתוח הושלם! מלא את שדות Bet365 + Winner בשלב שווקים');
      } else {
        alert('שגיאה בחישוב נתונים - מלא ידנית');
      }
    } catch (error) {
      alert('שגיאה בניתוח המשחק');
      console.error(error);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {matchData.home_team || 'משחק'} vs {matchData.away_team || 'קבוצה'}
          </h1>
          <p className="text-muted-foreground">{matchData.league}</p>
        </div>

        {/* Auto Analyze Button */}
        <div className="mb-6">
          <Button 
            onClick={handleAutoAnalyze}
            disabled={analyzing}
            className="bg-primary/90 hover:bg-primary"
          >
            <Zap className="w-4 h-4 mr-2" />
            {analyzing ? 'מנתח...' : '⚡ נתח משחק אוטומטי'}
          </Button>
          <p className="text-xs text-muted-foreground mt-2">ימלא שלבים 1-4 + כובשים מ-API</p>
        </div>

        {/* Analysis Tabs */}
        <Tabs value={activeStep} onValueChange={setActiveStep} className="glass border border-border rounded-lg p-6">
          <TabsList className="grid grid-cols-3 md:grid-cols-6 gap-2 bg-card mb-6">
            <TabsTrigger value="step1" className="text-xs">H2H</TabsTrigger>
            <TabsTrigger value="step2" className="text-xs">מומנטום</TabsTrigger>
            <TabsTrigger value="step3" className="text-xs">הרכבים</TabsTrigger>
            <TabsTrigger value="step4" className="text-xs">סטטיסטיקה</TabsTrigger>
            <TabsTrigger value="step5" className="text-xs">שווקים</TabsTrigger>
            <TabsTrigger value="step6" className="text-xs">החלטה</TabsTrigger>
          </TabsList>

          <div className="space-y-6">
            <TabsContent value="step1">
              <Step1 match={matchData} onUpdate={handleStepUpdate} />
            </TabsContent>

            <TabsContent value="step2">
              <Step2 match={matchData} onUpdate={handleStepUpdate} />
            </TabsContent>

            <TabsContent value="step3">
              <Step3 match={matchData} onUpdate={handleStepUpdate} />
            </TabsContent>

            <TabsContent value="step4">
              <Step4 match={matchData} onUpdate={handleStepUpdate} />
            </TabsContent>

            <TabsContent value="step5">
              <Step5 match={matchData} onUpdate={handleStepUpdate} />
            </TabsContent>

            <TabsContent value="step6">
              <Step6 match={matchData} onUpdate={handleStepUpdate} />
            </TabsContent>
          </div>

          {/* Navigation and Save */}
          <div className="flex justify-between mt-8 pt-6 border-t border-border gap-4">
            <Button
              variant="outline"
              onClick={() => {
                const steps = ['step1', 'step2', 'step3', 'step4', 'step5', 'step6'];
                const currentIndex = steps.indexOf(activeStep);
                if (currentIndex > 0) setActiveStep(steps[currentIndex - 1]);
              }}
              disabled={activeStep === 'step1'}
            >
              ← הקודם
            </Button>

            <Button 
              onClick={handleSave}
              className="bg-secondary hover:bg-secondary/80"
            >
              <Save className="w-4 h-4 mr-2" />
              שמור ניתוח
            </Button>

            <Button
              className="bg-primary hover:bg-primary/90"
              onClick={() => {
                const steps = ['step1', 'step2', 'step3', 'step4', 'step5', 'step6'];
                const currentIndex = steps.indexOf(activeStep);
                if (currentIndex < steps.length - 1) setActiveStep(steps[currentIndex + 1]);
              }}
              disabled={activeStep === 'step6'}
            >
              הבא <ArrowRight className="w-4 h-4 mr-2" />
            </Button>
          </div>
        </Tabs>
      </div>
    </div>
  );
}