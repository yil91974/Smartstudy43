import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertTaskSchema, type InsertTask } from "@shared/schema";
import { useCreateTask } from "@/hooks/use-tasks";
import { useSubjects } from "@/hooks/use-subjects";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Sparkles, Loader2 } from "lucide-react";
import { z } from "zod";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

const formSchema = insertTaskSchema.extend({
  subjectId: z.coerce.number().optional(),
  durationMinutes: z.coerce.number().min(1, "Duration required"),
  priority: z.coerce.number().min(1).max(3),
  dueDate: z.string().transform((str) => new Date(str)), 
});

type FormValues = z.infer<typeof formSchema>;

export function CreateTaskDialog({ quickAddData, onOpenChange, open: externalOpen }: { quickAddData?: any, onOpenChange?: (open: boolean) => void, open?: boolean }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  
  const createTask = useCreateTask();
  const { data: subjects } = useSubjects();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      durationMinutes: 30,
      priority: 2,
      status: "todo",
      dueDate: new Date(Date.now() + 3600000).toISOString().slice(0, 16) as any,
    },
  });

  // Effect to handle quickAddData
  useEffect(() => {
    if (quickAddData) {
      const subject = subjects?.find(s => s.name.toLowerCase() === quickAddData.subject?.toLowerCase());
      form.reset({
        title: quickAddData.title || "",
        description: quickAddData.tags?.join(", ") || "",
        durationMinutes: quickAddData.estimatedMinutes || 30,
        priority: quickAddData.difficulty > 3 ? 3 : quickAddData.difficulty > 1 ? 2 : 1,
        status: "todo",
        dueDate: quickAddData.dueDate ? new Date(quickAddData.dueDate).toISOString().slice(0, 16) : new Date(Date.now() + 3600000).toISOString().slice(0, 16) as any,
        subjectId: subject?.id,
      });
    }
  }, [quickAddData, subjects, form]);

  const [newSubjectDifficulty, setNewSubjectDifficulty] = useState(3);

  const onSubmit = async (values: FormValues) => {
    try {
      await createTask.mutateAsync({
        ...values,
        difficultyRating: newSubjectDifficulty,
      } as unknown as InsertTask);
      setOpen(false);
      form.reset();
      setNewSubjectDifficulty(3);
    } catch (e) {
      toast({
        title: "Error",
        description: "Failed to create task",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {!externalOpen && (
          <Button size="icon" className="h-14 w-14 rounded-full shadow-lg shadow-primary/30 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 fixed bottom-20 right-4 md:bottom-8 md:right-8 z-40 bg-gradient-to-r from-primary to-primary/90">
            <Plus className="w-6 h-6" strokeWidth={3} />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            {quickAddData && <Sparkles className="w-5 h-5 text-primary" />}
            {quickAddData ? "AI Generated Task" : "New Assignment"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Math Homework, Essay, etc." className="rounded-xl h-12" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel>Assignment Difficulty (1-5)</FormLabel>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((level) => (
                  <Button
                    key={level}
                    type="button"
                    variant={newSubjectDifficulty === level ? "default" : "outline"}
                    className="flex-1 rounded-xl h-10"
                    onClick={() => setNewSubjectDifficulty(level)}
                  >
                    {level}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="subjectId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl h-12">
                          <SelectValue placeholder="Select..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subjects?.map((s) => (
                          <SelectItem key={s.id} value={s.id.toString()}>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                              {s.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value.toString()}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl h-12">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">Low</SelectItem>
                        <SelectItem value="2">Medium</SelectItem>
                        <SelectItem value="3">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" className="rounded-xl h-12 block w-full" {...field} value={field.value as any} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="durationMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (min)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        className="rounded-xl h-12" 
                        {...field} 
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          field.onChange(isNaN(val) ? "" : val);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Details about the assignment..." className="rounded-xl resize-none" {...field} value={field.value || ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              className="w-full rounded-xl h-12 text-lg font-semibold mt-4"
              disabled={createTask.isPending}
            >
              {createTask.isPending ? "Creating..." : "Add Assignment"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
