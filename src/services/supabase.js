import { createClient } from "@supabase/supabase-js";

// Load environment configuration

const env = import.meta.env ?? process.env;

const supabaseUrl = env.VITE_SUPABASE_URL;

const supabaseKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Validate configuration

if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase configuration.");
}

if (!supabaseKey.startsWith("sb_publishable_")) {
    throw new Error("Invalid Supabase publishable key.");
}

// Initialise Supabase client

export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);