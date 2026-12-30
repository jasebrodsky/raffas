import { useI18n, format } from './i18n'
import { priceCopy } from './priceCopy'

// Versions D and E: beach-day card (with photo, guests, date and What's included)
// and, for E, the Add-ons section with the private fitting and the beach day.
const BEACH_DAY_BRL = 520
const FITTING_BRL = 180
const cPhoto = (printId) => './inspiration/' + (['calcadao', 'arpoador', 'praia'].includes(printId) ? 'c-' : '') + printId + '-1400.webp'

// The per-beach day line ends with the allowance sentence, which lives in What's included; show only the beach part.
const beachOnly = (text) => {
  if (!text) return ''
  const i = text.indexOf('. ')
  return i > 0 ? text.slice(0, i + 1) : text
}

export function FlowDayCard({ d, set, beach, beachName, guests, todayIso, price, withToggle = false }) {
  const { t, lang } = useI18n()
  const w = t.beachesWizard
  const fl = w.flow || {}
  const spot = beach ? (beach.id === 'ipanema' ? 'Posto 9' : beach.name) : ''
  const on = !!d.beachDay
  const toggle = () => set({ beachDay: !on, beachDayChoice: !on ? 'add' : 'skip' })
  return (
    <div className={'bw-day-card bw-flow-day' + (on ? ' is-selected' : '')}>
      {beach && (
        <div className="bw-day-photo">
          <img src={cPhoto(beach.printId)} alt="" loading="lazy" />
          <span className="bw-day-photo-name" lang="pt-BR">{beach.name}</span>
        </div>
      )}
      <div className="bw-day-copy">
        <p className="eyebrow">{(withToggle ? fl.optional : fl.dayTitle) || w.beachDayStep.eyebrow}</p>
        <h2>{beach ? format(fl.hook || '{spot}', { spot }) : w.beachDayStep.cardTitleNoBeach}</h2>
        <p>{beachOnly(beach && t.home.beaches.items[beach.id]?.day) || ''}</p>
        <div className="bw-flow-day-cta">
          <span className="bw-day-price">{format(w.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</span>
          <button type="button" role="switch" aria-checked={on} className={'btn ' + (on ? 'btn-outline' : 'btn-terracotta') + ' bw-flow-day-btn'} onClick={toggle}>
            {on ? '✓ ' + fl.added : '+ ' + fl.add}
          </button>
        </div>
        {on && (
          <div className="bw-flow-day-open">
            <div className="bw-day-meta">
              <div className="bw-day-guests" role="group" aria-label={w.beachDayStep.guestsAria}>
                <span className="bw-day-guests-label">{w.beachDayStep.guestsLabel}</span>
                <button type="button" className="bw-day-guest-btn" onClick={() => set({ guests: Math.max(1, guests - 1) })} disabled={guests <= 1} aria-label={w.beachDayStep.fewerGuests}>−</button>
                <span className="bw-day-guest-count" aria-live="polite">{guests}</span>
                <button type="button" className="bw-day-guest-btn" onClick={() => set({ guests: Math.min(8, guests + 1) })} disabled={guests >= 8} aria-label={w.beachDayStep.moreGuests}>+</button>
              </div>
              <label className="bw-flow-day-date">
                <span>{fl.dayDate}</span>
                <input type="date" value={d.beachDayDate || ''} min={todayIso} onChange={(e) => set({ beachDayDate: e.target.value })} />
              </label>
            </div>
            <details className="beach-addon-details bw-day-included">
              <summary>{t.home.beaches.addon.details}</summary>
              <ul>
                {t.home.beaches.addon.included.map((line) => (
                  <li key={line}>{priceCopy(line, lang)}</li>
                ))}
              </ul>
            </details>
          </div>
        )}
      </div>
    </div>
  )
}

export default function FlowAddons({ d, set, beach, beachName, guests, todayIso, price, fittingPicker, cangaCard = null }) {
  const { t, lang } = useI18n()
  const fl = t.beachesWizard.flow || {}
  const fx = t.home.beaches.fittingAddon || {}
  return (
    <section className="bw-flow-addons" aria-labelledby="bw-flow-addons-title">
      <h2 id="bw-flow-addons-title" className="bw-flow-addons-title">{fl.addons}</h2>
      <div className="bw-flow-addons-grid">
        <div className={'bw-addon-block' + (d.fitting ? ' is-selected' : '')}>
          <button
            type="button"
            role="switch"
            aria-checked={!!d.fitting}
            className={'bw-addon-card bw-fitting-card' + (d.fitting ? ' is-selected' : '')}
            onClick={() => set({ fitting: !d.fitting })}
          >
            <span className="bw-addon-check" aria-hidden="true">{d.fitting ? '✓' : '+'}</span>
            <span className="bw-addon-text">
              <span className="eyebrow">{fx.eyebrow}</span>
              <strong>{fx.title}</strong>
              <span>{fx.text}</span>
              <span className="bw-addon-price">{fx.price ? format(fx.price, { price: price(FITTING_BRL) }) : price(FITTING_BRL)}</span>
            </span>
          </button>
          {d.fitting && fittingPicker}
        </div>
        {cangaCard}
        <FlowDayCard d={d} set={set} beach={beach} beachName={beachName} guests={guests} todayIso={todayIso} price={price} />
      </div>
    </section>
  )
}

// Version D, step 4: "Your beach day" as its own optional step, with two equal choices.
export function FlowDayStep({ d, set, beach, beachName, guests, todayIso, price }) {
  const { t, lang } = useI18n()
  const w = t.beachesWizard
  const fl = w.flow || {}
  const bs = w.beachDayStep
  const spot = beach ? (beach.id === 'ipanema' ? 'Posto 9' : beach.name) : ''
  const choice = d.beachDayChoice
  const pick = (c) => set({ beachDayChoice: c, beachDay: c === 'add' })
  const included = (
    <details className="beach-addon-details bw-day-included" open>
      <summary>{t.home.beaches.addon.details}</summary>
      <ul>
        {t.home.beaches.addon.included.map((line) => (
          <li key={line}>{priceCopy(line, lang)}</li>
        ))}
      </ul>
    </details>
  )
  return (
    <div className={'bw-day-card bw-flow-day bw-daystep-card' + (choice === 'add' ? ' is-selected' : '')}>
      {beach && (
        <div className="bw-day-photo">
          <img src={cPhoto(beach.printId)} alt="" />
          <span className="bw-day-photo-name" lang="pt-BR">{beach.name}</span>
        </div>
      )}
      <div className="bw-day-copy">
        <p className="eyebrow">{fl.optional} · {fl.dayTitle}</p>
        <h2>{beach ? format(fl.hook || '{spot}', { spot }) : bs.cardTitleNoBeach}</h2>
        <p>{beachOnly(beach && t.home.beaches.items[beach.id]?.day) || bs.text}</p>
        <p className="bw-day-price">{format(w.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</p>
        <div className="bw-daystep-choices" role="radiogroup" aria-label={bs.choicesAria}>
          <button type="button" role="radio" aria-checked={choice === 'add'} className={'bw-daystep-choice' + (choice === 'add' ? ' is-selected' : '')} onClick={() => pick('add')}>
            <span className="bw-daystep-choice-mark" aria-hidden="true">{choice === 'add' ? '✓' : ''}</span>
            <strong>{bs.add}</strong>
            <span>{format(w.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</span>
          </button>
          <button type="button" role="radio" aria-checked={choice === 'skip'} className={'bw-daystep-choice' + (choice === 'skip' ? ' is-selected' : '')} onClick={() => pick('skip')}>
            <span className="bw-daystep-choice-mark" aria-hidden="true">{choice === 'skip' ? '✓' : ''}</span>
            <strong>{bs.skip}</strong>
            <span>{bs.skipNote}</span>
          </button>
        </div>
        {included}
        {choice === 'add' && (
          <div className="bw-flow-day-open">
            <div className="bw-day-meta">
              <div className="bw-day-guests" role="group" aria-label={bs.guestsAria}>
                <span className="bw-day-guests-label">{bs.guestsLabel}</span>
                <button type="button" className="bw-day-guest-btn" onClick={() => set({ guests: Math.max(1, guests - 1) })} disabled={guests <= 1} aria-label={bs.fewerGuests}>−</button>
                <span className="bw-day-guest-count" aria-live="polite">{guests}</span>
                <button type="button" className="bw-day-guest-btn" onClick={() => set({ guests: Math.min(8, guests + 1) })} disabled={guests >= 8} aria-label={bs.moreGuests}>+</button>
              </div>
              <label className="bw-flow-day-date">
                <span>{fl.dayDate}</span>
                <input type="date" value={d.beachDayDate || ''} min={todayIso} onChange={(e) => set({ beachDayDate: e.target.value })} />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Versions D and E: optional "Matching canga in your print" add-on, same card style as the fitting card.
export function MatchingCangaCard({ d, set, beach, price, cangaBrl, thumb, className = '' }) {
  const { t, lang } = useI18n()
  const fl = t.beachesWizard.flow || {}
  const on = !!d.matchCanga
  return (
    <div className={'bw-addon-block bw-canga-addon' + (on ? ' is-selected' : '') + (className ? ' ' + className : '')}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className={'bw-addon-card bw-fitting-card bw-canga-card' + (on ? ' is-selected' : '')}
        onClick={() => set({ matchCanga: !on })}
      >
        <span className="bw-addon-check" aria-hidden="true">{on ? '✓' : '+'}</span>
        <span className="bw-addon-text">
          <span className="eyebrow">{fl.optional}</span>
          <strong>{fl.cangaTitle}</strong>
          <span className="bw-fit-inline-meta">+ {price(cangaBrl)}</span>
        </span>
        {thumb && <span className="bw-canga-thumb">{thumb}</span>}
      </button>
    </div>
  )
}
