"use client";
import { useEffect, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { loadImage, PHOTO_RATIO } from "@/lib/articlePhoto";

// photo: { img, url, mode, position } or null
export default function PhotoPicker({ photo, onChange, chooseLabel = "Choose a photo" }) {
  const [error, setError] = useState("");

  useEffect(() => {
    const url = photo?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [photo?.url]);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try {
      const { img, url } = await loadImage(file);
      onChange({ img, url, mode: "fill", position: 50 });
    } catch {
      setError("We couldn't open that file. Please choose a JPG or PNG. If it's an iPhone photo saved as HEIC, take a screenshot of it and upload that instead.");
    }
  }

  const ratio = photo ? photo.img.naturalWidth / photo.img.naturalHeight : PHOTO_RATIO;
  const canMove = photo?.mode === "fill" && Math.abs(ratio - PHOTO_RATIO) > 0.02;
  const modeClass = (mode) => `btn-ghost ${photo.mode === mode ? "bg-amber text-cream border-amber" : ""}`;

  return (
    <div>
      {photo && (
        <div className="mb-2.5">
          <div className="aspect-video w-full overflow-hidden rounded border border-line bg-cream">
            <img
              src={photo.url}
              alt="Preview of how your photo will appear"
              className={`w-full h-full ${photo.mode === "fill" ? "object-cover" : "object-contain"}`}
              style={{ objectPosition: photo.mode === "fill" ? `${photo.position}% ${photo.position}%` : "center" }}
            />
          </div>
          <div className="flex gap-2 flex-wrap mt-2.5">
            <button type="button" className={modeClass("fill")} onClick={() => onChange({ ...photo, mode: "fill" })}>Fill the frame</button>
            <button type="button" className={modeClass("fit")} onClick={() => onChange({ ...photo, mode: "fit" })}>Show the whole picture</button>
          </div>
          {canMove && (
            <label className="block text-[12.5px] text-charcoal-soft mt-2.5">
              Slide to move the picture {ratio < PHOTO_RATIO ? "up or down" : "left or right"}
              <input
                type="range" min="0" max="100" value={photo.position}
                onChange={(e) => onChange({ ...photo, position: Number(e.target.value) })}
                className="block w-full accent-amber mt-1.5"
              />
            </label>
          )}
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        <label className="btn-ghost cursor-pointer inline-flex items-center gap-1.5 focus-within:border-amber">
          <ImagePlus size={14} /> {photo ? "Choose a different photo" : chooseLabel}
          <input type="file" accept="image/*" className="sr-only" onChange={pick} />
        </label>
        {photo && (
          <button type="button" className="btn-ghost inline-flex items-center gap-1.5" onClick={() => onChange(null)}>
            <Trash2 size={13} /> Remove
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
