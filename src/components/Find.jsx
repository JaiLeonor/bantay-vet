// Address, hours and the map. `children` is the hours table, passed in from index.astro.
export default function Find({ children }) {
  return (
    <section className="find" id="find" aria-labelledby="find-h">
      <div className="find-text">
        <h2 id="find-h">Find us</h2>
        <p className="address">
          Kamuning, Quezon City<br />
          <span className="sample">Sample address for this concept</span>
        </p>
        <p>Ground floor with a ramp. Two parking slots in front; cats can wait in a separate room.</p>
        {children}
        <p className="note">Outside these hours, call the emergency line.</p>
      </div>
      <div className="map">
        <iframe
          title="Map of Kamuning, Quezon City"
          src="https://www.openstreetmap.org/export/embed.html?bbox=121.0290%2C14.6250%2C121.0430%2C14.6340&layer=mapnik"
          loading="lazy"
        />
        <a className="map-link" href="https://www.openstreetmap.org/?mlat=14.6295&mlon=121.0360#map=17/14.6295/121.0360">Open the map</a>
      </div>
    </section>
  )
}
