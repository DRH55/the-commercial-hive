// Sits flush with the top edges of a .card (which has 24px padding).
export default function CardPhoto({ url }) {
  if (!url) return null;
  return (
    <div className="-mx-6 -mt-6 mb-4">
      <img src={url} alt="" loading="lazy" className="w-full aspect-video object-cover rounded-t-[3px]" />
    </div>
  );
}
