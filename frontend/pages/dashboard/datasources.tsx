import { useState, useCallback, useRef, useEffect } from 'react'
import { Upload, Database, Eye, Check, Loader2, FileText, X, ChevronDown } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'

export default function DataSources() {
  const [datasets, setDatasets] = useState<any[]>([])
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<any>(null)
  const [dragging, setDragging] = useState(false)
  const [activeDataset, setActiveDataset] = useState<number | null>(null)
  const [loadingDatasets, setLoadingDatasets] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchDatasets()
  }, [])

  const fetchDatasets = async () => {
    setLoadingDatasets(true)
    try {
      const res = await fetch('/api/datasets')
      setDatasets(await res.json())
    } catch {}
    setLoadingDatasets(false)
  }

  const upload = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      alert('Please upload a .csv file')
      return
    }
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/datasets/upload', { method: 'POST', body: form })
      const data = await res.json()
      setPreview(data)
      fetchDatasets()
    } catch (e) {
      alert('Upload failed. Is the backend running?')
    }
    setUploading(false)
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) upload(file)
  }, [])

  const loadPreview = async (id: number) => {
    const res = await fetch(`/api/datasets/${id}/preview`)
    const data = await res.json()
    setPreview({ ...data, id })
  }

  const typeColor: Record<string, string> = {
    string: '#6480ff', number: '#22c55e', integer: '#22c55e',
    date: '#f97316', boolean: '#a855f7'
  }

  return (
    <DashboardLayout activeId="datasources" title="Data Sources">
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Data Sources</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
          Upload any CSV file. NexusBI infers types automatically and makes it instantly queryable.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Upload zone */}
        <div>
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragging ? 'var(--accent)' : 'var(--border-strong)'}`,
              borderRadius: 14, padding: '40px 24px',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
              cursor: 'pointer', transition: 'border-color 0.15s, background 0.15s',
              background: dragging ? 'var(--accent-light)' : 'var(--bg-secondary)',
              marginBottom: 20
            }}
          >
            {uploading ? (
              <>
                <Loader2 size={36} color="var(--accent)" style={{ animation: 'spin 1s linear infinite' }} />
                <div style={{ fontWeight: 600, fontSize: 15 }}>Uploading and parsing…</div>
              </>
            ) : (
              <>
                <div style={{
                  width: 56, height: 56, background: 'var(--accent-light)', borderRadius: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)'
                }}>
                  <Upload size={24} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>
                    {dragging ? 'Drop your CSV file here' : 'Drag & drop a CSV file'}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>or click to browse — any CSV, any schema</div>
                </div>
                <div style={{
                  background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8,
                  padding: '6px 16px', fontSize: 13, color: 'var(--text-secondary)'
                }}>
                  Select CSV file
                </div>
              </>
            )}
            <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
          </div>

          {/* Dataset list */}
          <div className="nexus-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Database size={15} color="var(--accent)" />
              <span style={{ fontWeight: 600, fontSize: 14 }}>Available Datasets</span>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>{datasets.length} datasets</span>
            </div>

            {datasets.map(ds => (
              <div key={ds.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 12px', borderRadius: 8, marginBottom: 4,
                background: activeDataset === ds.id ? 'var(--accent-light)' : 'var(--bg-secondary)',
                border: `1px solid ${activeDataset === ds.id ? 'rgba(65,88,245,0.3)' : 'var(--border)'}`,
                cursor: 'pointer', transition: 'background 0.15s'
              }}
                onClick={() => { setActiveDataset(ds.id); loadPreview(ds.id) }}
              >
                <FileText size={14} color={activeDataset === ds.id ? 'var(--accent)' : 'var(--text-muted)'} />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ds.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {ds.row_count.toLocaleString()} rows • {new Date(ds.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {activeDataset === ds.id && <Check size={13} color="var(--accent)" />}
                  <button onClick={e => { e.stopPropagation(); loadPreview(ds.id) }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0 }}>
                    <Eye size={13} />
                  </button>
                </div>
              </div>
            ))}

            {datasets.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 13 }}>
                No datasets yet. Upload a CSV to get started.
              </div>
            )}
          </div>
        </div>

        {/* Preview panel */}
        <div className="nexus-card">
          {preview ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Eye size={15} color="var(--accent)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Schema & Preview</span>
              </div>

              {/* Schema */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                  Inferred Schema
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(preview.schema || []).map((col: any) => (
                    <div key={col.name} style={{
                      display: 'flex', alignItems: 'center', gap: 5,
                      background: 'var(--bg-secondary)', borderRadius: 6,
                      padding: '4px 10px', fontSize: 12, border: '1px solid var(--border)'
                    }}>
                      <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{col.name}</span>
                      <span style={{
                        color: typeColor[col.type] || 'var(--text-muted)',
                        fontSize: 10, fontWeight: 600, textTransform: 'uppercase'
                      }}>{col.type}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Data preview */}
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Data Preview (first 5 rows)
              </div>
              <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid var(--border)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-secondary)' }}>
                      {(preview.schema || []).map((col: any) => (
                        <th key={col.name} style={{
                          padding: '8px 10px', textAlign: 'left', whiteSpace: 'nowrap',
                          color: 'var(--text-muted)', fontWeight: 600, borderBottom: '1px solid var(--border)',
                          fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em'
                        }}>
                          {col.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(preview.preview || []).map((row: any, i: number) => (
                      <tr key={i}>
                        {Object.values(row).map((v: any, j: number) => (
                          <td key={j} style={{
                            padding: '7px 10px', borderBottom: '1px solid var(--border)',
                            color: 'var(--text-primary)', whiteSpace: 'nowrap', maxWidth: 140,
                            overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'var(--font-mono)'
                          }}>
                            {String(v ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button className="btn-primary" style={{ marginTop: 14, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <Check size={14} />
                Set as Active Dataset
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 300, gap: 12, color: 'var(--text-muted)' }}>
              <Database size={36} style={{ opacity: 0.3 }} />
              <div style={{ fontSize: 14 }}>Select a dataset to preview its schema and data</div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
