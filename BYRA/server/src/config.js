import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT) || 5000,
  rootDir: path.resolve(here, '..'),
  clientDist: path.resolve(here, '..', '..', 'client', 'dist'),
  dataFile: path.resolve(here, '..', 'data', 'byra.json'),
  ai: {
    apiKey: (process.env.OPENAI_API_KEY || '').trim(),
    model: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, ''),
  },
  mongo: {
    uri: (process.env.MONGODB_URI || '').trim(),
    db: (process.env.MONGODB_DB || 'byra').trim(),
  },
};

export const aiEnabled = () => Boolean(config.ai.apiKey);
