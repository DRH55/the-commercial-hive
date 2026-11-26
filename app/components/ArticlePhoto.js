export default function ArticlePhoto({ url, credit, title, className = "" }) {
  if (!url) return null;
  return (
    <figure className={className}>
      <img src={url} alt={`Image for ${title}`} className="w-full aspect-video object-cover rounded border border-line" />
      {credit && <figcaption className="text-[11.5px] text-charcoal-soft mt-1.5">Image credit: {credit}</figcaption>}
    </figure>
  );
}
