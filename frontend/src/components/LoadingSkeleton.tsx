interface Props {
  className?: string;
  width?: string;
  height?: string;
}

/**
 * A single shimmer skeleton block.
 * Stack multiples with different widths/heights to compose loading states.
 */
export default function LoadingSkeleton({
  className = '',
  width = '100%',
  height = '1rem',
}: Props) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
