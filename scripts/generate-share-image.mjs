import sharp from "sharp";

const portrait = (
  await sharp("public/images/marielys-carvajal.webp").png().toBuffer()
).toString("base64");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><clipPath id="portrait"><circle cx="940" cy="315" r="240"/></clipPath></defs><rect width="1200" height="630" fill="#faf7f4"/><rect x="685" width="515" height="630" fill="#f2dfdc"/><image x="700" y="75" width="480" height="480" href="data:image/webp;base64,${portrait}" clip-path="url(#portrait)"/><g font-family="Arial,sans-serif"><text x="65" y="118" font-size="65" font-weight="700" fill="#242122">M</text><path d="M126 62v70" stroke="#7e3547" stroke-width="2"/><text x="141" y="118" font-size="65" font-weight="700" fill="#242122">C</text><text x="65" y="207" font-size="31" font-weight="700" fill="#7e3547">MARIELYS CARVAJAL</text><text x="65" y="249" font-size="23" letter-spacing="3" fill="#494144">BIENES Y RAÍCES</text><text x="65" y="350" font-size="51" font-weight="700" fill="#242122">Tu próximo hogar.</text><text x="65" y="414" font-size="51" font-weight="700" fill="#7e3547">Tu nueva historia.</text><text x="65" y="509" font-size="25" fill="#494144">Inmuebles en alquiler · Portoviejo</text><text x="65" y="550" font-size="22" fill="#494144">Atención directa y personalizada</text></g></svg>`;
await sharp(
  Buffer.from(
    svg
      .replace("data:image/webp", "data:image/png")
      .replace(
        "Inmuebles en alquiler · Portoviejo",
        "Venta y alquiler · Portoviejo",
      ),
    "utf8",
  ),
)
  .png({ compressionLevel: 9 })
  .toFile("public/images/og-marielys.png");
console.log("Sharing image generated (UTF-8).");
