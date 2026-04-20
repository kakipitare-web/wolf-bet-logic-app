import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import AnalysisStep1 from '../components/analysis/Step1';
import AnalysisStep2 from '../components/analysis/Step2';
import AnalysisStep3 from '../components/analysis/Step3';
import AnalysisStep4 from '../components/analysis/Step4';
import AnalysisStep5 from '../components/analysis/Step5';
import AnalysisStep6 from '../components/analysis/Step6';

export default function MatchAnalysis() {
  const { matchId } = useParams();
  const [activeStep, setActiveStep] = useState('step1');

  const { data: match = {}, isLoading } = useQuery({
    queryKey: ['match', matchId],
    queryFn: async () => {
      const result = await base44.functions.invoke('analyzeMatch', {
        match_id: matchId
      });
      return result.data;
    }
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {match.home_team || 'משחק'} vs {match.away_team || 'קבוצה'}
          </h1>
          <p className="text-muted-foreground">{match.league}</p>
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
              <AnalysisStep1 match={match} onUpdate={() => {}} />
            </TabsContent>

            <TabsContent value="step2">
              <AnalysisStep2 match={match} onUpdate={() => {}} />
            </TabsContent>

            <TabsContent value="step3">
              <AnalysisStep3 match={match} onUpdate={() => {}} />
            </TabsContent>

            <TabsContent value="step4">
              <AnalysisStep4 match={match} onUpdate={() => {}} />
            </TabsContent>

            <TabsContent value="step5">
              <AnalysisStep5 match={match} onUpdate={() => {}} />
            </TabsContent>

            <TabsContent value="step6">
              <AnalysisStep6 match={match} onUpdate={() => {}} />
            </TabsContent>
          </div>

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t border-border">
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