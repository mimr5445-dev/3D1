import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Check, Clapperboard, Shield, UserRound, UsersRound } from 'lucide-react'
import { people } from '../model/cast'
import { moves, type Move } from '../model/moves'
import { motionPosters } from '../studio/thumbnails'

const images = import.meta.glob('../assets/cast/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
type Props = {
  character: string
  onCharacter: (id: string) => void
  move: Move
  onMove: (move: Move) => void
}

export function Library({ character, onCharacter, move, onMove }: Props) {
  const [tab, setTab] = useState<'characters' | 'moves'>('characters')
  const [role, setRole] = useState<'all' | 'military' | 'civilian'>('all')
  const [posters, setPosters] = useState<Partial<Record<Move, string>>>({})
  useEffect(() => {
    let active = true
    void motionPosters(character).then(images => { if (active) setPosters(images) })
    return () => { active = false }
  }, [character])
  const selected = people.find(p => p.id === character) ?? people[0]
  const list = role === 'all' ? people : people.filter(p => p.role === role)
  return <motion.aside className="library" aria-label="مكتبة الشخصيات" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
    <div className="library-tabs" role="tablist" aria-label="المكتبة">
      <button role="tab" aria-selected={tab === 'characters'} onClick={() => setTab('characters')}><UsersRound size={16}/>الشخصيات <b>{people.length}</b></button>
      <button role="tab" aria-selected={tab === 'moves'} onClick={() => setTab('moves')}><Clapperboard size={16}/>الحركات</button>
    </div>
    {tab === 'characters' ? <>
      <div className="role-filters" aria-label="نوع الشخصية">
        {([['all','الكل'],['military','عسكري'],['civilian','مدني']] as const).map(([id,label]) => <button key={id} aria-pressed={role === id} onClick={() => setRole(id)}>{label}</button>)}
      </div>
      <div className="people-grid">
        {list.map(p => <button key={p.id} className="person-card" data-character={p.id} aria-pressed={character === p.id} onClick={() => onCharacter(p.id)} title={p.detail}>
          <span className="portrait"><img src={images[`../assets/cast/${p.id}.png`]} alt="" draggable={false}/>{character === p.id && <i><Check size={12}/></i>}</span>
          <span className="person-name">{p.name}</span>
          <small>{p.role === 'military' ? 'عسكري' : 'مدني'}</small>
        </button>)}
      </div>
      <div className="person-info">
        <div><strong>{selected.name}</strong><span>{selected.role === 'military' ? <Shield size={12}/> : <UserRound size={12}/>}{selected.origin}</span></div>
        <p>{selected.detail}</p>
        <div className="palette" aria-label="ألوان الشخصية">
          {[selected.skin, selected.hair, selected.jacket, selected.pants, selected.accent].map((color,i) => <i key={i} style={{ background: color }}/>)}
          <span>GLB + FBX</span>
        </div>
      </div>
    </> : <div className="moves-grid">
      {moves.map(({ id, label }) => <button key={id} className="person-card" aria-pressed={move === id} onClick={() => onMove(id)}>
        <span className="portrait"><img src={posters[id] ?? images[`../assets/cast/${character}.png`]} alt="" draggable={false}/>{move === id && <i><Check size={12}/></i>}</span>
        <span className="person-name">{label}</span><small>حركة مرتبطة بالهيكل</small>
      </button>)}
    </div>}
  </motion.aside>
}
