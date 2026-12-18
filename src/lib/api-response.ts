import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AIConfigurationError } from './ai';
import { DatabaseConfigurationError } from './supabase';

export function handleApiError(error: unknown, fallbackMessage: string) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message ?? 'Invalid request payload.',
        code: 'VALIDATION_ERROR',
      },
      { status: 400 }
    );
  }

  if (error instanceof DatabaseConfigurationError) {
    return NextResponse.json(
      { error: error.message, code: 'DATABASE_NOT_CONFIGURED' },
      { status: 503 }
    );
  }

  if (error instanceof AIConfigurationError) {
    return NextResponse.json(
      { error: error.message, code: 'AI_NOT_CONFIGURED' },
      { status: 503 }
    );
  }

  const message = error instanceof Error ? error.message : fallbackMessage;
  return NextResponse.json(
    { error: message || fallbackMessage, code: 'INTERNAL_ERROR' },
    { status: 500 }
  );
}
