import { NextResponse } from 'next/server';
import { getAIProviderStatus } from '@/lib/ai';
import { getDatabaseMode } from '@/lib/supabase';

export async function GET() {
  return NextResponse.json({
    database: getDatabaseMode(),
    ai: getAIProviderStatus(),
  });
}
