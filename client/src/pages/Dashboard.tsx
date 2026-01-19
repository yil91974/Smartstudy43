import { useTodaysSchedule, useTasks } from "@/hooks/use-tasks";
import { useSubjects } from "@/hooks/use-subjects";
import { TaskCard } from "@/components/TaskCard";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import { ManualGradeDialog } from "@/components/ManualGradeDialog";
import { format } from "date-fns";
import { Sun, CalendarDays, CheckCircle2, GraduationCap, Clock, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function Dashboard() {
  const { data: schedule, isLoading } = useTodaysSchedule();
  const { data: subjects } = useSubjects();
  const { data: tips } = useQuery<string[]>({
    queryKey: ["/api/ai/tips"],
  });
  const { data: gradeSummary } = useQuery<any[]>({ 
    queryKey: [api.grades.summary.path],
    queryFn: async () => {
      const res = await fetch(api.grades.summary.path);
      if (!res.ok) throw new Error("Failed to fetch grades");
      return res.json();
    },
    staleTime: 30000, // 30 seconds
  });

  // Helper to find subject for a task
  const getSubject = (subjectId: number | null) => subjects?.find(s => s.id === subjectId);

  const pendingTasks = schedule?.filter(t => t.status !== "completed") || [];
  const completedTasks = schedule?.filter(t => t.status === "completed") || [];

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8">
      <header className="px-6 pt-12 pb-6 bg-background sticky top-0 z-10 border-b border-border/40 backdrop-blur-sm">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-muted-foreground font-medium mb-1 flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              {format(new Date(), "EEEE, MMMM do")}
            </p>
            <h1 className="text-4xl font-display font-bold text-foreground">
              Today's Plan
            </h1>
          </div>
          <ManualGradeDialog />
        </div>
      </header>

      <main className="px-6 space-y-8 mt-4">
        {tips && tips.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {tips.map((tip, i) => (
              <Card key={i} className="rounded-2xl bg-primary/5 border-primary/10 border shadow-none hover-elevate transition-all">
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-sm font-medium leading-tight">{tip}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {gradeSummary && gradeSummary.length > 0 && (
          <section>
            <h2 className="text-xl font-display font-semibold mb-4 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-primary" />
              Grade Insights
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {gradeSummary.map((subject) => (
                <Card key={subject.subjectId} className="rounded-2xl border-none shadow-sm bg-card/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex justify-between">
                      {subject.subjectName}
                      <span className="text-primary">{subject.currentGrade}%</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Progress value={subject.currentGrade} className="h-2" />
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>Target: {subject.targetGrade}% • Rec: {subject.recommendedMinutes}m/week</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
        ) : schedule?.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sun className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">You're Free!</h2>
            <p className="text-muted-foreground max-w-xs mx-auto">
              No tasks scheduled for today. Enjoy your time off or add a new assignment.
            </p>
          </div>
        ) : (
          <>
            {/* Pending Tasks */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-display font-semibold">Up Next</h2>
                <span className="text-sm text-muted-foreground font-medium bg-muted px-3 py-1 rounded-full">
                  {pendingTasks.length} tasks
                </span>
              </div>
              
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
                {pendingTasks.length > 0 ? (
                  pendingTasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <TaskCard 
                        task={task} 
                        subject={getSubject(task.subjectId)} 
                      />
                    </motion.div>
                  ))
                ) : (
                  <div className="col-span-full py-10 text-center border-2 border-dashed border-border rounded-2xl">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-green-500 mb-2" />
                    <p className="font-medium">All caught up!</p>
                  </div>
                )}
              </div>
            </section>

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
              <section className="space-y-4 pt-4 border-t border-border/50">
                <h2 className="text-xl font-display font-semibold text-muted-foreground">Completed</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 opacity-75 grayscale-[0.3]">
                  {completedTasks.map((task) => (
                    <TaskCard 
                      key={task.id} 
                      task={task} 
                      subject={getSubject(task.subjectId)} 
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <CreateTaskDialog />
    </div>
  );
}
