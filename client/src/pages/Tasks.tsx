import { useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useSubjects } from "@/hooks/use-subjects";
import { TaskCard } from "@/components/TaskCard";
import { CreateTaskDialog } from "@/components/CreateTaskDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export default function Tasks() {
  const [filter, setFilter] = useState<"todo" | "completed">("todo");
  const { data: tasks, isLoading } = useTasks({ status: filter === "todo" ? "todo" : "completed" });
  const { data: subjects } = useSubjects();
  const { toast } = useToast();
  
  const [isParsing, setIsParsing] = useState(false);
  const [aiTaskData, setAiTaskData] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [quickAddText, setQuickAddText] = useState("");

  const getSubject = (subjectId: number | null) => subjects?.find(s => s.id === subjectId);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddText.trim()) return;

    setIsParsing(true);
    try {
      const res = await fetch(api.ai.parseTask.path, {
        method: api.ai.parseTask.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: quickAddText }),
      });
      
      if (!res.ok) throw new Error("Failed to parse");
      
      const data = await res.json();
      setAiTaskData(data);
      setIsDialogOpen(true);
      setQuickAddText("");
      
      if (data.studyTip) {
        toast({
          title: "AI Study Tip",
          description: data.studyTip,
        });
      }
    } catch (err) {
      toast({
        title: "Quick Add Error",
        description: "Could not parse your task. Try manual entry.",
        variant: "destructive",
      });
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8">
      <header className="px-6 pt-12 pb-6 bg-background sticky top-0 z-10 border-b border-border/40 backdrop-blur-sm">
        <h1 className="text-4xl font-display font-bold text-foreground mb-4">
          All Tasks
        </h1>

        <form onSubmit={handleQuickAdd} className="flex gap-2 mb-6 max-w-2xl">
          <div className="relative flex-1">
            <Input
              placeholder="Quick add: Calc test Friday, 2 hours..."
              value={quickAddText}
              onChange={(e) => setQuickAddText(e.target.value)}
              className="rounded-xl h-12 pl-4 pr-10 bg-muted/30 border-none"
              disabled={isParsing}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {isParsing ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                <Sparkles className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
          </div>
          <Button type="submit" disabled={isParsing || !quickAddText.trim()} className="rounded-xl h-12 px-6">
            Parse
          </Button>
        </form>

        <Tabs value={filter} onValueChange={(v) => setFilter(v as any)} className="w-full max-w-md">
          <TabsList className="grid w-full grid-cols-2 rounded-xl h-10 bg-muted/50 p-1">
            <TabsTrigger value="todo" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">To Do</TabsTrigger>
            <TabsTrigger value="completed" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">Completed</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <main className="px-6 mt-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
          </div>
        ) : tasks?.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">No tasks found in this category.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tasks?.map((task) => (
              <TaskCard 
                key={task.id} 
                task={task} 
                subject={getSubject(task.subjectId)} 
              />
            ))}
          </div>
        )}
      </main>

      <CreateTaskDialog 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        quickAddData={aiTaskData} 
      />
    </div>
  );
}
