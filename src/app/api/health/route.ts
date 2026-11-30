import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { COMPASS_MODEL } from '@/lib/compass-ai';
import { IMPORT_MODEL } from '@/lib/syllabus-import';

/**
 * Health check for the live site. A daily GitHub Action calls it and opens an issue when it fails.
 *
 * - ai_compass / ai_import: the Anthropic key works for both models. A model lookup is free, so
 *   this never spends credits. Catches an expired or revoked key and a retired model.
 * - database: Supabase answers the same anonymous read students do (published courses).
 *
 * Public on purpose, so it reveals nothing: only "ok" or "failed (<status>)" per check, never an
 * error message or a key. Results are reused for 5 minutes so repeated calls can't hammer the APIs.
 */

type Check = 'ok' | `failed (${string})`;
interface Health {
  ok: boolean;
  checkedAt: string;
  checks: { ai_compass: Check; ai_import: Check; database: Check };
}

const CACHE_MS = 5 * 60 * 1000;
let cached: { at: number; body: Health } | null = null;

function failure(error: unknown): Check {
  if (error instanceof Anthropic.APIError && error.status) return `failed (${error.status})`;
  return 'failed (error)';
}

async function checkModel(client: Anthropic, model: string): Promise<Check> {
  try {
    await client.models.retrieve(model);
    return 'ok';
  } catch (error) {
    console.error(`Health check: model ${model} failed:`, error instanceof Error ? error.message : error);
    return failure(error);
  }
}

async function checkDatabase(): Promise<Check> {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false } }
    );
    const { error } = await supabase
      .from('courses')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published');
    if (error) {
      console.error('Health check: database failed:', error.message);
      return 'failed (query)';
    }
    return 'ok';
  } catch (error) {
    console.error('Health check: database failed:', error instanceof Error ? error.message : error);
    return 'failed (error)';
  }
}

export async function GET() {
  if (!cached || Date.now() - cached.at > CACHE_MS) {
    const client = new Anthropic({ timeout: 8_000, maxRetries: 1 });
    const [aiCompass, aiImport, database] = await Promise.all([
      checkModel(client, COMPASS_MODEL),
      checkModel(client, IMPORT_MODEL),
      checkDatabase(),
    ]);
    const checks = { ai_compass: aiCompass, ai_import: aiImport, database };
    cached = {
      at: Date.now(),
      body: { ok: Object.values(checks).every((c) => c === 'ok'), checkedAt: new Date().toISOString(), checks },
    };
  }
  return Response.json(cached.body, {
    status: cached.body.ok ? 200 : 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}
