'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Palette, Plus, Save, Trash2 } from 'lucide-react';
import type { CollectionThemeConfig } from '@/lib/collection-themes';

export function ThemeManager() {
  const [themes, setThemes] = useState<CollectionThemeConfig[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const router = useRouter();

  async function loadThemes(keepSlug?: string) {
    try {
      const res = await fetch('/api/admin/themes', { cache: 'no-store' });
      if (!res.ok) return;
      const list = (await res.json()) as CollectionThemeConfig[];
      setThemes(list);
      setSelectedSlug(keepSlug || list[0]?.slug || '');
    } catch {}
  }

  useEffect(() => {
    void loadThemes();
  }, []);

  const current = themes.find((t) => t.slug === selectedSlug) || themes[0];

  function patchCurrent(patch: Partial<CollectionThemeConfig>) {
    setThemes((list) => list.map((t) => (t.slug === current?.slug ? { ...t, ...patch } : t)));
  }

  async function uploadBanner(file: File) {
    if (!file?.size) return;
    setBusy(true);
    setStatus('Uploading collection banner…');
    try {
      const fd = new FormData();
      fd.set('file', file);
      const res = await fetch('/api/admin/media/image', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not upload banner');
      patchCurrent({ bannerImage: data.url });
      setStatus('Banner uploaded. Click Save & publish theme to apply.');
    } catch (e: any) {
      setStatus(e.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function saveTheme(e: React.FormEvent) {
    e.preventDefault();
    if (!current) return;
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch('/api/admin/themes', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(current),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save theme.');
      setStatus(`Published collection theme "${current.name}".`);
      await loadThemes(current.slug);
      router.refresh();
    } catch (err: any) {
      setStatus(err.message || 'Save failed.');
    } finally {
      setBusy(false);
    }
  }

  async function addNewTheme() {
    const slug = `custom-collection-${Date.now().toString(36)}`;
    const draft: CollectionThemeConfig = {
      slug,
      name: 'New Collection Edit',
      nameTa: 'புதிய தொகுப்பு',
      subtitle: 'Handcrafted silk-thread & stone details.',
      subtitleTa: 'கைவினை பட்டு நூல் மற்றும் கல் வேலைப்பாடு.',
      primaryColor: '#7A1838',
      secondaryColor: '#F7F0E5',
      accentColor: '#D6AE63',
      background: 'linear-gradient(145deg, #421323 0%, #7A1838 100%)',
      bannerImage: '/products/jaya-bangle-gold.webp',
      videoUrl: '/videos/hero-bangle-showcase.mp4',
      typography: 'serif-editorial',
      effect: 'gold-shimmer',
      sortOrder: themes.length + 1,
      published: true,
      updatedAt: new Date().toISOString(),
    };
    setBusy(true);
    try {
      const res = await fetch('/api/admin/themes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        await loadThemes(slug);
        setStatus('Created new collection theme.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteCurrent() {
    if (!current || themes.length <= 1) return;
    if (!confirm(`Delete theme "${current.name}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/themes?slug=${encodeURIComponent(current.slug)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setStatus(`Deleted "${current.name}".`);
        await loadThemes();
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card" style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <span className="eyebrow">Dynamic collection themes</span>
          <h2 style={{ margin: '6px 0 0' }}>Collection colour & media themes</h2>
        </div>
        <button type="button" className="button secondary small" disabled={busy} onClick={() => void addNewTheme()}>
          <Plus size={14} /> Add collection theme
        </button>
      </div>

      {status && <p className="success-box" role="status">{status}</p>}

      <div className="collection-pill-rail">
        {themes.map((t) => (
          <button
            key={t.slug}
            type="button"
            className={`collection-story-tab ${current?.slug === t.slug ? 'is-active' : ''}`}
            onClick={() => setSelectedSlug(t.slug)}
          >
            <span
              className="collection-tab-swatch"
              style={{ background: t.primaryColor, borderColor: t.accentColor }}
            />
            {t.name}
          </button>
        ))}
      </div>

      {current && (
        <form onSubmit={saveTheme} className="form-grid">
          <div className="field">
            <label>Collection name (English)</label>
            <input
              value={current.name}
              onChange={(e) => patchCurrent({ name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Collection name (Tamil)</label>
            <input
              value={current.nameTa}
              onChange={(e) => patchCurrent({ nameTa: e.target.value })}
            />
          </div>
          <div className="field full">
            <label>Subtitle (English)</label>
            <input
              value={current.subtitle}
              onChange={(e) => patchCurrent({ subtitle: e.target.value })}
            />
          </div>
          <div className="field full">
            <label>Subtitle (Tamil)</label>
            <input
              value={current.subtitleTa}
              onChange={(e) => patchCurrent({ subtitleTa: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Primary colour</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="color"
                value={current.primaryColor}
                onChange={(e) => patchCurrent({ primaryColor: e.target.value })}
                style={{ width: 46, padding: 2, minHeight: 40 }}
              />
              <input
                value={current.primaryColor}
                onChange={(e) => patchCurrent({ primaryColor: e.target.value })}
                pattern="^#[0-9A-Fa-f]{6}$"
              />
            </div>
          </div>
          <div className="field">
            <label>Secondary colour</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="color"
                value={current.secondaryColor}
                onChange={(e) => patchCurrent({ secondaryColor: e.target.value })}
                style={{ width: 46, padding: 2, minHeight: 40 }}
              />
              <input
                value={current.secondaryColor}
                onChange={(e) => patchCurrent({ secondaryColor: e.target.value })}
                pattern="^#[0-9A-Fa-f]{6}$"
              />
            </div>
          </div>
          <div className="field">
            <label>Accent colour</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="color"
                value={current.accentColor}
                onChange={(e) => patchCurrent({ accentColor: e.target.value })}
                style={{ width: 46, padding: 2, minHeight: 40 }}
              />
              <input
                value={current.accentColor}
                onChange={(e) => patchCurrent({ accentColor: e.target.value })}
                pattern="^#[0-9A-Fa-f]{6}$"
              />
            </div>
          </div>
          <div className="field">
            <label>Typography style</label>
            <select
              value={current.typography}
              onChange={(e) => patchCurrent({ typography: e.target.value as CollectionThemeConfig['typography'] })}
            >
              <option value="serif-editorial">Serif editorial</option>
              <option value="classic-royal">Classic royal</option>
              <option value="modern-sans">Modern sans</option>
            </select>
          </div>
          <div className="field">
            <label>Decorative atmosphere</label>
            <select
              value={current.effect}
              onChange={(e) => patchCurrent({ effect: e.target.value as CollectionThemeConfig['effect'] })}
            >
              <option value="gold-shimmer">Gold shimmer</option>
              <option value="floral-veil">Floral veil</option>
              <option value="silk-sheen">Silk sheen</option>
              <option value="minimal">Minimal studio</option>
            </select>
          </div>
          <div className="field">
            <label>Sort order</label>
            <input
              type="number"
              min="0"
              max="100"
              value={current.sortOrder}
              onChange={(e) => patchCurrent({ sortOrder: Number(e.target.value) || 1 })}
            />
          </div>
          <div className="field full">
            <label>Section background (CSS colour or gradient)</label>
            <input
              value={current.background}
              onChange={(e) => patchCurrent({ background: e.target.value })}
            />
          </div>
          <div className="field full">
            <label>Collection banner image URL & upload</label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="admin-thumb-preview">
                <Image
                  src={current.bannerImage || '/products/jaya-bangle-gold.webp'}
                  alt={current.name}
                  fill
                  unoptimized
                  sizes="72px"
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: 8 }}>
                <input
                  value={current.bannerImage}
                  onChange={(e) => patchCurrent({ bannerImage: e.target.value })}
                />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => e.target.files?.[0] && void uploadBanner(e.target.files[0])}
                />
              </div>
            </div>
          </div>
          <div className="field full">
            <label>Optional collection video URL (MP4 / WebM)</label>
            <input
              value={current.videoUrl}
              onChange={(e) => patchCurrent({ videoUrl: e.target.value })}
              placeholder="/videos/hero-bangle-showcase.mp4"
            />
          </div>
          <div className="field full">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={current.published}
                onChange={(e) => patchCurrent({ published: e.target.checked })}
                style={{ width: 18, height: 18 }}
              />
              Published on storefront
            </label>
          </div>
          <div className="field full" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flexDirection: 'row' }}>
            <button type="submit" className="button small" disabled={busy}>
              <Save size={14} /> Save & publish theme
            </button>
            <button type="button" className="button secondary small" disabled={busy || themes.length <= 1} onClick={() => void deleteCurrent()}>
              <Trash2 size={14} /> Delete theme
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
export { Palette };
