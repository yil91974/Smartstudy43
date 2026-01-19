import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertManualGradeSchema, type InsertManualGrade } from "@shared/schema";
import { useSubjects } from "@/hooks/use-subjects";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GraduationCap } from "lucide-react";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function ManualGradeDialog() {
  const [open, setOpen] = useState(false);
  const { data: subjects } = useSubjects();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertManualGrade>({
    resolver: zodResolver(insertManualGradeSchema),
    defaultValues: {
      subjectId: 0,
      assignment: "",
      score: 0,
      pointsPossible: 100,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        subjectId: subjects?.[0]?.id || 0,
        assignment: "",
        score: 0,
        pointsPossible: 100,
      });
    }
  }, [open, subjects, form]);

  const addGrade = useMutation({
    mutationFn: async (values: InsertManualGrade) => {
      const res = await fetch(api.grades.addManual.path, {
        method: api.grades.addManual.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error("Failed to add grade");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.grades.summary.path] });
      setOpen(false);
      form.reset();
      toast({ title: "Success", description: "Grade added successfully" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 rounded-xl">
          <GraduationCap className="w-4 h-4" />
          Add Grade
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Manual Grade Entry</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => addGrade.mutate(v))} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="subjectId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <Select onValueChange={(v) => field.onChange(parseInt(v))} value={field.value?.toString()}>
                    <FormControl>
                      <SelectTrigger className="rounded-xl h-12">
                        <SelectValue placeholder="Select Subject" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {subjects?.map((s) => (
                        <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="assignment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assignment Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Midterm, Quiz 1, etc." className="rounded-xl h-12" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="score"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Score</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="0"
                        className="rounded-xl h-12" 
                        {...field} 
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          field.onChange(isNaN(val) ? 0 : val);
                        }} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pointsPossible"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Out of</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="0"
                        className="rounded-xl h-12" 
                        {...field} 
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          field.onChange(isNaN(val) ? 0 : val);
                        }} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button type="submit" className="w-full rounded-xl h-12" disabled={addGrade.isPending}>
              {addGrade.isPending ? "Saving..." : "Save Grade"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
