import { useState } from 'react'
import { catalog } from './catalog'
import Demo from '../shared/Demo'
import { Field, Header } from '../shared/ui'
export default function Library() {
  const [q, set] = useState('')
  const matches = catalog.filter((x) =>
    [x.name, x.group, x.equipment].join(' ').toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <Header title="Exercises" to="/workout" />
      <Field
        label="Search by name, muscle or equipment"
        type="search"
        required={false}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <p>Illustrative motion only. Diagrams haven’t been anatomically verified.</p>
      <div className="wide">
        {matches.map((x) => (
          <section className="panel" key={x.name}>
            <h2>{x.name}</h2>
            <strong>{x.group}</strong>
            <Demo name={x.name} />
          </section>
        ))}
      </div>
      {!matches.length && <p>No matching exercises.</p>}
    </>
  )
}
