import { useEffect, useRef, useState } from 'react'
import { catalog, poses } from '../features/catalog'
export default function Demo({ name }: { name: string }) {
  const item = catalog.find((x) => x.name === name),
    box = useRef<HTMLElement>(null),
    video = useRef<HTMLVideoElement>(null),
    [visible, show] = useState(false),
    [failed, fail] = useState(false),
    [pause, set] = useState(false)
  useEffect(() => {
    const el = box.current
    if (!el) return
    let inView = false
    function sync() {
      const play =
        inView && !document.hidden && !pause && document.documentElement.dataset.reduce !== 'true'
      show(play)
      if (play) void video.current?.play().catch(() => fail(true))
      else video.current?.pause()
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
  }, [pause])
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
  const anim = (a: string, b: string, key: string) =>
    visible ? (
      <animate
        attributeName={key}
        values={[a, b, a].join(';')}
        dur="2.4s"
        repeatCount="indefinite"
        calcMode="spline"
        keySplines=".45 0 .55 1;.45 0 .55 1"
      />
    ) : null
  return (
    <section ref={box}>
      <button
        type="button"
        aria-label={pause ? 'Play diagram' : 'Pause diagram'}
        onClick={() => set(!pause)}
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
          <svg viewBox="0 0 200 135" aria-hidden>
            <path stroke="currentColor" opacity=".2" d="M15 124H185" />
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
        )}
      </button>
      <small>
        {item.credit} · {item.equipment}
      </small>
      <p>{item.instructions}</p>
    </section>
  )
}
