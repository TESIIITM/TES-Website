import 'server-only';
import { randomBytes } from 'node:crypto';
import { createServiceClient } from '@/lib/supabase/server';
import { QUESTION_TOKEN } from './options';

/** A new secret for a question's private link. */
export function newQuestionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function questionPath(token: string): string {
  return `/hackathon/questions/${token}`;
}

/**
 * One question and its messages, for whoever holds its private link. Read
 * with the server's key: visitors have no access to these tables, so the
 * token is the only way in, and it opens this one question.
 */
export async function loadQuestionByToken(token: string) {
  if (!QUESTION_TOKEN.test(token)) return null;
  const client = createServiceClient();
  if (!client) return null;
  const { data, error } = await client
    .from('hackathon_questions')
    .select('id, name, subject, status, created_at, hackathon_question_messages(id, author, body, created_at)')
    .eq('access_token', token)
    .order('created_at', { referencedTable: 'hackathon_question_messages' })
    .maybeSingle();
  if (error) throw new Error(`Could not load the question: ${error.message}`);
  return data;
}
