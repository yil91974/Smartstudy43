import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useSubjects } from "@/hooks/use-subjects";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2, Calendar as CalendarIcon, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { type AIScheduleResponse } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

export default function Schedule() {
  const { data: subjects } = useSubjects();
  const { toast } = useToast();
  const [availability, setAvailability] = useState([{ day: "Monday", startTime: "09:00", endTime: "17:00" }]);

  const generateSchedule = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.ai.generateSchedule.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          availability,
        }),
      });
      if (!res.ok) throw new Error("Failed to generate schedule");
      return res.json() as Promise<AIScheduleResponse>;
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Could not generate your schedule. Please try again.",
        variant: "destructive",
      });
    }
  });

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8 md:pl-64">
      <header className="px-6 pt-12 pb-6 bg-background sticky top-0 z-10 border-b border-border/40 backdrop-blur-sm">
        <h1 className="text-4xl font-display font-bold text-foreground mb-2 flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-primary" />
          AI Schedule Builder
        </h1>
        <p className="text-muted-foreground">Smart time allocation based on your goals and grades.</p>
      </header>

      <main className="px-6 mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-6">
          <Card className="rounded-2xl border-none shadow-sm bg-card/50">
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>How much time do you have?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {availability.map((a, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-muted/20 border border-border/50">
                  <div className="col-span-2">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Day</Label>
                    <Select 
                      value={a.day} 
                      onValueChange={val => {
                        const next = [...availability];
                        next[i].day = val;
                        setAvailability(next);
                      }}
                    >
                      <SelectTrigger className="rounded-xl h-10">
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                      <SelectContent>
                        {DAYS_OF_WEEK.map(day => (
                          <SelectItem key={day} value={day}>{day}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Start</Label>
                    <Input 
                      type="time" 
                      value={a.startTime} 
                      onChange={e => {
                        const next = [...availability];
                        next[i].startTime = e.target.value;
                        setAvailability(next);
                      }}
                      className="rounded-xl h-10"
                    />
                  </div>
                  <div className="relative">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">End</Label>
                    <div className="flex gap-2">
                      <Input 
                        type="time" 
                        value={a.endTime} 
                        onChange={e => {
                          const next = [...availability];
                          next[i].endTime = e.target.value;
                          setAvailability(next);
                        }}
                        className="rounded-xl h-10"
                      />
                      {availability.length > 1 && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-10 w-10 text-muted-foreground hover:text-destructive"
                          onClick={() => setAvailability(availability.filter((_, idx) => idx !== i))}
                        >
                          <Clock className="w-4 h-4 rotate-45" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <Button 
                variant="outline" 
                className="w-full rounded-xl"
                disabled={availability.length >= 7}
                onClick={() => {
                  const usedDays = availability.map(a => a.day);
                  const nextDay = DAYS_OF_WEEK.find(d => !usedDays.includes(d)) || DAYS_OF_WEEK[0];
                  setAvailability([...availability, { day: nextDay, startTime: "09:00", endTime: "17:00" }]);
                }}
              >
                Add Availability
              </Button>
            </CardContent>
          </Card>

          <Button 
            className="w-full rounded-2xl h-14 text-lg font-bold gap-2 shadow-lg shadow-primary/20"
            disabled={generateSchedule.isPending}
            onClick={() => generateSchedule.mutate()}
          >
            {generateSchedule.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            Generate Schedule
          </Button>
        </div>

        <div className="lg:col-span-8">
          {generateSchedule.data ? (
            <div className="space-y-6">
              <Card className="rounded-2xl border-none shadow-sm bg-primary/5 border border-primary/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <AlertCircle className="w-5 h-5" />
                    Prioritization Logic
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{generateSchedule.data.priorityExplanation}</p>
                </CardContent>
              </Card>

              <div className="space-y-8">
                {generateSchedule.data.days.map((day, i) => (
                  <div key={i} className="space-y-4">
                    <h3 className="text-xl font-display font-bold flex items-center gap-2 text-foreground/80">
                      <CalendarIcon className="w-5 h-5 text-muted-foreground" />
                      {day.date}
                    </h3>
                    <div className="grid gap-3">
                      {day.blocks.map(block => (
                        <div 
                          key={block.id}
                          className={cn(
                            "p-4 rounded-2xl border flex items-start gap-4 transition-all hover:shadow-md",
                            block.type === "study" ? "bg-card border-primary/20" : 
                            block.type === "break" ? "bg-muted/30 border-transparent" : "bg-card/50 border-border"
                          )}
                        >
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            block.type === "study" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          )}>
                            {block.type === "study" ? <Sparkles className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                              <h4 className="font-bold">{block.title}</h4>
                              <span className="text-xs font-mono text-muted-foreground">
                                {block.startTime} - {block.endTime}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">{block.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-border rounded-3xl opacity-50">
              <CalendarIcon className="w-12 h-12 mb-4 text-muted-foreground" />
              <h3 className="text-lg font-bold mb-2">No Schedule Generated</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Fill in your availability to generate a personalized study plan.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
