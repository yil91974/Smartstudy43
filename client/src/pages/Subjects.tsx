import { useState } from "react";
import { useSubjects, useCreateSubject, useDeleteSubject } from "@/hooks/use-subjects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Trash2, Plus, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const PRESET_COLORS = [
  "#ef4444", // red-500
  "#f97316", // orange-500
  "#eab308", // yellow-500
  "#22c55e", // green-500
  "#06b6d4", // cyan-500
  "#3b82f6", // blue-500
  "#8b5cf6", // violet-500
  "#d946ef", // fuchsia-500
];

const PRESET_SUBJECTS = [
  { name: "Mathematics", color: "#ef4444" },
  { name: "Science", color: "#3b82f6" },
  { name: "History", color: "#f97316" },
  { name: "English", color: "#eab308" },
  { name: "Spanish", color: "#8b5cf6" },
  { name: "French", color: "#d946ef" },
  { name: "Art", color: "#22c55e" },
  { name: "Music", color: "#06b6d4" },
];

export default function Subjects() {
  const { data: subjects, isLoading } = useSubjects();
  const createSubject = useCreateSubject();
  const deleteSubject = useDeleteSubject();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState(PRESET_COLORS[0]);
  const [newSubjectDifficulty, setNewSubjectDifficulty] = useState(3);

  const handleQuickAdd = async (name: string, color: string) => {
    try {
      await createSubject.mutateAsync({ name, color, difficulty: 3 });
    } catch (e) {
      console.error("Failed to quick add subject", e);
    }
  };

  const handleCreate = async () => {
    if (!newSubjectName.trim()) return;
    try {
      await createSubject.mutateAsync({ 
        name: newSubjectName, 
        color: newSubjectColor,
        difficulty: newSubjectDifficulty
      });
      setIsDialogOpen(false);
      setNewSubjectName("");
      setNewSubjectColor(PRESET_COLORS[0]);
      setNewSubjectDifficulty(3);
    } catch (e) {}
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8 md:pl-64">
      <header className="px-6 pt-12 pb-6 bg-background sticky top-0 z-10 border-b border-border/40 backdrop-blur-sm flex justify-between items-center gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">
            Subjects
          </h1>
          <p className="text-muted-foreground mt-1">Manage your classes and goals.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-xl font-semibold gap-2 shadow-sm">
              <Plus className="w-4 h-4" /> Custom Subject
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm rounded-2xl">
            <DialogHeader>
              <DialogTitle>Add Custom Subject</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input 
                  placeholder="e.g. Psychology" 
                  value={newSubjectName} 
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Difficulty (1-5)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <Button
                      key={level}
                      variant={newSubjectDifficulty === level ? "default" : "outline"}
                      className="flex-1 rounded-xl"
                      onClick={() => setNewSubjectDifficulty(level)}
                    >
                      {level}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Color Label</label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewSubjectColor(color)}
                      className={cn(
                        "w-8 h-8 rounded-full transition-transform hover:scale-110",
                        newSubjectColor === color ? "ring-2 ring-offset-2 ring-primary scale-110" : ""
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              <Button 
                onClick={handleCreate} 
                disabled={!newSubjectName.trim() || createSubject.isPending}
                className="w-full rounded-xl mt-4"
              >
                {createSubject.isPending ? "Creating..." : "Create Subject"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <main className="px-6 mt-8 space-y-8">
        {/* Quick Add Section */}
        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Quick Add</h2>
          <div className="flex flex-wrap gap-3">
            {PRESET_SUBJECTS.map((sub) => {
              const alreadyAdded = subjects?.some(s => s.name.toLowerCase() === sub.name.toLowerCase());
              return (
                <Button
                  key={sub.name}
                  variant="outline"
                  size="sm"
                  className={cn(
                    "rounded-xl gap-2 border-dashed h-10",
                    alreadyAdded && "opacity-50 cursor-not-allowed"
                  )}
                  onClick={() => !alreadyAdded && handleQuickAdd(sub.name, sub.color)}
                  disabled={alreadyAdded || createSubject.isPending}
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: sub.color }} />
                  {sub.name}
                  <Plus className="w-3 h-3 opacity-50" />
                </Button>
              );
            })}
          </div>
        </section>

        {/* Your Subjects Section */}
        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Your Subjects</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {subjects?.map((subject) => (
              <Card key={subject.id} className="p-4 rounded-2xl border-border hover-elevate transition-all flex items-center justify-between group bg-card/50">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: subject.color }}
                  >
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-lg leading-none">{subject.name}</span>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Target: {subject.targetGrade}%</span>
                      <span className="text-[10px] text-primary uppercase font-bold tracking-tight px-1.5 py-0.5 bg-primary/10 rounded-md">Diff: {subject.difficulty}/5</span>
                    </div>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => {
                    if (confirm("Delete this subject?")) deleteSubject.mutate(subject.id);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </Card>
            ))}
          </div>

          {subjects?.length === 0 && !isLoading && (
            <div className="text-center py-20 text-muted-foreground bg-muted/20 rounded-3xl border-2 border-dashed">
              <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-medium">No subjects added yet.</p>
              <p className="text-xs">Quick add a subject above or create a custom one.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
