// Contributors can pick any picture. Before it leaves their browser it is fitted
// into one standard wide (16:9) frame and re-saved as a small JPEG, which also
// strips hidden details such as the location a phone records in a photo.
export const PHOTO_BUCKET = "article-images";
export const PHOTO_RATIO = 16 / 9;
const MAX_WIDTH = 1600;
const BACKGROUND = "#FAF5EA";

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable image"));
    };
    img.onload = () => (img.naturalWidth && img.naturalHeight ? resolve({ img, url }) : fail());
    img.onerror = fail;
    img.src = url;
  });
}

// mode "fill" crops to the frame (position 0-100 picks which part shows, matching
// CSS object-position in the preview). mode "fit" keeps the whole picture.
function renderPhoto({ img, mode, position }) {
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  const canvas = document.createElement("canvas");
  const frameWidth = mode === "fill" ? Math.min(sw, sh * PHOTO_RATIO) : Math.max(sw, sh * PHOTO_RATIO);
  canvas.width = Math.max(1, Math.round(Math.min(MAX_WIDTH, frameWidth)));
  canvas.height = Math.max(1, Math.round(canvas.width / PHOTO_RATIO));

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (mode === "fill") {
    const cropHeight = frameWidth / PHOTO_RATIO;
    ctx.drawImage(
      img,
      ((sw - frameWidth) * position) / 100, ((sh - cropHeight) * position) / 100, frameWidth, cropHeight,
      0, 0, canvas.width, canvas.height
    );
  } else {
    const scale = canvas.width / frameWidth;
    ctx.drawImage(img, (canvas.width - sw * scale) / 2, (canvas.height - sh * scale) / 2, sw * scale, sh * scale);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("could not process image"))), "image/jpeg", 0.85);
  });
}

// Photos live in the article author's folder, so deleting a profile removes them.
export async function uploadArticlePhoto(supabase, authorId, photo) {
  const blob = await renderPhoto(photo);
  const path = `${authorId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function removeArticlePhoto(supabase, url) {
  const path = url?.split(`/${PHOTO_BUCKET}/`)[1];
  if (path) await supabase.storage.from(PHOTO_BUCKET).remove([path]);
}

// Profile photos keep their shape but are re-saved for the same reason: so no
// location or camera details are ever published. Any file size is accepted.
export async function cleanProfilePhoto(file) {
  const { img, url } = await loadImage(file);
  try {
    const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("could not process image"))), "image/jpeg", 0.88);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
