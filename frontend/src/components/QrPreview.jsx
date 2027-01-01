import { useEffect, useState } from 'react'
import { urlsApi } from '../lib/api'

export function QrPreview({ alias }) {
  const [imageUrl, setImageUrl] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(Boolean(alias))

  useEffect(() => {
    if (!alias) return undefined

    let active = true
    let createdObjectUrl = null

    urlsApi
      .fetchQrBlob(alias)
      .then((blob) => {
        if (!active) return
        createdObjectUrl = URL.createObjectURL(blob)
        setImageUrl(createdObjectUrl)
      })
      .catch((err) => {
        if (!active) return
        setImageUrl(null)
        setError(err?.message || 'Unable to load QR code from the backend.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl)
      }
    }
  }, [alias])

  const handleDownload = () => {
    if (!imageUrl) return
    const anchor = document.createElement('a')
    anchor.href = imageUrl
    anchor.download = `linkpulse-${alias || 'qr'}.png`
    anchor.click()
  }

  return (
    <div className="flex flex-col items-center">
      <div className="flex h-[216px] w-[216px] items-center justify-center rounded-2xl border border-sage-border bg-white p-4 shadow-[0_12px_28px_rgba(14,31,26,0.08)]">
        {!alias && (
          <p className="text-center font-mono text-[11px] text-ink-subtle">
            No link selected
          </p>
        )}
        {alias && loading && (
          <p className="text-center font-mono text-[11px] text-ink-subtle">
            Loading QR code...
          </p>
        )}
        {alias && !loading && error && (
          <p className="text-center text-[12px] leading-[1.45] text-[#8d5232]">
            {error}
          </p>
        )}
        {alias && !loading && !error && imageUrl && (
          <img
            src={imageUrl}
            alt={`Scannable QR code for /${alias}`}
            className="h-[184px] w-[184px] object-contain"
          />
        )}
      </div>

      <button
        type="button"
        onClick={handleDownload}
        disabled={!alias || !imageUrl}
        className="lp-btn-coral mt-4 w-full py-2.5 text-[13px] disabled:cursor-not-allowed disabled:opacity-55"
      >
        Download QR (.png)
      </button>

      <p className="mt-2.5 text-center font-mono text-[10.5px] leading-[1.5] text-ink-subtle">
        Generated live by the LinkPulse backend &mdash; ready for camera
        scanning.
      </p>
    </div>
  )
}
