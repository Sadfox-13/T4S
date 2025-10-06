import { supabase } from '../../lib/supabaseClient'

function getTokenFromAuth(header){ if(!header) return null; const parts = header.split(' '); return parts.length===2 ? parts[1] : null }

export default async function handler(req, res){
  if(req.method !== 'GET') return res.status(405).end()
  const token = getTokenFromAuth(req.headers.authorization)
  if(!token) return res.status(401).json({ error: 'Sem token' })
  const { data: userData, error: userErr } = await supabase.auth.getUser(token)
  if(userErr) return res.status(401).json({ error: userErr.message })
  const user = userData.user
  const { month, year, employee_id } = req.query

  // check role
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const role = profile?.role || 'colaborador'

  let query = supabase.from('files').select('*').order('uploaded_at', { ascending:false })
  if(role === 'colaborador') query = query.eq('user_id', user.id)
  else if(employee_id) query = query.eq('employee_id', employee_id)
  if(month) query = query.eq('month', parseInt(month))
  if(year) query = query.eq('year', parseInt(year))
  const { data, error } = await query
  if(error) return res.status(500).json({ error: error.message })
  res.json({ rows: data })
}
