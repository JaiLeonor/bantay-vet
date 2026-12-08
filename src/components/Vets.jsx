// photo: the photo's files from src/lib/photos.js.
export default function Vets({ photo }) {
  return (
    <section className="vets" id="vets" aria-labelledby="vets-h">
      <h2 id="vets-h">Our vets</h2>
      <div className="vet-list">
        <article className="vet">
          <h3>Dr. Paolo Santos</h3>
          <p className="vet-role">Dogs · surgery</p>
          <p>Fifteen years in practice. Handles our spay and neuter days and anything with stitches.</p>
        </article>
        <article className="vet">
          <h3>Dr. Bea Villanueva</h3>
          <p className="vet-role">Cats · dental care</p>
          <p>Runs our quiet, cats-only hours on Tuesday and Thursday mornings, away from barking.</p>
        </article>
        <figure className="vet-pic">
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(max-width: 500px) calc(100vw - 40px), (max-width: 860px) 92vw, (max-width: 1400px) calc(34.5vw - 24px), 474px"
            width={photo.width}
            height={photo.height}
            alt="A silver tabby cat with amber eyes lying on a brick path"
            loading="lazy"
            decoding="async"
          />
        </figure>
      </div>
      <p className="sample-note">Sample vets for this concept site.</p>
    </section>
  )
}
