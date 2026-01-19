import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertSettingsSchema } from "@shared/schema";
import { z } from "zod";

const settingsFormSchema = insertSettingsSchema.extend({
  dailyCapacityMinutes: z.coerce.number().min(60).max(1440),
  startHour: z.coerce.number().min(0).max(23),
  endHour: z.coerce.number().min(0).max(23),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export default function Settings() {
  const { data: settings, isLoading } = useSettings();
  const updateSettings = useUpdateSettings();

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      dailyCapacityMinutes: 240,
      startHour: 9,
      endHour: 21,
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        dailyCapacityMinutes: settings.dailyCapacityMinutes,
        startHour: settings.startHour,
        endHour: settings.endHour,
      });
    }
  }, [settings, form]);

  const onSubmit = (values: SettingsFormValues) => {
    updateSettings.mutate(values);
  };

  if (isLoading) return <div className="p-8 md:pl-72">Loading...</div>;

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8 md:pl-64">
      <header className="px-6 pt-12 pb-6 bg-background sticky top-0 z-10 border-b border-border/40 backdrop-blur-sm">
        <h1 className="text-4xl font-display font-bold text-foreground">
          Settings
        </h1>
      </header>

      <main className="px-6 mt-8 max-w-2xl">
        <Card className="rounded-2xl border-border shadow-sm">
          <CardHeader>
            <CardTitle>Study Preferences</CardTitle>
            <CardDescription>Configure how SmartStudy manages your schedule.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-2">
                <Label>Daily Study Capacity (minutes)</Label>
                <Input 
                  type="number" 
                  {...form.register("dailyCapacityMinutes")}
                  className="rounded-xl h-12"
                />
                <p className="text-xs text-muted-foreground">How many minutes can you effectively study per day?</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Hour (0-23)</Label>
                  <Input 
                    type="number" 
                    {...form.register("startHour")}
                    className="rounded-xl h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Hour (0-23)</Label>
                  <Input 
                    type="number" 
                    {...form.register("endHour")}
                    className="rounded-xl h-12"
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full rounded-xl h-12 mt-4"
                disabled={updateSettings.isPending}
              >
                {updateSettings.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
