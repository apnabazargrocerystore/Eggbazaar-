interface QrCodeCardProps {
  value: string;
  label: string;
  sublabel?: string;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildMatrix(value: string, size = 21): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const placeFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[rr][cc] = false;
        } else if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          grid[rr][cc] = true;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
    reserved[6][i] = true;
    reserved[i][6] = true;
  }

  let seed = hashSeed(value);
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (reserved[r][c]) continue;
      seed = Math.imul(seed ^ (seed >>> 13), 1274126177) >>> 0;
      seed = (seed + r * 31 + c * 17) >>> 0;
      grid[r][c] = (seed & 3) !== 0 && ((r + c + seed) % 2 === 0 || (seed & 7) === 1);
    }
  }

  return grid;
}

export function QrCodeCard({ value, label, sublabel }: QrCodeCardProps) {
  const size = 21;
  const matrix = buildMatrix(value, size);

  return (
    <div className="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-surface-container-lowest border-2 border-outline shadow-sm">
      <div className="p-2 rounded-xl bg-white border border-outline-variant shadow-inner">
        <svg
          width="148"
          height="148"
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`QR code for ${label}`}
          className="block w-[140px] h-[140px] sm:w-[152px] sm:h-[152px]"
          shapeRendering="crispEdges"
        >
          <rect width={size} height={size} fill="#FFFFFF" />
          {matrix.map((row, r) =>
            row.map((filled, c) =>
              filled ? (
                <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#790033" />
              ) : null
            )
          )}
        </svg>
      </div>
      <div className="text-center">
        <p className="text-xs font-bold text-on-surface">{label}</p>
        {sublabel && (
          <p className="font-mono text-[11px] font-bold text-primary tabular-nums">{sublabel}</p>
        )}
      </div>
    </div>
  );
}
