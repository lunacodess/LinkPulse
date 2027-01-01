import { useMemo, useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import { parseBulkCsv } from '../data/workspaceData'

const SAMPLE_CSV = `destination_url,alias,campaign
https://example.com/summer-guide,summer-guide,
https://example.com/api-reference,api-ref,
not-a-valid-url,broken-row,`

export function BulkImportPage({
  onNavigate,
  existingLinks = [],
  campaigns = [],
  onImportLinks,
  accountName,
  onSignOut,
}) {
  const [csvText, setCsvText] = useState('')
  const [importing, setImporting] = useState(false)
  const [importReport, setImportReport] = useState(null)
  const [status, setStatus] = useState(null)

  const existingAliases = useMemo(
    () => existingLinks.map((link) => link.shortCode),
    [existingLinks]
  )

  const campaignByName = useMemo(() => {
    const map = new Map()
    campaigns.forEach((camp) => {
      map.set(camp.name.trim().toLowerCase(), camp.id)
    })
    return map
  }, [campaigns])

  const parsedRows = useMemo(
    () => parseBulkCsv(csvText, existingAliases),
    [csvText, existingAliases]
  )

  const summary = useMemo(
    () => ({
      total: parsedRows.length,
      valid: parsedRows.filter((r) => r.status === 'valid').length,
      invalid: parsedRows.filter((r) => r.status === 'invalid').length,
      duplicate: parsedRows.filter((r) => r.status === 'duplicate').length,
    }),
    [parsedRows]
  )

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result)
        setImportReport(null)
        setStatus({
          tone: 'info',
          message: `Loaded "${file.name}". Review flagged rows before importing.`,
        })
      }
    }
    reader.readAsText(file)
  }

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'linkpulse-sample.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async () => {
    const validRows = parsedRows.filter((row) => row.status === 'valid')
    if (!validRows.length) {
      setStatus({
        tone: 'error',
        message: 'No valid rows are ready to import.',
      })
      return
    }

    const items = validRows.map((row) => {
      const matchedCampaignId = row.campaign
        ? campaignByName.get(row.campaign.trim().toLowerCase()) ?? null
        : null
      return {
        row_number: row.rowNumber,
        original_url: row.destinationUrl,
        custom_alias: row.alias || null,
        campaign_id: matchedCampaignId,
      }
    })

    setImporting(true)
    setStatus(null)
    setImportReport(null)

    try {
      const report = await onImportLinks(items)
      setImportReport(report)
      setStatus({
        tone: report.created_count > 0 ? 'success' : 'error',
        message: `Backend import finished: ${report.created_count} created, ${report.duplicate_count} duplicate, ${report.invalid_count} invalid, ${report.error_count} error.`,
      })
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err?.message || 'Bulk import request failed.',
      })
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/import"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={accountName}
        onSignOut={onSignOut}
      />

      <main className="flex-1">
        {/* Hero Band */}
        <section className="hero-radial px-5 pt-10 pb-20 sm:px-6 sm:pt-12 sm:pb-24 lg:px-10">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="lp-pill-dark">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span>LinkPulse / Bulk Import</span>
              </div>
              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                Bulk Import
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Upload CSV files; rows are validated locally and verified again
                by FastAPI before import.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCsvText(SAMPLE_CSV)
                  setImportReport(null)
                  setStatus(null)
                }}
                className="lp-btn-outline-dark w-fit"
              >
                Load example CSV
              </button>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="lp-btn-outline-dark w-fit"
              >
                Download sample CSV
              </button>
            </div>
          </div>
        </section>

        {/* Cream Workspace */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 max-w-[1120px] space-y-6">
            {/* Summary Counters */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Parsed', value: summary.total, bar: 'bg-forest-dark' },
                { label: 'Valid', value: summary.valid, bar: 'bg-mint' },
                { label: 'Invalid URL', value: summary.invalid, bar: 'bg-coral' },
                {
                  label: 'Duplicate',
                  value: summary.duplicate,
                  bar: 'bg-coral-muted',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="relative overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] p-5 shadow-[0_14px_32px_rgba(14,31,26,0.06)]"
                >
                  <span
                    className={`absolute top-0 bottom-0 left-0 w-[3px] ${stat.bar}`}
                    aria-hidden="true"
                  />
                  <p className="font-mono text-[10px] tracking-[0.12em] text-ink-subtle uppercase">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-mono text-[1.7rem] font-medium text-ink tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Upload + Paste CSV Card */}
            <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_18px_40px_rgba(14,31,26,0.08)] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-[1.1rem] font-bold text-ink">
                    CSV source
                  </h2>
                  <p className="mt-1 text-[12.5px] text-ink-muted">
                    Columns:{' '}
                    <span className="font-mono text-ink">
                      destination_url,alias,campaign
                    </span>{' '}
                    (alias &amp; campaign optional; campaign must match an
                    existing campaign name).
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-forest-emerald/35 bg-sage px-4 py-2 text-[12.5px] font-semibold text-forest-dark transition-colors hover:bg-mint/25">
                  Upload .csv file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <textarea
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value)
                  setImportReport(null)
                  if (status) setStatus(null)
                }}
                rows={6}
                placeholder={SAMPLE_CSV}
                aria-label="CSV rows input"
                className="lp-input-light mt-4 font-mono text-[12.5px] leading-[1.6]"
              />

              <div className="mt-4">
                <StatusBanner status={status} surface="light" />
              </div>
            </div>

            {/* Backend Confirmed Import Results */}
            {importReport && (
              <div className="overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] shadow-[0_14px_32px_rgba(14,31,26,0.06)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.08] px-6 py-4">
                  <h2 className="text-[1rem] font-bold text-ink">
                    Backend import report
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('/links')}
                    className="text-[12.5px] font-semibold text-forest-emerald hover:text-forest-dark"
                  >
                    View My Links &rarr;
                  </button>
                </div>
                <ul className="divide-y divide-ink/[0.08]">
                  {importReport.results.map((row, index) => (
                    <li
                      key={`${row.row_number ?? index}-${row.short_code ?? 'auto'}`}
                      className="flex flex-col gap-2 px-6 py-3.5 lg:grid lg:grid-cols-[54px_1.35fr_0.8fr_auto] lg:items-center lg:gap-4"
                    >
                      <span className="font-mono text-[11px] text-ink-subtle">
                        #{row.row_number ?? index + 1}
                      </span>
                      <p className="min-w-0 truncate font-mono text-[12px] text-ink">
                        {row.original_url}
                      </p>
                      <span className="font-mono text-[12px] text-forest-dark">
                        {row.short_code ? `/${row.short_code}` : '—'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium capitalize ${
                            row.status === 'created'
                              ? 'border-mint-deep/30 bg-mint/18 text-forest-dark'
                              : 'border-coral-muted/40 bg-coral/15 text-[#7e3f1d]'
                          }`}
                        >
                          {row.status}
                        </span>
                        <span className="text-[11.5px] text-ink-subtle">
                          {row.detail}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Validation Preview Table */}
            <div className="overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] shadow-[0_14px_32px_rgba(14,31,26,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.08] px-6 py-4">
                <h2 className="text-[1rem] font-bold text-ink">
                  Validation preview
                </h2>
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={summary.valid === 0 || importing}
                  className="lp-btn-coral py-2.5 text-[13px] disabled:opacity-55"
                >
                  {importing
                    ? 'Importing...'
                    : `Import ${summary.valid} valid link${summary.valid === 1 ? '' : 's'}`}
                  {!importing && <span aria-hidden="true">&rarr;</span>}
                </button>
              </div>

              {parsedRows.length === 0 ? (
                <p className="px-6 py-10 text-center text-[13px] text-ink-muted">
                  Paste CSV rows or upload a file to inspect validation results.
                </p>
              ) : (
                <ul className="divide-y divide-ink/[0.08]">
                  {parsedRows.map((row) => (
                    <li
                      key={`${row.rowNumber}-${row.alias || 'auto'}`}
                      className="flex flex-col gap-2 px-6 py-4 lg:grid lg:grid-cols-[54px_1.35fr_0.8fr_0.8fr_auto] lg:items-center lg:gap-4"
                    >
                      <span className="font-mono text-[11px] text-ink-subtle">
                        #{row.rowNumber}
                      </span>
                      <p className="min-w-0 truncate font-mono text-[12px] text-ink">
                        {row.destinationUrl || '(empty URL)'}
                      </p>
                      <span className="font-mono text-[12px] text-forest-dark">
                        {row.alias ? `/${row.alias}` : '(auto)'}
                      </span>
                      <span className="text-[12px] text-ink-muted">
                        {row.campaign || 'Unassigned'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium capitalize ${
                            row.status === 'valid'
                              ? 'border-mint-deep/30 bg-mint/18 text-forest-dark'
                              : 'border-coral-muted/40 bg-coral/15 text-[#7e3f1d]'
                          }`}
                        >
                          {row.status === 'valid' ? 'Ready' : row.status}
                        </span>
                        <span className="text-[11.5px] text-ink-subtle">
                          {row.reason}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
