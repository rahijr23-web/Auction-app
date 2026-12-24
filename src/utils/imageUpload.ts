export async function readImageFileAsDataUrl(
  file: File,
  maxDimension = 320,
  quality = 0.82,
  forceJpeg = false,
): Promise<string> {
  const isImageExt = /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name || '');
  if (!file.type.startsWith('image/') && !isImageExt) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  // Resize/compress via offscreen canvas to keep real-time sync fast
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    image.src = rawDataUrl;
  });

  const largest = Math.max(img.width, img.height);
  const scale = largest > maxDimension ? maxDimension / largest : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  if (forceJpeg) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Preserve transparency for PNG/WebP logos when not forcing JPEG
  const usePng = !forceJpeg && (file.type === 'image/png' || file.type === 'image/webp');
  let output = usePng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
  if (output.length > (forceJpeg ? 95000 : 320000)) {
    output = canvas.toDataURL('image/jpeg', 0.68);
  }
  return output;
}
