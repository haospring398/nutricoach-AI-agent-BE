import 'dotenv/config';
import express from 'express';
import { buildFoodStore } from './services/foodStore.ts';
import { createRetrieveNode } from './nodes/retrieveNode.ts';
import { visionNode } from './nodes/visionNode.ts';
import { answerNode } from './nodes/answerNode.ts';
import { generatePlanForUser } from './services/planGenerator.ts';
import { buildMetrics } from './services/userMetrics.ts';

const AI_SERVICE_SECRET = process.env.AI_SERVICE_SECRET;
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const PORT = process.env.PORT ?? 4000;

// Boot guards
if (!GOOGLE_API_KEY) { console.error('Missing GOOGLE_API_KEY'); process.exit(1); }
if (!AI_SERVICE_SECRET) { console.error('Missing AI_SERVICE_SECRET'); process.exit(1); }

// Build food store once at boot (buildFoodStore is synchronous)
const store = buildFoodStore('./dataset');
const retrieveNode = createRetrieveNode(store);

const app = express();
app.use(express.json({ limit: '12mb' }));

// Auth middleware (skip /health)
app.use((req, res, next) => {
  if (req.path === '/health') return next();
  if (req.headers['x-ai-secret'] !== AI_SERVICE_SECRET) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  next();
});

app.get('/health', (_req, res) => res.json({ ok: true }));

// POST /infer — food scan
app.post('/infer', async (req, res) => {
  try {
    const { imageBase64, question } = req.body;
    if (!imageBase64) return res.status(400).json({ error: 'imageBase64 required' });

    const state: any = { imageBase64, question };
    const visionResult = await visionNode(state);
    const retrieveResult = await retrieveNode({ ...state, ...visionResult });
    const answerResult = await answerNode({ ...state, ...visionResult, ...retrieveResult });

    res.json({
      extraction: visionResult.extraction,
      retrievedRows: retrieveResult.retrievedRows,
      finalAnswer: answerResult.finalAnswer,
    });
  } catch (err: any) {
    console.error('[/infer] error:', err);
    res.status(500).json({ error: err?.message ?? 'Internal error' });
  }
});

// POST /plan — meal + exercise plan generation
app.post('/plan', async (req, res) => {
  try {
    const { fullName, userMetrics } = req.body;
    if (!fullName || !userMetrics) {
      return res.status(400).json({ error: 'fullName and userMetrics required' });
    }
    const metrics = buildMetrics(userMetrics);
    const plan = await generatePlanForUser({ fullName, metrics });
    res.json(plan);
  } catch (err: any) {
    console.error('[/plan] error:', err);
    res.status(500).json({ error: err?.message ?? 'Internal error' });
  }
});

app.listen(PORT, () => console.log(`AI service listening on :${PORT}`));
