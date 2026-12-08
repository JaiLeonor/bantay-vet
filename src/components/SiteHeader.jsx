// `home` is '' on the home page and '/' on other pages (the 404), so the section links go back to the home page.
export default function SiteHeader({ home = '' }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <p className="concept-bar">
        Concept site: Bantay Vet is a made-up clinic. Designed and built by <a href="https://github.com/JaiLeonor">Jairus Leonor</a>.
      </p>

      <header className="site-head">
        <a className="logo" href={home || '#top'}>Bantay <span>Vet</span></a>
        <nav aria-label="Main">
          <ul className="nav">
            <li><a href={`${home}#services`}>Services</a></li>
            <li><a href={`${home}#vets`}>Our vets</a></li>
            <li><a href={`${home}#find`}>Find us</a></li>
          </ul>
        </nav>
        <a className="btn btn-small" href={`${home}#book`}>Book a visit</a>
      </header>

      <div className="emergency" role="note">
        <strong>24/7 emergency line</strong>
        <span>(02) 8000 0000 <span className="sample">sample number</span></span>
      </div>
    </>
  )
}
