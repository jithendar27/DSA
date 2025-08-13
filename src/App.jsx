import React, { useMemo, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import * as XLSX from 'xlsx'
import seedRows from './data/fullTrackerData.json'

const DIFF_CLASS = {
  Easy: 'chip chip-easy',
  Medium: 'chip chip-medium',
  Hard: 'chip chip-hard',
  Contest: 'chip chip-contest',
}

const toWeek = (day) => {
  const n = Number(String(day).replace(/\D/g,'')) || 1
  return Math.floor((n - 1) / 7) + 1
}

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)
const STORAGE_KEY = 'dsa90_vite_tailwind_state_v1'

export default function App() {
  const [rows, setRows] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) try { return JSON.parse(saved) } catch {}
    return seedRows
  })
  const [q, setQ] = useState('')
  const [diffs, setDiffs] = useState([])
  const [hideDone, setHideDone] = useState(false)
  const [theme, setTheme] = useState('light')

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows)) }, [rows])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const filtered = useMemo(() => {
    return rows.filter(r => {
      const matchesQ = [r.Day, r['Topic'], r['Problem Name'], r['Difficulty'], r['Notes']].join(' ').toLowerCase().includes(q.toLowerCase())
      const matchesDiff = diffs.length === 0 || diffs.includes(r['Difficulty'])
      const matchesDone = !hideDone || r['Status (✅/❌)'] !== '✅'
      return matchesQ && matchesDiff && matchesDone
    })
  }, [rows, q, diffs, hideDone])

  const overall = useMemo(() => {
    const total = rows.length
    const done = rows.filter(r => r['Status (✅/❌)'] === '✅').length
    return { total, done, pct: pct(done, total) }
  }, [rows])

  const weeks = useMemo(() => {
    const m = {}
    for (const r of filtered) {
      const w = toWeek(r.Day)
      if (!m[w]) m[w] = []
      m[w].push(r)
    }
    return m
  }, [filtered])

  const toggle = (idx) => {
    setRows(prev => prev.map((r,i) => i === idx ? { ...r, ['Status (✅/❌)']: r['Status (✅/❌)'] === '✅' ? '' : '✅' } : r))
  }

  const setNote = (idx, val) => {
    setRows(prev => prev.map((r,i) => i === idx ? { ...r, Notes: val } : r))
  }

  const onUpload = async (file) => {
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf, { type: 'array' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    const json = XLSX.utils.sheet_to_json(ws, { defval: '' })
    setRows(json)
  }

  return (
    <div className={\`min-h-screen \${theme==='dark'?'bg-slate-900 text-slate-100':'bg-gradient-to-b from-slate-50 to-white text-slate-800'}\`}>
      {/* Header */}
      <div className="sticky top-0 z-20 backdrop-blur bg-white/70 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">DSA 90‑Day Tracker</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Plan • Practice • Track • Win</p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <label className="px-3 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 text-sm">
              Upload .xlsx
              <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e)=> e.target.files && onUpload(e.target.files[0])} />
            </label>
            <button onClick={()=>setTheme(t=>t==='light'?'dark':'light')} className="px-3 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 text-sm">
              {theme==='dark'?'Light':'Dark'} mode
            </button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <section className="max-w-6xl mx-auto px-4 mt-6">
        <div className="grid md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search day, topic, problem, note…" className="w-full px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:bg-slate-900" />
          </div>
          <div className="md:col-span-4 flex flex-wrap gap-2 items-center">
            {['Easy','Medium','Hard','Contest'].map(d=>(
              <button key={d} onClick={()=>setDiffs(p=> p.includes(d)? p.filter(x=>x!==d): [...p,d])} className={\`\${DIFF_CLASS[d]||'chip'} \${diffs.includes(d)?'ring-2 ring-offset-1 ring-indigo-300':''}\`}>
                {d}
              </button>
            ))}
          </div>
          <div className="md:col-span-2 flex items-center gap-2 justify-end">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={hideDone} onChange={e=>setHideDone(e.target.checked)} />
              Hide completed
            </label>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="mt-6 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Overall Progress</p>
            <p className="text-sm font-semibold">{overall.done}/{overall.total} • {overall.pct}%</p>
          </div>
          <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <motion.div layout className="h-full bg-indigo-500" initial={{width:0}} animate={{width:\`\${overall.pct}%\`}} transition={{type:'spring', stiffness:120, damping:20}} />
          </div>
        </div>
      </section>

      {/* Weeks */}
      <main className="max-w-6xl mx-auto px-4 mt-6 pb-24">
        {Object.entries(weeks).sort((a,b)=>Number(a[0])-Number(b[0])).map(([w,list])=>{
          const total = list.length
          const done = list.filter(r=>r['Status (✅/❌)']==='✅').length
          const wpct = pct(done,total)
          return (
            <details key={w} open className="mb-4 group">
              <summary className="list-none cursor-pointer select-none">
                <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-bold">Week {w}</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">Days {(w-1)*7+1}–{Math.min(w*7,90)}</span>
                  </div>
                  <div className="min-w-[180px]">
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <motion.div className="h-full bg-indigo-500" initial={{width:0}} animate={{width:\`\${wpct}%\`}} />
                    </div>
                    <p className="text-xs text-right mt-1 text-slate-500 dark:text-slate-400">{done}/{total} • {wpct}%</p>
                  </div>
                </div>
              </summary>
              <div className="overflow-hidden mt-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <div className="grid grid-cols-12 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b bg-slate-50 dark:bg-slate-800">
                  <div className="col-span-1 p-3">Done</div>
                  <div className="col-span-1 p-3">Day</div>
                  <div className="col-span-2 p-3">Topic</div>
                  <div className="col-span-4 p-3">Problem</div>
                  <div className="col-span-1 p-3">Diff</div>
                  <div className="col-span-3 p-3">Notes</div>
                </div>
                {list.map(r=>{
                  const gi = rows.indexOf(r)
                  const diff = (r['Difficulty']||'').toLowerCase()
                  const isContest = diff==='contest' || /contest/i.test(r['Topic']||'') || /contest/i.test(r['Problem Name']||'')
                  return (
                    <div key={gi} className={\`grid grid-cols-12 items-center border-b last:border-b-0 \${isContest?'bg-blue-50 dark:bg-blue-950':''}\`}>
                      <div className="col-span-1 p-3 text-center">
                        <input type="checkbox" checked={r['Status (✅/❌)']==='✅'} onChange={()=>toggle(gi)} />
                      </div>
                      <div className="col-span-1 p-3 text-slate-600 dark:text-slate-300">{r.Day}</div>
                      <div className="col-span-2 p-3"><span className="text-sm">{r['Topic']}</span></div>
                      <div className="col-span-4 p-3">
                        {r.Link ? <a className="font-medium text-indigo-700 dark:text-indigo-400 hover:underline" href={r.Link} target="_blank" rel="noreferrer">{r['Problem Name']}</a> : <span className="font-medium">{r['Problem Name']}</span>}
                      </div>
                      <div className="col-span-1 p-3">
                        <span className={DIFF_CLASS[r['Difficulty']] || 'chip'}>{r['Difficulty']}</span>
                      </div>
                      <div className="col-span-3 p-3">
                        <textarea value={r['Notes']||''} onChange={e=>setNote(gi, e.target.value)} placeholder="Edge cases, approach, links…" className="w-full resize-none h-10 md:h-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:bg-slate-900" />
                      </div>
                    </div>
                  )
                })}
              </div>
            </details>
          )
        })}
      </main>

      <footer className="max-w-6xl mx-auto px-4 pb-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Built with Vite + React + Tailwind • Upload your .xlsx to load all 90 days • Progress auto‑saves locally
      </footer>
    </div>
  )
}
