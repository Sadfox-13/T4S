import { supabase } from '../../../lib/supabaseClient'

function getTokenFromAuth(header){ if(!header) return null; const parts = header.split(' '); return parts.length===2 ? parts[1] : null }

export default async function handler(req, res){
  const { id } = req.query
  const token = getTokenFromAuth(req.headers.authorization)
  if(!token) return res.status(401).json({ error: 'Sem token' })
  const { data: userData, error: userErr } = await supabase.auth.getUser(token)
  if(userErr) return res.status(401).json({ error: userErr.message })
  const user = userData.user

  const { data, error } = await supabase.from('files').select('*').eq('id', id).single()
  if(error) return res.status(404).json({ error: error.message })
  // check role
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const role = profile?.role || 'colaborador'
  if(role === 'colaborador' && data.user_id !== user.id && data.employee_id !== user.id) return res.status(403).json({ error: 'Sem permissão' })

  const bucket = 'payroll-files'
  const { data: urlData, error: urlErr } = await supabase.storage.from(bucket).createSignedUrl(data.filename, 60)
  if(urlErr) return res.status(500).json({ error: urlErr.message })
  res.redirect(urlData.signedUrl)
}
