require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const userId = process.env.BRIDGE_USER_ID;

if (!url || !key || !userId) {
  console.error('Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or BRIDGE_USER_ID in .env');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { params: { eventsPerSecond: 40 } },
});

module.exports = { supabase, userId };
