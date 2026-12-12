// Backend de Guerreros vs Zombis: guarda el progreso del jugador en un JSON local.
import express from 'express';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 4310;
const DATA = join(dirname(fileURLToPath(import.meta.url)), 'data', 'progreso.json');
const DEFAULT = { nivelMaximo: 1, estrellas: {}, ajustes: { musica: 0.6, efectos: 0.8, calidad: 'alta' } };

async function load() {
  try { return { ...DEFAULT, ...JSON.parse(await readFile(DATA, 'utf8')) }; }
  catch { return structuredClone(DEFAULT); }
}

const app = express();
app.use(express.json({ limit: '64kb' }));
app.get('/api/salud', (_req, res) => res.json({ ok: true, servicio: 'guerreros-vs-zombis' }));
app.get('/api/progreso', async (_req, res) => res.json(await load()));
app.post('/api/progreso', async (req, res) => {
  const actual = await load();
  const nuevo = { ...actual, ...req.body };
  await mkdir(dirname(DATA), { recursive: true });
  await writeFile(DATA, JSON.stringify(nuevo, null, 2));
  res.json(nuevo);
});

app.listen(PORT, () => console.log(`[backend] http://localhost:${PORT}`));
