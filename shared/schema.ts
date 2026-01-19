import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  targetGrade: integer("target_grade").default(90).notNull(),
  efficiency: text("efficiency").default("1.0").notNull(), // points per hour as string for precision
  difficulty: integer("difficulty").default(3).notNull(), // 1-5 scale
});

export const manualGrades = pgTable("manual_grades", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  assignment: text("assignment").notNull(),
  score: integer("score").notNull(),
  pointsPossible: integer("points_possible").notNull(),
  date: timestamp("date").defaultNow().notNull(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subjectId: integer("subject_id").references(() => subjects.id),
  description: text("description"),
  dueDate: timestamp("due_date").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  priority: integer("priority").default(1),
  status: text("status", { enum: ["todo", "in_progress", "completed"] }).default("todo").notNull(),
  difficultyRating: integer("difficulty_rating"),
  actualDurationMinutes: integer("actual_duration_minutes"),
  reflectionNotes: text("reflection_notes"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  tags: text("tags").array(),
});

export const insertManualGradeSchema = createInsertSchema(manualGrades).omit({ id: true, date: true }).extend({
  score: z.coerce.number().min(0),
  pointsPossible: z.coerce.number().min(1),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  dailyCapacityMinutes: integer("daily_capacity_minutes").default(240).notNull(), // default 4 hours
  startHour: integer("start_hour").default(9).notNull(), // 9 AM
  endHour: integer("end_hour").default(21).notNull(), // 9 PM
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({ id: true, createdAt: true });
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

// === SCHEMAS ===

export const insertSubjectSchema = createInsertSchema(subjects).omit({ id: true }).extend({
  targetGrade: z.coerce.number().min(0).max(100),
});
export const insertTaskSchema = createInsertSchema(tasks).omit({ 
  id: true, 
  createdAt: true, 
  completedAt: true 
});
export const insertSettingsSchema = createInsertSchema(settings).omit({ id: true });

// === EXPLICIT TYPES ===

export type Subject = typeof subjects.$inferSelect;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;

// API Request Types
export type CreateTaskRequest = InsertTask;
export type UpdateTaskRequest = Partial<InsertTask>;

// Response Types
export type TaskWithSubject = Task & { subject?: Subject };

// AI Schedule Builder Types
export const scheduleBlockSchema = z.object({
  id: z.string(),
  type: z.enum(["study", "break", "work"]),
  title: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  description: z.string(),
});

export const aiScheduleResponseSchema = z.object({
  summary: z.string(),
  days: z.array(z.object({
    date: z.string(),
    blocks: z.array(scheduleBlockSchema),
  })),
  priorityExplanation: z.string(),
});

export type AIScheduleResponse = z.infer<typeof aiScheduleResponseSchema>;
