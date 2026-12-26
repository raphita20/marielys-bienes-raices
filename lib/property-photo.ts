/** Resize phone photos before uploading; canvas re-encoding strips EXIF metadata. */
export async function preparePropertyPhoto(file: File): Promise<File> {
  if (file.size > 25 * 1024 * 1024)
    throw new Error(
      "Una foto supera los 25 MB. Elige una versión más pequeña.",
    );
  if (
    !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) &&
    !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
  ) {
    throw new Error(
      "Selecciona fotografías JPG, PNG o WebP. HEIC funciona si tu navegador puede abrirlo.",
    );
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error(
        "No pudimos abrir una foto. Si está en HEIC, conviértela a JPG o selecciona una versión compatible.",
      );
    }
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error("Esta imagen no se puede abrir.");
    const scale = Math.min(
      1,
      1920 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx)
      throw new Error(
        "No pudimos preparar la fotografía. Intenta con otro navegador.",
      );
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    canvas.width = 0;
    canvas.height = 0;
    if (!blob || blob.size > 5 * 1024 * 1024)
      throw new Error(
        "No pudimos reducir una foto a menos de 5 MB. Elige una versión más pequeña.",
      );
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, {
      type: "image/jpeg",
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
