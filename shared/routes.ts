import { z } from 'zod';
import { insertTaskSchema, insertSubjectSchema, insertSettingsSchema, aiScheduleResponseSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  tasks: {
    list: {
      method: 'GET' as const,
      path: '/api/tasks',
      input: z.object({
        status: z.enum(["todo", "in_progress", "completed"]).optional(),
        date: z.string().optional(), // YYYY-MM-DD to filter by date
      }).optional(),
      responses: {
        200: z.array(z.any()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tasks',
      input: insertTaskSchema,
      responses: {
        201: z.any(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/tasks/:id',
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/tasks/:id',
      input: insertTaskSchema.partial(),
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/tasks/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  subjects: {
    list: {
      method: 'GET' as const,
      path: '/api/subjects',
      responses: {
        200: z.array(z.any()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/subjects',
      input: insertSubjectSchema,
      responses: {
        201: z.any(),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/subjects/:id',
      responses: {
        204: z.void(),
      },
    },
  },
  settings: {
    get: {
      method: 'GET' as const,
      path: '/api/settings',
      responses: {
        200: z.any(),
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/settings',
      input: insertSettingsSchema,
      responses: {
        200: z.any(),
      },
    },
  },
  grades: {
    addManual: {
      method: 'POST' as const,
      path: '/api/grades/manual',
      input: z.object({
        subjectId: z.number(),
        assignment: z.string(),
        score: z.number(),
        pointsPossible: z.number(),
      }),
      responses: {
        201: z.any(),
      },
    },
    summary: {
      method: 'GET' as const,
      path: '/api/grades/summary',
      responses: {
        200: z.array(z.object({
          subjectId: z.number(),
          subjectName: z.string(),
          currentGrade: z.number(),
          targetGrade: z.number(),
          recommendedMinutes: z.number(),
        })),
      },
    },
  },
  ai: {
    parseTask: {
      method: 'POST' as const,
      path: '/api/ai/parse-task',
      input: z.object({
        text: z.string(),
      }),
      responses: {
        200: z.object({
          title: z.string(),
          subject: z.string().nullable(),
          dueDate: z.string().nullable(),
          difficulty: z.number(),
          estimatedMinutes: z.number(),
          tags: z.array(z.string()),
        }),
      },
    },
    generateSchedule: {
      method: 'POST' as const,
      path: '/api/ai/schedule',
      input: z.object({
        availability: z.array(z.object({
          day: z.string(),
          startTime: z.string(),
          endTime: z.string(),
        })),
      }),
      responses: {
        200: aiScheduleResponseSchema,
      },
    },
  },
  schedule: {
    generate: {
      method: 'GET' as const,
      path: '/api/schedule/today',
      responses: {
        200: z.array(z.any()), // Returns ordered tasks for today
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
