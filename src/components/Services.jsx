import { SERVICES } from '../data/services.js'
import { peso } from '../lib/format.js'

// photo: the photo's files from src/lib/photos.js.
export default function Services({ photo }) {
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
          src={photo.src}
          srcSet={photo.srcSet}
          sizes="(max-width: 500px) calc(100vw - 40px), (max-width: 860px) 92vw, (max-width: 1400px) calc(40vw - 21px), 557px"
          width={photo.width}
          height={photo.height}
          alt="A tabby cat mid-yawn, showing its teeth"
          loading="lazy"
          decoding="async"
        />
      </figure>
    </section>
  )
}
