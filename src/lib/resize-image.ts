/**
 * Reduz a foto no próprio navegador antes do upload: JPEG, lado maior até
 * `max` px. Fotos de celular de 5 MB viram ~250 KB.
 */
export async function resizeImage(file: File, max = 1600, quality = 0.85) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao converter a foto."))), "image/jpeg", quality),
    );
    return { blob, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
