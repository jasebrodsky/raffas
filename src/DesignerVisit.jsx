import { useState } from 'react'
import { useI18n } from './i18n'
import './designer-visit.css'

// Draft: designer comes to the customer in Rio. No store required.
// Location + calendar are a concept form. Bookings are not open.
export default function DesignerVisit() {
  const { t } = useI18n()
  const copy = t.home.designerVisit
  const [location, setLocation] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const ready = location.trim() && date && time

  return (
    <form
      className="designer-visit"
      onSubmit={(e) => {
        e.preventDefault()
      }}
    >
      <p className="designer-visit-kicker">{copy.kicker}</p>
      <h3>{copy.title}</h3>
      <p>{copy.body}</p>
      <label>
        {copy.location}
        <input
          type="text"
          name="rio-location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder={copy.placeholder}
          autoComplete="off"
        />
      </label>
      <div className="designer-visit-when">
        <label>
          {copy.day}
          <input type="date" name="fitting-date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          {copy.time}
          <input type="time" name="fitting-time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <button type="submit" className="btn btn-primary" disabled={!ready}>
        {copy.submit}
      </button>
      <p className="designer-visit-note">{copy.note}</p>
    </form>
  )
}
