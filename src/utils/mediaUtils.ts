/**
 * Compresses an uploaded image file or video frame to a compact JPEG Base64 string
 * (without data URI prefix) guaranteed to stay under 300,000 characters.
 */
export async function encodeImageFileToCompactBase64(
  file: Blob,
  maxDim = 640,
): Promise<string | null> {
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
    return await compressDataUrlToCompactBase64(dataUrl, maxDim);
  } catch {
    return null;
  }
}

export async function compressDataUrlToCompactBase64(
  dataUrl: string,
  maxDim = 640,
): Promise<string | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to decode image'));
      image.src = dataUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let quality = 0.78;
    let encoded = extractBase64(canvas.toDataURL('image/jpeg', quality));
    while (encoded.length > 260000 && quality > 0.35) {
      quality -= 0.12;
      encoded = extractBase64(canvas.toDataURL('image/jpeg', quality));
    }
    return encoded.length <= 300000 ? encoded : null;
  } catch {
    return null;
  }
}

export function extractBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

export function base64ToImageSrc(base64?: string | null): string | null {
  if (!base64 || !base64.trim()) return null;
  if (base64.startsWith('data:')) return base64;
  return `data:image/jpeg;base64,${base64}`;
}
