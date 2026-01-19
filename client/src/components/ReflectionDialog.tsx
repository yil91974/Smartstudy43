import { useState } from "react";
import { type Task } from "@shared/schema";
import { useUpdateTask } from "@/hooks/use-tasks";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ReflectionDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReflectionDialog({ task, open, onOpenChange }: ReflectionDialogProps) {
  const updateTask = useUpdateTask();
  const { toast } = useToast();
  const [actualDuration, setActualDuration] = useState(task.durationMinutes.toString());
  const [difficulty, setDifficulty] = useState<number>(3);
  const [notes, setNotes] = useState("");
  const [score, setScore] = useState("");
  const [pointsPossible, setPointsPossible] = useState("");

  const handleSubmit = async () => {
    try {
      await updateTask.mutateAsync({
        id: task.id,
        status: "completed",
        completedAt: new Date(),
        actualDurationMinutes: parseInt(actualDuration) || task.durationMinutes,
        difficultyRating: difficulty,
        reflectionNotes: notes,
      });

      if (score && pointsPossible && task.subjectId) {
        await apiRequest("POST", "/api/manual-grades", {
          subjectId: task.subjectId,
          assignmentName: task.title,
          score: parseFloat(score),
          pointsPossible: parseFloat(pointsPossible),
          date: new Date().toISOString(),
        });
        queryClient.invalidateQueries({ queryKey: ["/api/manual-grades"] });
      }

      onOpenChange(false);
    } catch (e) {
      // toast handled in hook
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Task Reflection</DialogTitle>
          <DialogDescription>
            Great job completing "{task.title}"! Take a moment to reflect.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4 overflow-y-auto max-h-[70vh] pr-2">
          <div className="space-y-2">
            <Label>How difficult was it?</Label>
            <div className="flex gap-2 justify-center py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setDifficulty(star)}
                  className="transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star 
                    className={cn(
                      "w-8 h-8 transition-colors",
                      star <= difficulty 
                        ? "fill-yellow-400 text-yellow-400" 
                        : "text-muted-foreground/30"
                    )} 
                  />
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground px-2">
              <span>Easy</span>
              <span>Hard</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Score</Label>
              <Input 
                placeholder="0"
                type="number" 
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="rounded-xl h-12 text-lg"
              />
            </div>
            <div className="space-y-2">
              <Label>Out of</Label>
              <Input 
                placeholder="100"
                type="number" 
                value={pointsPossible}
                onChange={(e) => setPointsPossible(e.target.value)}
                className="rounded-xl h-12 text-lg"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Actual time taken (minutes)</Label>
            <Input 
              type="number" 
              value={actualDuration}
              onChange={(e) => {
                const val = e.target.value;
                if (val === "" || /^\d+$/.test(val)) {
                  setActualDuration(val);
                }
              }}
              className="rounded-xl h-12 text-lg"
            />
          </div>

          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea 
              placeholder="What did you learn? What could be better?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-xl resize-none min-h-[100px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={updateTask.isPending}
            className="rounded-xl px-8"
          >
            {updateTask.isPending ? "Saving..." : "Complete Task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
