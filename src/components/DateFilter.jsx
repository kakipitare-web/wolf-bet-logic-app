import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from 'lucide-react';
import { format, subDays, parseISO } from 'date-fns';
import { he } from 'date-fns/locale';

export default function DateFilter({ onDateChange, selectedDate }) {
  const [showDatePicker, setShowDatePicker] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  const dayBeforeYesterday = format(subDays(new Date(), 2), 'yyyy-MM-dd');

  const handleDateSelect = (date) => {
    onDateChange(date);
    setShowDatePicker(false);
  };

  const getDateLabel = (dateStr) => {
    if (dateStr === today) return 'היום';
    if (dateStr === yesterday) return 'אתמול';
    if (dateStr === dayBeforeYesterday) return 'שלשום';
    try {
      return format(parseISO(dateStr), 'd MMM', { locale: he });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        <Button
          size="sm"
          variant={selectedDate === today ? 'default' : 'outline'}
          onClick={() => handleDateSelect(today)}
          className="text-xs"
        >
          היום
        </Button>
        <Button
          size="sm"
          variant={selectedDate === yesterday ? 'default' : 'outline'}
          onClick={() => handleDateSelect(yesterday)}
          className="text-xs"
        >
          אתמול
        </Button>
        <Button
          size="sm"
          variant={selectedDate === dayBeforeYesterday ? 'default' : 'outline'}
          onClick={() => handleDateSelect(dayBeforeYesterday)}
          className="text-xs"
        >
          שלשום
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowDatePicker(!showDatePicker)}
          className="text-xs"
        >
          <Calendar className="w-3 h-3 mr-1" />
          תאריך מותאם
        </Button>
      </div>

      {showDatePicker && (
        <div className="glass border border-border rounded-lg p-3">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateSelect(e.target.value)}
            className="text-sm"
          />
        </div>
      )}

      {selectedDate && (
        <p className="text-xs text-muted-foreground">
          משחקים בתאריך: <span className="font-semibold">{getDateLabel(selectedDate)}</span>
        </p>
      )}
    </div>
  );
}