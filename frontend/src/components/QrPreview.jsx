import { useMemo } from 'react'

const GRID_SIZE = 21

function hashString(input) {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function isFinderZone(row, col) {
  const topLeft = row < 7 && col < 7
  const topRight = row < 7 && col >= GRID_SIZE - 7
  const bottomLeft = row >= GRID_SIZE - 7 && col < 7
  return topLeft || topRight || bottomLeft
}

function finderBit(localRow, localCol) {
  if (localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6) {
    return true
  }
  if (localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4) {
    return true
  }
  return false
}

function buildMatrix(value) {
  const seed = hashString(value || 'linkpulse')
  const matrix = []

  for (let r = 0; r < GRID_SIZE; r += 1) {
    const row = []
    for (let c = 0; c < GRID_SIZE; c += 1) {
      if (isFinderZone(r, c)) {
        const lr = r >= GRID_SIZE - 7 ? r - (GRID_SIZE - 7) : r
        const lc = c >= GRID_SIZE - 7 ? c - (GRID_SIZE - 7) : c
        row.push(finderBit(lr, lc))
      } else if (
        (r === 7 && c < 8) ||
        (c === 7 && r < 8) ||
        (r === 7 && c >= GRID_SIZE - 8) ||
        (c === GRID_SIZE - 8 && r < 8) ||
        (r === GRID_SIZE - 8 && c < 8) ||
        (c === 7 && r >= GRID_SIZE - 8)
      ) {
        row.push(false)
      } else {
        const mix = hashString(`${seed}-${r}-${c}`)
        row.push((mix & 1) === 1)
      }
    }
    matrix.push(row)
  }

  return matrix
}

export function QrPreview({ value, alias }) {
  const matrix = useMemo(() => buildMatrix(value), [value])
  const cellSize = 8
  const padding = 16
  const totalSize = GRID_SIZE * cellSize + padding * 2

  const handleDownload = () => {
    const rects = []
    matrix.forEach((row, r) => {
      row.forEach((filled, c) => {
        if (filled) {
          rects.push(
            `<rect x="${padding + c * cellSize}" y="${padding + r * cellSize}" width="${cellSize}" height="${cellSize}" rx="1.2" fill="#0e1f1a" />`
          )
        }
      })
    })
    const svgSource = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" width="512" height="512"><rect width="${totalSize}" height="${totalSize}" fill="#ffffff" rx="16" />${rects.join('')}</svg>`
    const blob = new Blob([svgSource], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `linkpulse-${alias || 'qr'}.svg`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col items-center">
      <div className="rounded-2xl border border-sage-border bg-white p-4 shadow-[0_12px_28px_rgba(14,31,26,0.08)]">
        <svg
          viewBox={`0 0 ${totalSize} ${totalSize}`}
          className="h-[184px] w-[184px]"
          role="img"
          aria-label={`Stylized QR code preview for ${alias}`}
        >
          <rect width={totalSize} height={totalSize} fill="#ffffff" rx="12" />
          {matrix.map((row, r) =>
            row.map((filled, c) =>
              filled ? (
                <rect
                  key={`${r}-${c}`}
                  x={padding + c * cellSize}
                  y={padding + r * cellSize}
                  width={cellSize}
                  height={cellSize}
                  rx="1.2"
                  fill="#0e1f1a"
                />
              ) : null
            )
          )}
        </svg>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="lp-btn-coral mt-4 w-full py-2.5 text-[13px]"
      >
        Download QR (.svg)
      </button>

      <p className="mt-2.5 text-center font-mono text-[10.5px] leading-[1.5] text-ink-subtle">
        Stylized preview &mdash; connect a QR encoder in production for camera
        scanning.
      </p>
    </div>
  )
}
