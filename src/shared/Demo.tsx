import { useEffect, useRef, useState } from 'react'
import { findCatalogExercise, poses, type EquipmentProp } from '../features/catalog'

function PropSilhouette({ prop }: { prop: EquipmentProp }) {
  switch (prop) {
    case 'bar':
      return <path stroke="currentColor" opacity=".32" strokeWidth="3" d="M55 10H145" />
    case 'treadmill':
      return (
        <g stroke="currentColor" opacity=".28" fill="none" strokeWidth="2.5">
          <path d="M55 122H148L158 116" />
          <path d="M148 122L152 62H138" />
        </g>
      )
    case 'bench':
      return <path stroke="currentColor" opacity=".26" strokeWidth="4" d="M58 96H134" />
    case 'cable':
      return (
        <g stroke="currentColor" opacity=".25" fill="none" strokeWidth="2">
          <path d="M152 12V124" />
          <path d="M122 12H152" />
        </g>
      )
    case 'band':
      return (
        <path
          stroke="currentColor"
          opacity=".4"
          strokeDasharray="4 3"
          strokeWidth="2.5"
          d="M84 102H116"
        />
      )
    default:
      return null
  }
}

export default function Demo({
  name,
  mode = 'workout',
  compact = false,
  paused: controlledPaused,
  onTogglePause,
}: {
  name: string
  mode?: 'thumbnail' | 'detail' | 'workout'
  compact?: boolean
  paused?: boolean
  onTogglePause?: () => void
}) {
  const item = findCatalogExercise(name),
    box = useRef<HTMLElement>(null),
    video = useRef<HTMLVideoElement>(null),
    [visible, show] = useState(false),
    [failed, fail] = useState(false),
    [internalPause, setInternalPause] = useState(mode === 'detail'),
    [reduced, setReduced] = useState(
      () => document.documentElement.dataset.reduce === 'true',
    )
  const pause = controlledPaused !== undefined ? controlledPaused : internalPause
  function togglePause() {
    if (reduced) return
    if (onTogglePause) onTogglePause()
    else setInternalPause((prev) => !prev)
  }

  useEffect(() => {
    if (mode === 'thumbnail') return
    const el = box.current
    if (!el) return
    let inView = false
    function sync() {
      const isReduced = document.documentElement.dataset.reduce === 'true'
      setReduced(isReduced)
      const play = inView && !document.hidden && !isReduced
      show(play)
    }
    const observer = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting
      sync()
    })
    const motion = new MutationObserver(sync)
    motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduce'] })
    observer.observe(el)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      motion.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [mode])

  useEffect(() => {
    if (mode === 'thumbnail') return
    const play = visible && !pause && !reduced
    if (play) void video.current?.play().catch(() => fail(true))
    else video.current?.pause()
  }, [mode, visible, pause, reduced])

  if (!item) return <p>Demonstration unavailable</p>

  const [from, to] = poses[item.index].map((x) => x.split(' '))
  function path(p: string[]) {
    const pair = (i: number) => p.slice(i * 2, i * 2 + 2).join(' ')
    return [
      [0, 1, 2, 5, 6],
      [1, 3, 4],
      ...(p.length > 14
        ? [
            [1, 7, 8],
            [2, 9, 10],
          ]
        : []),
    ]
      .map((a) => 'M' + a.map(pair).join(' L'))
      .join(' ')
  }
  const isAnimating = mode !== 'thumbnail' && visible && !pause && !reduced
  const anim = (a: string, b: string, key: string) =>
    isAnimating ? (
      <animate
        attributeName={key}
        values={[a, b, a].join(';')}
        dur="2.4s"
        repeatCount="indefinite"
        calcMode="spline"
        keySplines=".45 0 .55 1;.45 0 .55 1"
      />
    ) : null

  const highlightIdx =
    item.group === 'Legs' ? 5 : item.group === 'Core' ? 2 : item.group === 'Biceps' || item.group === 'Triceps' ? 3 : 1
  const hxFrom = from[highlightIdx * 2] ?? from[2]
  const hyFrom = from[highlightIdx * 2 + 1] ?? from[3]
  const hxTo = to[highlightIdx * 2] ?? to[2]
  const hyTo = to[highlightIdx * 2 + 1] ?? to[3]

  const figure = (
    <svg viewBox="0 0 200 135" aria-hidden>
      <path stroke="currentColor" opacity=".2" d="M15 124H185" />
      <PropSilhouette prop={item.prop} />
      <circle cx={hxFrom} cy={hyFrom} r="14" fill="currentColor" opacity=".16">
        {anim(hxFrom, hxTo, 'cx')}
        {anim(hyFrom, hyTo, 'cy')}
      </circle>
      <path
        d={path(from)}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="7"
        fill="none"
      >
        {anim(path(from), path(to), 'd')}
      </path>
      <circle cx={from[0]} cy={from[1]} r="10" fill="currentColor">
        {anim(from[0], to[0], 'cx')}
        {anim(from[1], to[1], 'cy')}
      </circle>
    </svg>
  )

  if (mode === 'thumbnail') {
    return (
      <div className="demo demo-thumb" aria-hidden="true">
        {item.still && !failed ? (
          <img
            src={item.still}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => fail(true)}
          />
        ) : (
          figure
        )}
      </div>
    )
  }

  return (
    <section ref={box} className="stack" style={{ gap: '8px' }}>
      <button
        type="button"
        disabled={reduced}
        aria-label={reduced ? 'Diagram motion disabled' : pause ? 'Play diagram' : 'Pause diagram'}
        onClick={togglePause}
        className="demo"
      >
        {item.video && !failed ? (
          <video
            ref={video}
            poster={item.still}
            preload="none"
            muted
            playsInline
            loop
            onError={() => fail(true)}
            src={item.video}
          />
        ) : (
          figure
        )}
      </button>
      {!compact && (
        <>
          <small>
            {item.credit} · {item.equipment}
          </small>
          <p>{item.instructions}</p>
        </>
      )}
    </section>
  )
}
