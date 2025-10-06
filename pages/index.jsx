import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import axios from 'axios'

export default function Home(){
  const [user, setUser] = useState(null)
  useEffect(()=>{
    const session = supabase.auth.getSession().then(r=>{ if(r?.data?.session) setUser(r.data.session.user) })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null) })
    return () => sub?.subscription?.unsubscribe && sub.subscription.unsubscribe()
  },[])

  if(!user) return <Auth />
  return <App user={user} />
}

function Auth(){
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  async function signIn(e){
    e.preventDefault()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if(error) return alert(error.message)
    // user will be set by onAuthStateChange
  }
  return (
    <div className="container">
      <div className="card" style={{maxWidth:420, margin:'0 auto'}}>
        <h2 style={{color:'var(--blue)'}}>Entrar</h2>
        <form onSubmit={signIn} style={{display:'grid',gap:8}}>
          <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="email" />
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="senha" />
          <button className="btn">Entrar</button>
        </form>
      </div>
    </div>
  )
}

function App({ user }){
  return (
    <div className="container">
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <h1 style={{color:'var(--blue)'}}>Portal RH — Folhas</h1>
        <div>
          <span className="muted">{user.email}</span>
          <button style={{marginLeft:12}} className="btn" onClick={()=>supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <Main user={user} />
    </div>
  )
}

function Main({ user }){
  const [profile, setProfile] = useState(null)
  useEffect(()=>{ (async()=>{ const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single(); setProfile(data) })() },[user])
  if(!profile) return <div className="card">Carregando...</div>
  return profile.role === 'rh' ? <RHPanel user={user} /> : <EmployeePanel user={user} />
}

function RHPanel({ user }){
  const [file,setFile]=useState(null); const [employeeId,setEmployeeId]=useState(''); const [month,setMonth]=useState(''); const [year,setYear]=useState(''); const [list,setList]=useState([])
  async function upload(e){
    e.preventDefault(); if(!file) return alert('Selecione arquivo')
    const fd = new FormData(); fd.append('file', file); fd.append('employee_id', employeeId); fd.append('month', month); fd.append('year', year)
    const token = (await supabase.auth.getSession()).data.session.access_token
    await axios.post('/api/upload', fd, { headers: { Authorization: 'Bearer ' + token, 'Content-Type':'multipart/form-data' } })
    alert('Enviado')
    fetchList()
  }
  async function fetchList(){ const token = (await supabase.auth.getSession()).data.session.access_token; const res = await axios.get('/api/files', { headers:{ Authorization: 'Bearer ' + token } }); setList(res.data.rows) }
  useEffect(()=>{ fetchList() },[])
  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
      <div className="card">
        <h3 style={{color:'var(--blue)'}}>Upload de Folha</h3>
        <form onSubmit={upload} style={{display:'grid',gap:8,marginTop:8}}>
          <input type="file" accept=".pdf,.xlsx,.csv" onChange={e=>setFile(e.target.files[0])} />
          <input value={employeeId} onChange={e=>setEmployeeId(e.target.value)} placeholder="employee user id (uuid)" />
          <div style={{display:'flex',gap:8}}>
            <input value={month} onChange={e=>setMonth(e.target.value)} placeholder="mês" />
            <input value={year} onChange={e=>setYear(e.target.value)} placeholder="ano" />
          </div>
          <button className="btn">Enviar</button>
        </form>
      </div>
      <div className="card">
        <h3 style={{color:'var(--blue)'}}>Arquivos</h3>
        <table style={{width:'100%',marginTop:8}}>
          <thead><tr><th>ID</th><th>Arquivo</th><th>Emp</th><th>M/A</th><th>Ações</th></tr></thead>
          <tbody>
            {list.map(r=> (
              <tr key={r.id}><td>{r.id}</td><td>{r.originalname}</td><td>{r.employee_id}</td><td>{r.month}/{r.year}</td><td>
                <a target="_blank" rel="noreferrer" href={'/api/preview/'+r.id}>Preview</a> | <a target="_blank" rel="noreferrer" href={'/api/files/'+r.id}>Download</a>
              </td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EmployeePanel({ user }){
  const [list,setList]=useState([])
  useEffect(()=>{ (async()=>{ const token = (await supabase.auth.getSession()).data.session.access_token; const res = await fetch('/api/files', { headers:{ Authorization: 'Bearer ' + token } }); const j = await res.json(); setList(j.rows) })() },[])
  return (
    <div className="card">
      <h3 style={{color:'var(--blue)'}}>Minhas folhas — {user.email}</h3>
      <table style={{width:'100%',marginTop:8}}>
        <thead><tr><th>ID</th><th>Arquivo</th><th>M/A</th><th>Ações</th></tr></thead>
        <tbody>
          {list.map(r=> (
            <tr key={r.id}><td>{r.id}</td><td>{r.originalname}</td><td>{r.month}/{r.year}</td><td>
              <a target="_blank" rel="noreferrer" href={'/api/preview/'+r.id}>Preview</a> | <a target="_blank" rel="noreferrer" href={'/api/files/'+r.id}>Download</a>
            </td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
