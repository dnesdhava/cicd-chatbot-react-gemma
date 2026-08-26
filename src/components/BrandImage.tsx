import { useState } from 'react';

interface Props {
  src: string;
  alt: string;
  fallback: string;
  className: string;
}

export default function BrandImage({ src, alt, fallback, className }: Props) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const imageUnavailable = !src || failedSource === src;
  const classes = ['brand-image', className, imageUnavailable ? 'brand-image--fallback' : '']
    .filter(Boolean)
    .join(' ');

  if (imageUnavailable) {
    return (
      <span className={classes} role="img" aria-label={alt}>
        {fallback}
      </span>
    );
  }

  return <img className={classes} src={src} alt={alt} onError={() => setFailedSource(src)} />;
}