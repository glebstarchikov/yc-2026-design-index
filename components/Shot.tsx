export default function Shot({
  src,
  alt,
  sizes,
  className,
  priority = false,
  loading,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  /** High-priority fetch for the largest above-the-fold image. */
  priority?: boolean;
  loading?: "eager" | "lazy";
}) {
  const s640 = src.replace("/screenshots/", "/screenshots/w640/");
  const s960 = src.replace("/screenshots/", "/screenshots/w960/");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={src}
      srcSet={`${s640} 640w, ${s960} 960w, ${src} 1200w`}
      sizes={sizes}
      alt={alt}
      width={1200}
      height={750}
      loading={loading ?? (priority ? "eager" : "lazy")}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
