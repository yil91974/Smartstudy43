import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { callOpenAI } from "./ai/openai";
import { insertTaskSchema, insertSubjectSchema, insertSettingsSchema, insertManualGradeSchema, aiScheduleResponseSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === TASKS ===
  app.get(api.tasks.list.path, async (req, res) => {
    const tasks = await storage.getTasks();
    const status = req.query.status as string;
    
    if (status) {
      const filtered = tasks.filter(t => t.status === status);
      return res.json(filtered);
    }
    
    res.json(tasks);
  });

  app.post(api.tasks.create.path, async (req, res) => {
    try {
      // Handle date coercion from string
      const body = {
        ...req.body,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
        durationMinutes: req.body.durationMinutes !== undefined ? Number(req.body.durationMinutes) : undefined,
        priority: req.body.priority !== undefined ? Number(req.body.priority) : 1
      };
      
      const input = insertTaskSchema.parse(body);
      const task = await storage.createTask(input);
      res.status(201).json(task);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error(err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.tasks.get.path, async (req, res) => {
    const task = await storage.getTask(Number(req.params.id));
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  });

  app.patch(api.tasks.update.path, async (req, res) => {
    try {
      const task = await storage.getTask(Number(req.params.id));
      if (!task) return res.status(404).json({ message: "Task not found" });

      const body = { ...req.body };
      if (body.dueDate) body.dueDate = new Date(body.dueDate);
      if (body.durationMinutes !== undefined) body.durationMinutes = Number(body.durationMinutes);
      if (body.priority !== undefined) body.priority = Number(body.priority);
      
      const input = insertTaskSchema.partial().parse(body);
      const updated = await storage.updateTask(task.id, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.tasks.delete.path, async (req, res) => {
    await storage.deleteTask(Number(req.params.id));
    res.status(204).send();
  });

  // === SUBJECTS ===
  app.get(api.subjects.list.path, async (req, res) => {
    const subjects = await storage.getSubjects();
    res.json(subjects);
  });

  app.post(api.subjects.create.path, async (req, res) => {
    try {
      const body = {
        ...req.body,
        targetGrade: req.body.targetGrade !== undefined ? Number(req.body.targetGrade) : 90,
        efficiency: req.body.efficiency !== undefined ? String(req.body.efficiency) : "1.0"
      };
      const input = insertSubjectSchema.parse(body);
      const subject = await storage.createSubject(input);
      res.status(201).json(subject);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error(err);
      res.status(400).json({ message: "Invalid subject data" });
    }
  });

  app.delete(api.subjects.delete.path, async (req, res) => {
    await storage.deleteSubject(Number(req.params.id));
    res.status(204).send();
  });

  // === SETTINGS ===
  app.get(api.settings.get.path, async (req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.post(api.settings.update.path, async (req, res) => {
    try {
      const input = insertSettingsSchema.parse(req.body);
      const settings = await storage.updateSettings(input);
      res.json(settings);
    } catch (err) {
      res.status(400).json({ message: "Invalid settings data" });
    }
  });

  // === GRADES ===
  app.post(api.grades.addManual.path, async (req, res) => {
    try {
      const input = insertManualGradeSchema.parse(req.body);
      const grade = await storage.createManualGrade(input);
      res.status(201).json(grade);
    } catch (err) {
      res.status(400).json({ message: "Invalid grade data" });
    }
  });

  app.get(api.grades.summary.path, async (req, res) => {
    const allSubjects = await storage.getSubjects();
    const allGrades = await storage.getManualGrades();
    
    const summary = allSubjects.map(subject => {
      const subjectGrades = allGrades.filter(g => g.subjectId === subject.id);
      
      let currentGrade = 100;
      if (subjectGrades.length > 0) {
        const totalScore = subjectGrades.reduce((acc, g) => acc + g.score, 0);
        const totalPossible = subjectGrades.reduce((acc, g) => acc + g.pointsPossible, 0);
        currentGrade = (totalScore / totalPossible) * 100;
      }

      const efficiency = parseFloat(subject.efficiency || "1.0");
      const requiredPoints = Math.max(0, subject.targetGrade - currentGrade);
      const hoursNeeded = requiredPoints / Math.max(0.25, efficiency);
      const recommendedMinutes = Math.min(Math.max(hoursNeeded * 60, 30), 600);

      return {
        subjectId: subject.id,
        subjectName: subject.name,
        currentGrade: Math.round(currentGrade * 10) / 10,
        targetGrade: subject.targetGrade,
        recommendedMinutes: Math.round(recommendedMinutes),
      };
    });

    res.json(summary);
  });

  // === AI ===
  app.post(api.ai.parseTask.path, async (req, res) => {
    try {
      const { text } = req.body;
      const schema = z.object({
        title: z.string(),
        subject: z.string().nullable(),
        dueDate: z.string().nullable(),
        difficulty: z.number(),
        estimatedMinutes: z.number(),
        tags: z.array(z.string()),
        studyTip: z.string().optional(),
      });

      const prompt = `Extract task details from this text: "${text}". 
      Return JSON with fields: title, subject, dueDate (ISO or null), difficulty (1-5), estimatedMinutes (number), tags (array of strings), and studyTip (a short, 1-sentence helpful study tip for this specific type of task).`;

      const result = await callOpenAI(prompt, schema);
      res.json(result);
    } catch (err) {
      console.error("AI parsing error:", err);
      res.status(500).json({ message: "AI parsing failed" });
    }
  });

  app.get("/api/ai/tips", async (req, res) => {
    try {
      const schema = z.object({
        tips: z.array(z.string()),
      });
      const prompt = "Generate 3 short, motivational, and practical study tips for a student productivity app. Keep them under 15 words each.";
      const result = await callOpenAI(prompt, schema);
      res.json(result.tips);
    } catch (err) {
      res.json(["Consistency is key.", "Break big tasks into small steps.", "Take regular breaks."]);
    }
  });

  app.post(api.ai.generateSchedule.path, async (req, res) => {
    try {
      const { availability } = req.body;
      const allTasks = await storage.getTasks();
      const todoTasks = allTasks.filter(t => t.status === 'todo');
      const allSubjects = await storage.getSubjects();
      const allGrades = await storage.getManualGrades();

      const context = {
        availability,
        grades: allSubjects.map(subject => {
          const subjectGrades = allGrades.filter(g => g.subjectId === subject.id);
          let currentGrade = 100;
          if (subjectGrades.length > 0) {
            const totalScore = subjectGrades.reduce((acc, g) => acc + g.score, 0);
            const totalPossible = subjectGrades.reduce((acc, g) => acc + g.pointsPossible, 0);
            currentGrade = (totalScore / totalPossible) * 100;
          }
          return {
            subject: subject.name,
            currentGrade: Math.round(currentGrade * 10) / 10,
            targetGrade: subject.targetGrade,
            difficultyRating: subject.difficulty
          };
        }),
        tasks: todoTasks.map(t => ({
          title: t.title,
          subject: allSubjects.find(s => s.id === t.subjectId)?.name,
          dueDate: t.dueDate,
          priority: t.priority,
          estimatedMinutes: t.durationMinutes,
          difficultyRating: t.difficultyRating
        }))
      };

      const prompt = `Generate a personalized study schedule based on this context: ${JSON.stringify(context)}.
      Urgency is determined by dueDate. Risk is higher for lower grades and higher difficulty ratings.
      Requirements:
      - Respect availability limits.
      - Max study block is 90 minutes followed by a break.
      - Increase time for classes where the current grade is below target OR difficulty is high (4-5).
      - Prioritize assignments with higher difficulty ratings.
      Return a JSON object following this schema:
      {
        "summary": "Short overview",
        "days": [
          {
            "date": "YYYY-MM-DD",
            "blocks": [
              { "id": "uuid", "type": "study" | "break" | "work", "title": "...", "startTime": "HH:mm", "endTime": "HH:mm", "description": "..." }
            ]
          }
        ],
        "priorityExplanation": "Briefly explain prioritization"
      }`;

      try {
        const result = await callOpenAI(prompt, aiScheduleResponseSchema);
        res.json(result);
      } catch (aiError) {
        console.warn("AI Schedule generation failed, falling back to local logic:", aiError);
        
        // Local Fallback Logic
        const days = availability.map((avail: any) => {
          const blocks = [];
          let currentHour = parseInt(avail.startTime.split(':')[0]);
          let currentMin = parseInt(avail.startTime.split(':')[1]);
          const endHour = parseInt(avail.endTime.split(':')[0]);
          
          // Sort tasks by priority and difficulty
          const sortedTasks = [...context.tasks].sort((a, b) => {
            const aScore = (a.priority || 1) * (a.difficultyRating || 3);
            const bScore = (b.priority || 1) * (b.difficultyRating || 3);
            return bScore - aScore;
          });
          
          for (const task of sortedTasks.slice(0, 3)) {
            if (currentHour >= endHour) break;
            
            const startStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
            // Adjust study duration based on difficulty: 90 mins for hard, 60 for medium, 45 for easy
            const diff = task.difficultyRating || 3;
            const durationMins = diff >= 4 ? 90 : diff === 3 ? 60 : 45;
            
            let endH = currentHour;
            let endM = currentMin + durationMins;
            while (endM >= 60) { endH += 1; endM -= 60; }
            
            if (endH > endHour || (endH === endHour && endM > 0)) {
               endH = endHour;
               endM = 0;
            }

            const endStr = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
            
            blocks.push({
              id: Math.random().toString(36).substr(2, 9),
              type: "study" as const,
              title: `Study: ${task.title}`,
              startTime: startStr,
              endTime: endStr,
              description: `Focus on ${task.subject || 'general'} material. Duration adjusted for difficulty level ${diff}/5.`
            });
            
            currentHour = endH;
            currentMin = endM;
            
            // Add a break
            if (currentHour < endHour) {
              const breakStart = endStr;
              currentMin += 15;
              if (currentMin >= 60) { currentHour += 1; currentMin -= 60; }
              const breakEnd = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
              
              blocks.push({
                id: Math.random().toString(36).substr(2, 9),
                type: "break" as const,
                title: "Rest Break",
                startTime: breakStart,
                endTime: breakEnd,
                description: "Stretch and hydrate."
              });
            }
          }
          
          return {
            date: avail.day,
            blocks
          };
        });

        res.json({
          summary: "Generated using local optimization (AI offline)",
          days,
          priorityExplanation: "Tasks were prioritized based on your subject priorities and deadline urgency."
        });
      }
    } catch (err) {
      console.error("AI schedule generation error:", err);
      res.status(500).json({ message: "AI schedule generation failed" });
    }
  });

  // === SCHEDULE (AI-Lite Logic) ===
  app.get(api.schedule.generate.path, async (req, res) => {
    const allTasks = await storage.getTasks();
    const todoTasks = allTasks.filter(t => t.status === 'todo');
    const settings = await storage.getSettings();
    const capacityMinutes = settings.dailyCapacityMinutes;
    const today = new Date();
    
    const scoredTasks = todoTasks.map(task => {
      const due = new Date(task.dueDate);
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const safeDays = diffDays <= 0 ? 0.1 : diffDays;
      const priorityScore = (task.priority || 1) * 10;
      const urgencyScore = 100 / safeDays;
      return { ...task, score: priorityScore + urgencyScore };
    });

    scoredTasks.sort((a, b) => b.score - a.score);
    const schedule = [];
    let currentMinutes = 0;
    for (const task of scoredTasks) {
      if (currentMinutes + task.durationMinutes <= capacityMinutes) {
        schedule.push(task);
        currentMinutes += task.durationMinutes;
      }
    }
    res.json(schedule);
  });

  // === CHAT ===
  app.get("/api/chat", async (req, res) => {
    const messages = await storage.getChatMessages();
    res.json(messages);
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { message } = req.body;
      if (!message) return res.status(400).json({ message: "Message is required" });

      // Save user message
      await storage.createChatMessage({ role: "user", content: message });

      // Get context
      const tasks = await storage.getTasks();
      const subjects = await storage.getSubjects();
      const grades = await storage.getManualGrades();
      
      const contextPrompt = `
        You are an AI Study Coach. You have access to the student's data:
        Subjects: ${JSON.stringify(subjects.map(s => ({ name: s.name, difficulty: s.difficulty })))}
        Assignments: ${JSON.stringify(tasks.filter(t => t.status !== "completed").map(t => ({ title: t.title, dueDate: t.dueDate, priority: t.priority })))}
        Recent Grades: ${JSON.stringify(grades.slice(-5))}
        
        Provide helpful, encouraging study tips and answer questions about their assignments.
        Return your response as a JSON object with a single "reply" key.
        Student says: "${message}"
      `;

      const responseSchema = z.object({ reply: z.string() });
      const aiResponse = await callOpenAI(contextPrompt, responseSchema);
      
      const savedReply = await storage.createChatMessage({ 
        role: "assistant", 
        content: aiResponse.reply 
      });

      res.json(savedReply);
    } catch (err) {
      console.error("Chat error:", err);
      res.status(500).json({ message: "Failed to get AI response" });
    }
  });

  app.delete("/api/chat", async (req, res) => {
    await storage.clearChatHistory();
    res.status(204).send();
  });

  // === SEED DATA ===
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingSubjects = await storage.getSubjects();
  if (existingSubjects.length === 0) {
    const math = await storage.createSubject({ name: "Mathematics", color: "#FF5733" });
    const history = await storage.createSubject({ name: "History", color: "#33FF57" });
    const science = await storage.createSubject({ name: "Science", color: "#3357FF" });
    const english = await storage.createSubject({ name: "English", color: "#F3FF33" });
    const today = new Date();
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const nextWeek = new Date(today); nextWeek.setDate(today.getDate() + 7);
    await storage.createTask({
      title: "Calculus Problem Set 3",
      subjectId: math.id,
      description: "Complete problems 1-10 on page 42",
      dueDate: tomorrow,
      durationMinutes: 60,
      priority: 3,
      status: "todo",
      difficultyRating: null,
      actualDurationMinutes: null,
      reflectionNotes: null
    });
    await storage.createTask({
      title: "History Essay Draft",
      subjectId: history.id,
      description: "Write first draft of WWI essay",
      dueDate: nextWeek,
      durationMinutes: 90,
      priority: 2,
      status: "todo",
      difficultyRating: null,
      actualDurationMinutes: null,
      reflectionNotes: null
    });
    await storage.createTask({
      title: "Read Chapter 4",
      subjectId: science.id,
      description: "Physics textbook chapter 4",
      dueDate: tomorrow,
      durationMinutes: 45,
      priority: 1,
      status: "todo",
      difficultyRating: null,
      actualDurationMinutes: null,
      reflectionNotes: null
    });
  }
}
