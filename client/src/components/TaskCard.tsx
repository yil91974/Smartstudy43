import { useState } from "react";
import { type Task, type Subject } from "@shared/schema";
import { format } from "date-fns";
import { Clock, AlertCircle, CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReflectionDialog } from "./ReflectionDialog";
import { Badge } from "@/components/ui/badge";

interface TaskCardProps {
  task: Task;
  subject?: Subject;
  compact?: boolean;
}

export function TaskCard({ task, subject, compact = false }: TaskCardProps) {
  const [showReflection, setShowReflection] = useState(false);

  const priorityColors = {
    1: "bg-blue-100 text-blue-700 border-blue-200", // Low
    2: "bg-orange-100 text-orange-700 border-orange-200", // Medium
    3: "bg-red-100 text-red-700 border-red-200", // High
  };

  const priorityLabels = { 1: "Low", 2: "Medium", 3: "High" };
  const isCompleted = task.status === "completed";

  return (
    <>
      <div className={cn(
        "group relative bg-card rounded-2xl border border-border p-4 transition-all duration-300 hover:shadow-md hover:border-primary/20",
        isCompleted && "opacity-60 bg-muted/30"
      )}>
        <div className="flex items-start gap-4">
          <button 
            onClick={() => !isCompleted && setShowReflection(true)}
            className={cn(
              "mt-1 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200",
              isCompleted 
                ? "bg-green-500 border-green-500 text-white" 
                : "border-muted-foreground/30 text-transparent hover:border-primary hover:text-primary/20"
            )}
            disabled={isCompleted}
          >
            <CheckCircle2 className="w-4 h-4" strokeWidth={3} />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {subject && (
                <span 
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: subject.color }}
                >
                  {subject.name}
                </span>
              )}
              <div className={cn(
                "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border",
                priorityColors[task.priority as 1|2|3] || priorityColors[1]
              )}>
                {priorityLabels[task.priority as 1|2|3]}
              </div>
              {task.difficultyRating && (
                <div className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border bg-primary/10 text-primary border-primary/20">
                  Diff: {task.difficultyRating}/5
                </div>
              )}
            </div>

            <h3 className={cn(
              "font-display font-semibold text-lg leading-tight mb-1 truncate",
              isCompleted && "line-through text-muted-foreground"
            )}>
              {task.title}
            </h3>

            {!compact && task.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                {task.description}
              </p>
            )}

            <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{task.durationMinutes} min</span>
              </div>
              
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Due {format(new Date(task.dueDate), "MMM d, h:mm a")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ReflectionDialog 
        task={task} 
        open={showReflection} 
        onOpenChange={setShowReflection} 
      />
    </>
  );
}
