import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return json({ error: 'Server configuration incomplete' }, 500)
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return json({ error: 'Unauthorized' }, 401)
  }

  let body: { confirm?: string }
  try {
    body = (await req.json()) as { confirm?: string }
  } catch {
    return json({ error: 'Invalid request payload' }, 400)
  }
  if (body.confirm !== 'DELETE') {
    return json({ error: 'Explicit confirmation required' }, 400)
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData, error: userError } = await callerClient.auth.getUser()
  if (userError || !userData.user) {
    return json({ error: 'Unauthorized' }, 401)
  }

  const RECENT_AUTH_WINDOW_MS = 5 * 60 * 1000
  const lastSignInMs = userData.user.last_sign_in_at
    ? Date.parse(userData.user.last_sign_in_at)
    : NaN
  if (!Number.isFinite(lastSignInMs) || Date.now() - lastSignInMs > RECENT_AUTH_WINDOW_MS) {
    return json(
      { error: 'Recent authentication required. Verify your password and retry.' },
      403,
    )
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey)
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userData.user.id)
  if (deleteError) {
    return json({ error: 'Account deletion failed' }, 500)
  }

  return json({ deleted: true }, 200)
})
