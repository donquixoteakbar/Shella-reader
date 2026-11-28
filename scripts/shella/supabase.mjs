/**
 * Supabase client for `shella_books` matching Shella Reader's exact SDK usage.
 */

import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './config.mjs';

const sbClient = createClient(SUPABASE_URL, SUPABASE_KEY);

/**
 * Fetches all rows from `shella_books`.
 */
export async function fetchBooks() {
  const { data, error } = await sbClient.from('shella_books').select('*');
  if (error) {
    throw new Error(`Supabase fetchBooks failed: ${error.message}`);
  }
  return data || [];
}

/**
 * Upserts a single book object into `shella_books`.
 */
export async function upsertBook(bookObj) {
  const { data, error } = await sbClient
    .from('shella_books')
    .upsert(bookObj)
    .select();
  if (error) {
    throw new Error(`Supabase upsertBook failed: ${error.message}`);
  }
  return data;
}
