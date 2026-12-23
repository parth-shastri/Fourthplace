import assets from "./image-assets.json";

export function imageProps(source) {
  const asset = assets[source];
  if (!asset) return { src: source };
  const preview =
    asset.variants.find((variant) => variant.width >= 1280) ||
    asset.variants.at(-1);
  return {
    src: preview.src,
    srcSet: asset.variants
      .map((variant) => `${variant.src} ${variant.width}w`)
      .join(", "),
    sizes: "(max-width: 639px) 100vw, 50vw",
    width: asset.width,
    height: asset.height,
  };
}
