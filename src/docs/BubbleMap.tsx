import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Pause, Play } from 'lucide-react'
import { links, neighbors, nodes, type Kind, type NodeId } from './map'

const ids = Object.keys(nodes) as NodeId[]
const kinds: Record<Kind, string> = { perfil: 'Perfil', pantalla: 'Pantalla', datos: 'Datos y reglas', evento: 'Causa de baja' }
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function BubbleMap() {
  const [selected, setSelected] = useState<NodeId>('sanity')
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const canvas = useRef<HTMLDivElement>(null)
  const bubbles = useRef(new Map<NodeId, HTMLButtonElement>())
  const lines = useRef<(SVGLineElement | null)[]>([])
  const moved = useRef(new Map<NodeId, { x: number; y: number }>())
  const drag = useRef<{ id: NodeId; startX: number; startY: number; offsetX: number; offsetY: number; active: boolean } | null>(null)
  const clock = useRef(0)
  const related = neighbors(selected)

  function draw() {
    const box = canvas.current
    if (!box) return
    const width = box.clientWidth
    const height = box.clientHeight
    const narrow = width < 700
    const points = new Map<NodeId, { x: number; y: number }>()
    ids.forEach((id, index) => {
      const bubble = bubbles.current.get(id)
      if (!bubble) return
      const node = nodes[id]
      const home = moved.current.get(id) ?? (narrow ? { x: node.y / 100, y: node.x / 100 } : { x: node.x / 100, y: node.y / 100 })
      const drift = drag.current?.id === id ? 0 : narrow ? 4 : 8
      const radius = bubble.offsetWidth / 2 + 2
      const clamp = (value: number, size: number) => Math.min(size - radius, Math.max(radius, value))
      const x = clamp(home.x * width + Math.sin(clock.current / 2300 + index * 1.9) * drift, width)
      const y = clamp(home.y * height + Math.cos(clock.current / 1900 + index * 2.7) * drift, height)
      points.set(id, { x, y })
      bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
    })
    links.forEach(([from, to], index) => {
      const line = lines.current[index]
      const a = points.get(from)
      const b = points.get(to)
      if (!line || !a || !b) return
      line.setAttribute('x1', String(a.x)); line.setAttribute('y1', String(a.y))
      line.setAttribute('x2', String(b.x)); line.setAttribute('y2', String(b.y))
    })
  }

  useEffect(() => {
    let wasNarrow: boolean | undefined
    const observer = new ResizeObserver(() => {
      const narrow = canvas.current!.clientWidth < 700
      if (wasNarrow !== undefined && narrow !== wasNarrow) moved.current.clear()
      wasNarrow = narrow
      draw()
    })
    observer.observe(canvas.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!playing) return
    let previous: number | undefined
    let frame = requestAnimationFrame(function tick(now) {
      clock.current += Math.min(50, now - (previous ?? now))
      previous = now
      draw()
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  function move(event: PointerEvent) {
    const current = drag.current
    if (!current) return
    if (!current.active && Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < 5) return
    current.active = true
    const box = canvas.current!.getBoundingClientRect()
    const inside = (value: number) => Math.min(1, Math.max(0, value))
    moved.current.set(current.id, { x: inside((event.clientX - current.offsetX - box.left) / box.width), y: inside((event.clientY - current.offsetY - box.top) / box.height) })
    draw()
  }

  return <>
    <div className="map-bar">
      <ul className="map-legend">{(Object.keys(kinds) as Kind[]).map(kind => <li key={kind}><i className={'bubble-' + kind} />{kinds[kind]}</li>)}</ul>
      <button className="btn secondary" onClick={() => setPlaying(value => !value)}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? 'Pausar movimiento' : 'Activar movimiento'}</button>
    </div>
    <div className="bubble-map" ref={canvas} role="group" aria-label="Mapa de perfiles, pantallas y datos del sistema">
      <svg aria-hidden="true">{links.map(([from, to], index) =>
        <line key={from + to} ref={element => { lines.current[index] = element }} className={from === selected || to === selected ? 'link-active' : undefined} />
      )}</svg>
      {ids.map(id => <button key={id} type="button"
        ref={element => { if (element) bubbles.current.set(id, element); else bubbles.current.delete(id) }}
        className={'bubble bubble-' + nodes[id].kind + (id === selected ? ' bubble-selected' : related.includes(id) ? ' bubble-related' : '')}
        aria-pressed={id === selected}
        onClick={() => setSelected(id)}
        onPointerDown={event => {
          const bubble = event.currentTarget.getBoundingClientRect()
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = {
            id, startX: event.clientX, startY: event.clientY, active: false,
            offsetX: event.clientX - bubble.left - bubble.width / 2,
            offsetY: event.clientY - bubble.top - bubble.height / 2,
          }
        }}
        onPointerMove={move}
        onPointerUp={() => { drag.current = null }}
        onPointerCancel={() => { drag.current = null }}
      >{nodes[id].label}</button>)}
    </div>
    <div className="map-detail">
      <div aria-live="polite"><h3>{nodes[selected].label}</h3><p>{nodes[selected].text}</p></div>
      <div className="map-links"><span>Se conecta con</span>{related.map(id => <button key={id} className="btn secondary" onClick={() => setSelected(id)}>{nodes[id].label}</button>)}</div>
    </div>
  </>
}
