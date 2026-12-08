import { SERVICES } from '../data/services.js'
import { peso } from '../lib/format.js'

export default function Services() {
  return (
    <section className="services" id="services" aria-labelledby="services-h">
      <div className="services-text">
        <h2 id="services-h">Services and prices</h2>
        <p>Starting prices for a healthy adult pet. We always tell you the full cost before we start.</p>
        <ul className="price-list" id="price-list">
          {SERVICES.map((s) => (
            <li key={s.id}>
              <span className="p-name">{s.name}</span>
              <span className="p-price">{`from ${peso(s.price)}`}</span>
              <span className="p-desc">{s.desc}</span>
            </li>
          ))}
        </ul>
      </div>
      <figure className="services-pic">
        <img
          src="/img/yawning-cat-portrait-8423278464.jpg"
          width="1920"
          height="2440"
          alt="A tabby cat mid-yawn, showing its teeth"
          loading="lazy"
          decoding="async"
        />
      </figure>
    </section>
  )
}
