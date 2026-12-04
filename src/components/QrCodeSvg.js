'use client';

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isFinderCell(r, c, size) {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= size - 7;
  const inBottomLeft = r >= size - 7 && c < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

  const lr = r < 7 ? r : r - (size - 7);
  const lc = c < 7 ? c : c - (size - 7);

  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
  return false;
}

export default function QrCodeSvg({ value, size = 200 }) {
  const modules = 21;
  let seed = hashString(String(value || 'BAMBU-QR'));

  const cells = [];
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      const finder = isFinderCell(r, c, modules);
      let dark = false;

      if (finder !== null) {
        dark = finder;
      } else if (
        (r === 7 && c <= 7) ||
        (c === 7 && r <= 7) ||
        (r === 7 && c >= modules - 8) ||
        (c === modules - 8 && r <= 7) ||
        (r === modules - 8 && c <= 7) ||
        (c === 7 && r >= modules - 8)
      ) {
        dark = false;
      } else {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        dark = (seed & 1) === 1;
      }

      if (dark) {
        cells.push(<rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#1c1917" />);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${modules + 2} ${modules + 2}`}
      className="bg-white rounded-xl border border-stone-200 p-2 mx-auto"
      role="img"
      aria-label={`Código QR Simple ${value}`}
    >
      <rect width={modules + 2} height={modules + 2} fill="#ffffff" />
      {cells}
    </svg>
  );
}
