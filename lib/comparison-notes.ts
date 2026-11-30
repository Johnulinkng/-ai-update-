import {z} from 'zod';

const text = z.string().min(1).max(4000);
const date = z.string().regex(/^20\d{2}-\d{2}-\d{2}$/).refine(value =>
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
);
const url = z.string().url().startsWith('https://').max(2000);
const source = z.object({title: text, url}).strict();
const sources = z.array(source).min(1).max(10);
const score = z.number().finite().min(0).max(100);

export const comparisonNotesSchema = z.object({
  id: z.literal('current'),
  kind: z.literal('model-comparison'),
  checkedAt: date,
  takeaways: z.array(z.object({title: text, body: text}).strict()).max(6),
  modelNotes: z.array(z.object({
    modelId: z.string().regex(/^[a-z][a-z0-9-]{2,99}$/),
    verdict: text,
    official: text,
    figures: z.array(z.object({label: text, value: text, configuration: text}).strict()).max(8),
    sources,
  }).strict()).max(20),
  livebenchConfigurations: z.array(z.object({
    name: text, version: date, configuration: text,
    coding: score, agentic: score, reasoning: score, sourceUrl: url,
  }).strict()).max(50),
  snapshots: z.array(z.object({
    id: z.string().regex(/^[a-z][a-z0-9-]*$/),
    name: text, version: text, checkedAt: date,
    metrics: z.array(z.object({id: text, label: text, description: text}).strict()).min(1).max(10),
    models: z.array(z.object({
      modelId: text, configuration: text,
      scores: z.record(z.string(), score.nullable()),
    }).strict()).max(50),
    limitation: text, sources,
  }).strict()).max(5),
  caveats: z.array(text).max(10),
  additionalEvidence: z.array(z.object({title: text, body: text, sources}).strict()).max(5),
}).strict();

export type ComparisonNotes = z.infer<typeof comparisonNotesSchema>;
