import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://ftjhnzndmkimbwlhlicr.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0amhuem5kbWtpbWJ3bGhsaWNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg3MTYwMjksImV4cCI6MjA3NDI5MjAyOX0.-eU2THehAecMWs8jC_iCFhwlYvMI3jLmxSK3uj-hCsk"

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
