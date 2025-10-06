import formidable from 'formidable'
import { supabase } from '../../lib/supabaseClient'
import fs from 'fs'

export const config = { api: { bodyParser: false } }

function getTokenFromAuth(header){ if(!header) return null; const parts = header.split(' '); return parts.length===2 ? parts[1] : null }

async function getUserByToken(token){
  const { data, error } = await supabase.auth.getUser(token)
  if(error) throw new Error(error.message)
  return data.user
}

function fsRead(path){ return new Promise((res,rej)=> fs.readFile(path, (e,d)=> e?rej(e):res(d))) }

export default async function handler(req, res){
  if(req.method !== 'POST') return res.status(405).end()
  const token = getTokenFromAuth(req.headers.authorization)
  if(!token) return res.status(401).json({ error: 'Sem token' })
  let user
  try{ user = await getUserByToken(token) }catch(e){ return res.status(401).json({ error: 'Token inválido' }) }

  // check role in profiles
  const { data: profile, error: profErr } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const role = profile?.role || 'colaborador'
  if(role !== 'rh') return res.status(403).json({ error: 'Apenas RH pode enviar arquivos' })

  const form = new formidable.IncomingForm()
  form.parse(req, async (err, fields, files) => {
    if(err) return res.status(500).json({ error: String(err) })
    const f = files.file
    if(!f) return res.status(400).json({ error: 'Nenhum arquivo' })
    const buffer = await fsRead(f.filepath)
    const filename = Date.now() + '-' + (f.originalFilename || 'file')
    const bucket = 'payroll-files'
    const { data: up, error: upErr } = await supabase.storage.from(bucket).upload(filename, buffer)
    if(upErr) return res.status(500).json({ error: upErr.message })
    const { employee_id, month, year } = fields
    const { data: insert, error: insertErr } = await supabase.from('files').insert([{ filename, originalname: f.originalFilename, user_id: user.id, employee_id: employee_id || null, month: month?parseInt(month):null, year: year?parseInt(year):null }])
    if(insertErr) return res.status(500).json({ error: insertErr.message })
    res.json({ ok:true, id: insert[0].id })
  })
}
