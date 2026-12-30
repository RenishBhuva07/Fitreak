import { SessionPrescription, PrescriptionSummary } from './SessionPrescription'
import { useRef } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { motion, useMotionValue, useTransform } from 'motion/react'
import Demo from '../shared/Demo'
import { Bar, Button, Confirm, Header, Metric } from '../shared/ui'
import { useFit } from '../app/context'
import { activity, change, done, swipe } from '../shared/activity'
export default function Session() {
  const { data, busy, save, today } = useFit(),
    go = useNavigate(),
    [q] = useSearchParams(),
    summary = useLocation().pathname.endsWith('summary'),
    lock = useRef(false)
  const s = data.sessions.find((r) =>
    summary ? r.finished && (!q.get('id') || q.get('id') === r.id) : !r.finished,
  )
  const x = useMotionValue(0),
    color = useTransform(x, (v) =>
      v < -24 ? 'var(--skip)' : v > 24 ? 'var(--done)' : 'var(--panel)',
    )
  if (!s) return <Link to="/workout">Back to workouts</Link>
  const i = s.items.findIndex((x) => !x.result),
    item = s.items[i],
    n = s.items.length
  async function mark(result?: 'done' | 'skip') {
    if (!s || lock.current || busy) return
    lock.current = true
    const items = change(s.items, result ? i : summary ? n - 1 : i - 1, result),
      end = items.every((x) => x.result)
    const milestone =
      end &&
      done(items) &&
      s.day === today &&
      !activity(data, today).dates.has(today) &&
      (activity(data, today).current + 1) % 7 === 0
    const ok = await save(
      'sessions',
      { ...s, items, finished: end ? new Date().toISOString() : null },
      milestone ? 'milestone' : end ? 'finish' : (result ?? 'undo'),
    )
    if (ok) {
      x.set(0)
      if (end) go('/workout/summary?id=' + s.id, { replace: true })
      else if (summary) go('/workout/session', { replace: true })
    }
    lock.current = false
  }
  if (summary)
    return (
      <section className="celebrate">
        <Header title="Workout summary" />
        <h2>{s.name}</h2>
        <Metric value={done(s.items)} unit={'of ' + n + ' completed'} />
        <p>
          {n - done(s.items)} skipped ·{' '}
          {Math.max(0, Math.round((Date.parse(s.finished!) - Date.parse(s.created_at)) / 1000))}{' '}
          seconds elapsed
        </p>
        {s.items.map((m, j) => (
          <div key={j} className="row">
            <div>
              {m.name}
              <br />
              {m.kind ? (
                <PrescriptionSummary move={m} />
              ) : (
                <small>
                  {[
                    m.sets + ' sets',
                    m.reps && m.reps + ' reps',
                    m.kg && m.kg + ' kg',
                    m.seconds && m.seconds + ' sec',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              )}
            </div>
            <strong>{m.result === 'done' ? 'Done' : 'Skipped'}</strong>
          </div>
        ))}
        {data.sessions[0].id === s.id && s.day === today && (
          <Button onClick={() => mark()}>Undo last exercise</Button>
        )}
        <Link className="button primary" to="/today">
          Return to Today
        </Link>
        <Confirm
          label="Delete session"
          act={async () => {
            if (await save('sessions', s, 'undo', true)) go('/workout')
          }}
        />
      </section>
    )
  return (
    <>
      <Header title={s.name} to="/workout" />
      <Bar value={i} total={n} />
      <div className="swipe">
        <motion.section
          className="panel"
          key={i}
          style={{ x, backgroundColor: color, touchAction: 'pan-y' }}
          drag={busy ? false : 'x'}
          dragSnapToOrigin
          dragMomentum={false}
          dragTransition={
            document.documentElement.dataset.reduce === 'true'
              ? { timeConstant: 1, bounceStiffness: 1000, bounceDamping: 100 }
              : { bounceStiffness: 450, bounceDamping: 36 }
          }
          onDragEnd={(_, info) => {
            const result = swipe(info.offset.x, info.velocity.x)
            if (result) void mark(result)
          }}
        >
          <p>
            Exercise {i + 1} of {n}
          </p>
          <h1>{item.name}</h1>
          <Demo name={item.name} />
          {item.kind ? (
            <PrescriptionSummary move={item} />
          ) : (
            <h2>
              {[
                item.sets + ' sets',
                item.reps && item.reps + ' reps',
                item.kg && item.kg + ' kg',
                item.seconds && item.seconds + ' sec',
              ]
                .filter(Boolean)
                .join(' · ')}
            </h2>
          )}
        </motion.section>
      </div>
      {item.kind && (
        <SessionPrescription
          key={i}
          move={item}
          save={(updated) =>
            save('sessions', { ...s, items: s.items.map((m, j) => (j === i ? updated : m)) })
          }
        />
      )}
      <div className="actions">
        <Button onClick={() => mark('skip')}>← Skip</Button>
        <Button className="primary" onClick={() => mark('done')}>
          Done →
        </Button>
      </div>
      {i > 0 && <Button onClick={() => mark()}>Undo last exercise</Button>}
      <Confirm
        label="Discard session"
        act={async () => {
          if (await save('sessions', s, 'undo', true)) go('/workout')
        }}
      />
    </>
  )
}
