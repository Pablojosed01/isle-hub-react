interface Props {
  rating: number;  // 0–5, supports halves
  size?: number;
  color?: string;
}

export function StarRating({ rating, size = 14, color = "#ffd700" }: Props) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map(n => {
        const fill = rating >= n ? 1 : rating >= n - 0.5 ? 0.5 : 0;
        return (
          <svg key={n} width={size} height={size} viewBox="0 0 20 20" fill="none">
            <defs>
              <linearGradient id={`star-${n}-${size}`} x1="0" x2="1" y1="0" y2="0">
                <stop offset={`${fill * 100}%`} stopColor={color} />
                <stop offset={`${fill * 100}%`} stopColor="transparent" />
              </linearGradient>
            </defs>
            {/* Outline star */}
            <path
              d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.49L10 14.27 5.06 16.7 6 11.21l-4-3.9 5.53-.8z"
              fill="rgba(255,255,255,0.1)"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="0.5"
            />
            {/* Filled portion */}
            {fill > 0 && (
              <path
                d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.49L10 14.27 5.06 16.7 6 11.21l-4-3.9 5.53-.8z"
                fill={fill === 1 ? color : `url(#star-${n}-${size})`}
              />
            )}
          </svg>
        );
      })}
    </div>
  );
}

export function StarRatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className="transition-transform hover:scale-110"
        >
          <svg width={24} height={24} viewBox="0 0 20 20">
            <path
              d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.49L10 14.27 5.06 16.7 6 11.21l-4-3.9 5.53-.8z"
              fill={value >= n ? "#ffd700" : "rgba(255,255,255,0.1)"}
              stroke={value >= n ? "#ffd70050" : "rgba(255,255,255,0.1)"}
              strokeWidth="0.5"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
