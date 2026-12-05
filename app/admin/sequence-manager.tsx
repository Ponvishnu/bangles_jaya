'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Film,
  Play,
  Pause,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ImageSequenceRecord, SequenceFrame, SequenceSectionKey } from '@/lib/sequences';

const sectionOptions: { key: SequenceSectionKey; title: string; hint: string }[] = [
  {
    key: 'hero-bangle',
    title: 'Hero Bangle Transformation',
    hint: 'Controls the primary full-screen scroll-scrubbed bangle transformation.',
  },
  {
    key: 'customized-bangles',
    title: 'Customized Bangles Progression',
    hint: 'Controls the Chapter 03 customized bangle evolution showcase.',
  },
  {
    key: 'hairpins',
    title: 'Hair Pins Transformation',
    hint: 'Controls the Chapter 04 hairpin scroll transformation.',
  },
];

export function SequenceManager() {
  const router = useRouter();
  const [sequences, setSequences] = useState<Record<SequenceSectionKey, ImageSequenceRecord> | null>(null);
  const [activeKey, setActiveKey] = useState<SequenceSectionKey>('hero-bangle');
  const [replaceMode, setReplaceMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [previewRatio, setPreviewRatio] = useState(0);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    fetch('/api/admin/sequences', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setSequences)
      .catch(() => setStatus('Could not load saved image sequences.'));
  }, []);

  const current = sequences?.[activeKey];

  // Draw active preview frame on HTML Canvas
  useEffect(() => {
    const frames = current?.frames || [];
    const canvas = canvasRef.current;
    if (!canvas || !frames.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const idx = Math.min(frames.length - 1, Math.max(0, Math.round(previewRatio * (frames.length - 1))));
    const frame = frames[idx];
    if (!frame) return;

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = 480;
      canvas.height = 480;
      ctx.clearRect(0, 0, 480, 480);
      const scale = Math.max(480 / img.width, 480 / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (480 - w) / 2, (480 - h) / 2, w, h);
    };
    img.src = frame.url;
  }, [current?.frames, previewRatio]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPreviewRatio((r) => (r >= 1 ? 0 : Math.min(1, r + 0.04)));
    }, 90);
    return () => window.clearInterval(timer);
  }, [playing]);

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    if (!files.length || !current) return;
    setUploading(true);
    setUploadProgress(15);
    setStatus('');

    try {
      // Upload in batches of 10 so progress advances smoothly and respects upload limits
      const uploaded: SequenceFrame[] = [];
      for (let i = 0; i < files.length; i += 10) {
        const batch = files.slice(i, i + 10);
        const fd = new FormData();
        fd.set('sectionKey', activeKey);
        for (const file of batch) fd.append('files', file);

        const res = await fetch('/api/admin/sequences/upload', { method: 'POST', body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Frame upload failed.');
        uploaded.push(...(json.frames || []));
        setUploadProgress(Math.round(((i + batch.length) / files.length) * 95));
      }

      const combined = replaceMode
        ? uploaded
        : [...current.frames, ...uploaded].map((f, idx) => ({ ...f, order: idx + 1 }));

      setSequences((prev) =>
        prev ? { ...prev, [activeKey]: { ...current, frames: combined } } : prev
      );
      setUploadProgress(100);
      setStatus(
        `Uploaded and optimized ${uploaded.length} frame(s) to WebP. Click "Save & publish" to update the live storefront.`
      );
      event.target.value = '';
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Frame upload failed.');
    } finally {
      setUploading(false);
    }
  }

  function moveFrame(index: number, dir: -1 | 1) {
    if (!current) return;
    const target = index + dir;
    if (target < 0 || target >= current.frames.length) return;
    const next = [...current.frames];
    [next[index], next[target]] = [next[target], next[index]];
    const reordered = next.map((f, idx) => ({ ...f, order: idx + 1 }));
    setSequences((prev) =>
      prev ? { ...prev, [activeKey]: { ...current, frames: reordered } } : prev
    );
  }

  function removeFrame(id: string) {
    if (!current) return;
    const next = current.frames
      .filter((f) => f.id !== id)
      .map((f, idx) => ({ ...f, order: idx + 1 }));
    setSequences((prev) =>
      prev ? { ...prev, [activeKey]: { ...current, frames: next } } : prev
    );
  }

  function updateFrameLabel(id: string, field: 'label' | 'labelTa', value: string) {
    if (!current) return;
    const next = current.frames.map((f) => (f.id === id ? { ...f, [field]: value } : f));
    setSequences((prev) =>
      prev ? { ...prev, [activeKey]: { ...current, frames: next } } : prev
    );
  }

  async function saveSequence() {
    if (!current) return;
    setSaving(true);
    setStatus('');
    try {
      const res = await fetch('/api/admin/sequences', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sectionKey: activeKey,
          title: current.title,
          published: current.published,
          frames: current.frames,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not save sequence.');
      setStatus('Image sequence saved & published. The live website now uses these frames.');
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save sequence.');
    } finally {
      setSaving(false);
    }
  }

  if (!sequences || !current) {
    return <div className="panel loading-state">Loading image sequence studio…</div>;
  }

  return (
    <section style={{ display: 'grid', gap: 18 }}>
      <div className="panel">
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <span className="eyebrow">
              <Film size={14} /> Automatic frame sequence studio
            </span>
            <h2>Scroll-driven image sequences</h2>
          </div>
          <span className="tag">
            {current.published ? 'Published live' : 'Draft · fallback active'}
          </span>
        </div>

        <div className="filter-chips" role="tablist" aria-label="Sequence sections" style={{ marginBottom: 14 }}>
          {sectionOptions.map((sec) => (
            <button
              key={sec.key}
              type="button"
              role="tab"
              aria-selected={activeKey === sec.key}
              className={`filter-chip ${activeKey === sec.key ? 'selected' : ''}`}
              onClick={() => {
                setActiveKey(sec.key);
                setPreviewRatio(0);
                setPlaying(false);
                setStatus('');
              }}
            >
              {sec.title} ({sequences[sec.key].frames.length})
            </button>
          ))}
        </div>
        <p className="noindex" style={{ marginBottom: 18 }}>
          {sectionOptions.find((s) => s.key === activeKey)?.hint}
        </p>

        {/* Preview + Upload Grid */}
        <div className="sequence-studio-grid">
          <div className="sequence-preview-box">
            <div className="sequence-canvas-wrap">
              <canvas ref={canvasRef} width={480} height={480} aria-label="Sequence frame preview" />
            </div>
            <div className="sequence-scrubber">
              <button
                type="button"
                className="button secondary small"
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? <Pause size={14} /> : <Play size={14} />}
                {playing ? 'Pause' : 'Preview'}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={previewRatio}
                aria-label="Scrub animation preview"
                onChange={(e) => {
                  setPlaying(false);
                  setPreviewRatio(Number(e.target.value));
                }}
              />
              <span className="noindex">{Math.round(previewRatio * 100)}%</span>
            </div>
          </div>

          <div className="sequence-upload-panel">
            <div className="field">
              <label htmlFor="sequence-files">
                Upload consecutive frames (e.g. bangle_001.webp, bangle_002.webp…)
              </label>
              <input
                id="sequence-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFiles}
                disabled={uploading}
              />
              <small className="noindex">
                Auto-sorted numerically by filename and compressed to WebP via Sharp (max 8 MB/file).
              </small>
            </div>

            {uploading && (
              <div style={{ marginTop: 10 }}>
                <div className="progress-track">
                  <span style={{ width: `${uploadProgress}%` }} />
                </div>
                <small className="noindex">Optimizing & uploading frames… {uploadProgress}%</small>
              </div>
            )}

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 14,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={replaceMode}
                onChange={(e) => setReplaceMode(e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
              Replace all existing frames on next upload
            </label>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 10,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={current.published}
                onChange={(e) =>
                  setSequences((prev) =>
                    prev ? { ...prev, [activeKey]: { ...current, published: e.target.checked } } : prev
                  )
                }
                style={{ width: 18, height: 18 }}
              />
              Publish this sequence to the customer website
            </label>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
              <button type="button" className="button" onClick={saveSequence} disabled={saving || uploading}>
                <Save size={15} /> {saving ? 'Publishing…' : 'Save & publish sequence'}
              </button>
              <a className="button secondary small" href="/" target="_blank">
                <Eye size={14} /> View live homepage
              </a>
            </div>

            {status && (
              <p className="success-box" role="status" style={{ marginTop: 12 }}>
                <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {status}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Ordered Frame List */}
      <div className="panel">
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <span className="eyebrow">Frame timeline</span>
            <h3>Ordered frames ({current.frames.length})</h3>
          </div>
          <span className="noindex">Dragless arrow controls ensure crisp ordering on mobile & desktop.</span>
        </div>
        <div className="sequence-frame-list">
          {current.frames.map((frame, index) => (
            <article className="sequence-frame-row" key={frame.id}>
              <div className="sequence-frame-thumb">
                <Image src={frame.url} alt={frame.label} fill unoptimized sizes="72px" style={{ objectFit: 'cover' }} />
                <span className="sequence-frame-num">#{String(index + 1).padStart(2, '0')}</span>
              </div>
              <div className="sequence-frame-fields">
                <small className="noindex">
                  {frame.filename}
                  {frame.width ? ` · ${frame.width}×${frame.height}` : ''}
                  {frame.sizeBytes ? ` · ${Math.round(frame.sizeBytes / 1024)} KB` : ''}
                </small>
                <div className="form-grid" style={{ gap: 8, marginTop: 6 }}>
                  <input
                    value={frame.label}
                    onChange={(e) => updateFrameLabel(frame.id, 'label', e.target.value)}
                    placeholder="Stage title (English)"
                    aria-label={`Frame ${index + 1} English label`}
                  />
                  <input
                    value={frame.labelTa}
                    onChange={(e) => updateFrameLabel(frame.id, 'labelTa', e.target.value)}
                    placeholder="Stage title (Tamil)"
                    aria-label={`Frame ${index + 1} Tamil label`}
                  />
                </div>
              </div>
              <div className="sequence-frame-actions">
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => moveFrame(index, -1)}
                  disabled={index === 0}
                  aria-label="Move frame earlier"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => moveFrame(index, 1)}
                  disabled={index === current.frames.length - 1}
                  aria-label="Move frame later"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => removeFrame(frame.id)}
                  aria-label={`Delete frame ${index + 1}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
          {!current.frames.length && (
            <p className="empty-state">
              <Upload size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              No frames uploaded yet. Choose multiple consecutive images above to create a sequence.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
