'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileQuestion,
  Film,
  GraduationCap,
  KeyRound,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ClassAccessEditor } from './class-access-editor';
import { SequenceManager } from './sequence-manager';
import { Palette, ThemeManager } from './theme-manager';
import { getHeroDisplayImage, getProductDisplayImage, getProductHeroVisual, heroThemes, parseProductOptions } from '@/lib/product-visuals';

type Any = Record<string, any>;

const tabs = [
  { id: 'Orders', icon: ShoppingBag },
  { id: 'Customers', icon: Users },
  { id: 'Conversations', icon: MessageCircle },
  { id: 'Products', icon: Package },
  { id: 'Collection Themes', icon: Palette },
  { id: 'Image Sequences', icon: Film },
  { id: 'Store content', icon: Sliders },
  { id: 'AI Jackpot', icon: Sparkles },
  { id: 'FAQs', icon: FileQuestion },
  { id: 'Class lessons', icon: Video },
  { id: 'Class access', icon: GraduationCap },
  { id: 'Reviews', icon: Star },
  { id: 'Security', icon: KeyRound },
] as const;

export function AdminPortal({
  initialProducts,
  initialOrders,
  blobEnabled = false,
}: {
  initialProducts: Any[];
  initialOrders: Any[];
  blobEnabled?: boolean;
}) {
  const [tab, setTab] = useState<string>('Orders');
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState(initialOrders);
  const [settings, setSettings] = useState<Any>({});
  const [adminOffers, setAdminOffers] = useState<
    Array<{
      id: string;
      title: string;
      titleTa: string;
      detail: string;
      detailTa: string;
      code: string;
      href: string;
      active: boolean;
    }>
  >([]);
  const [faqs, setFaqs] = useState<Any[]>([]);
  const [lessons, setLessons] = useState<Any[]>([]);
  const [reviews, setReviews] = useState<Any[]>([]);
  const [aiStats, setAiStats] = useState<Any | null>(null);
  const [chatConversations, setChatConversations] = useState<Any[]>([]);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState('');
  const router = useRouter();

  useEffect(() => {
    Promise.all(
      ['/api/admin/content', '/api/admin/faqs', '/api/admin/lessons', '/api/admin/reviews', '/api/admin/ai', '/api/admin/chat'].map((u) =>
        fetch(u).then((r) => r.json())
      )
    )
      .then(([s, f, l, r, ai, chat]) => {
        setSettings(s);
        try {
          const parsedOffers = s?.adminOffers ? JSON.parse(s.adminOffers) : [];
          if (Array.isArray(parsedOffers)) setAdminOffers(parsedOffers);
        } catch {
          setAdminOffers([]);
        }
        setFaqs(f);
        setLessons(l);
        setReviews(r);
        setAiStats(ai);
        setChatConversations(chat.conversations || []);
      })
      .catch(() => {});
  }, []);

  async function save(url: string, method: string, body: any) {
    const r = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Could not save changes.');
    setNotice('Saved successfully. Customer storefront updates automatically.');
    window.setTimeout(() => setNotice(''), 3200);
    router.refresh();
    return j;
  }

  async function logout() {
    await fetch('/api/auth/admin', { method: 'DELETE' });
    router.push('/admin/login');
  }

  const filtered = useMemo(
    () =>
      orders.filter((o) =>
        `${o.id} ${o.customerName} ${o.email} ${o.phone}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [orders, search]
  );

  const customers = useMemo(() => {
    const grouped = new Map<string, Any>();
    for (const order of orders) {
      const email = String(order.email || '').toLowerCase();
      if (!email) continue;
      const current = grouped.get(email) || {
        name: order.customerName,
        email,
        phone: order.phone,
        count: 0,
        total: 0,
        last: order.createdAt,
        methods: new Set<string>(),
      };
      current.count += 1;
      current.total += Number(order.total) || 0;
      if (new Date(order.createdAt) > new Date(current.last)) current.last = order.createdAt;
      current.methods.add(order.paymentStatus);
      grouped.set(email, current);
    }
    return [...grouped.values()].sort(
      (a, b) => new Date(b.last).getTime() - new Date(a.last).getTime()
    );
  }, [orders]);

  const statuses = ['New', 'Confirmed', 'Making', 'Ready to ship', 'Shipped', 'Delivered', 'Cancelled'];

  function read(form: HTMLFormElement) {
    return new FormData(form);
  }

  async function uploadImageFile(file: File) {
    if (!file?.size) return '';
    const fd = new FormData();
    fd.set('file', file);
    const r = await fetch('/api/admin/media/image', { method: 'POST', body: fd });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    return j.url;
  }

  async function upload(form: HTMLFormElement) {
    const f = read(form);
    const file = f.get('file') as File;
    return uploadImageFile(file);
  }

  async function uploadLessonVideo(file: File) {
    if (!file?.size) return '';
    if (blobEnabled) {
      const { upload } = await import('@vercel/blob/client');
      const extension = file.type === 'video/mp4' ? 'mp4' : 'webm';
      const blob = await upload(
        'class-lessons/' + file.lastModified + '-' + file.size + '.' + extension,
        file,
        { access: 'public', handleUploadUrl: '/api/admin/media/upload' }
      );
      return blob.url;
    }
    const fd = new FormData();
    fd.set('file', file);
    const r = await fetch('/api/admin/media/local', { method: 'POST', body: fd });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Could not upload the lesson video.');
    return j.url;
  }

  async function productSubmit(e: React.FormEvent<HTMLFormElement>, id?: number) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = read(form);
    try {
      let image = String(f.get('image') || '');
      image = (await upload(form)) || image;
      const options = parseProductOptions(String(f.get('options') || '{}'));
      const existingHero = options.hero && typeof options.hero === 'object' ? options.hero : {};
      const desktopVideo = f.get('heroVideoFile') as File;
      const mobileVideo = f.get('heroVideoMobileFile') as File;
      options.hero = {
        ...existingHero,
        theme: String(f.get('heroTheme') || 'gold'),
        poster: String(f.get('heroPoster') || '').trim(),
        heroVideo: (desktopVideo?.size ? await uploadLessonVideo(desktopVideo) : String(f.get('heroVideo') || '')).trim(),
        heroVideoMobile: (mobileVideo?.size ? await uploadLessonVideo(mobileVideo) : String(f.get('heroVideoMobile') || '')).trim(),
      };
      const payload = {
        name: f.get('name'),
        slug: f.get('slug'),
        category: f.get('category'),
        occasion: f.get('occasion'),
        color: f.get('color'),
        material: f.get('material'),
        price: Number(f.get('price')),
        stock: Number(f.get('stock')),
        image,
        description: f.get('description'),
        featured: f.get('featured') === 'on',
        isDemo: f.get('isDemo') === 'on',
        options: JSON.stringify(options),
      };
      if (id) await save(`/api/admin/products/${id}`, 'PATCH', payload);
      else await save('/api/admin/products', 'POST', payload);
      const r = await fetch('/api/admin/products');
      setProducts(await r.json());
      if (!id) form.reset();
    } catch (err: any) {
      setNotice(err.message);
    }
  }

  async function orderStatus(id: number, status: string) {
    try {
      await save(`/api/admin/orders/${id}`, 'PATCH', { deliveryStatus: status });
      setOrders((o) => o.map((x) => (x.id === id ? { ...x, deliveryStatus: status } : x)));
    } catch (e: any) {
      setNotice(e.message);
    }
  }

  async function markConversationRead(sessionId: string) {
    try {
      const response = await fetch('/api/admin/chat', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      if (!response.ok) return;
      setChatConversations((current) => current.map((conversation) => conversation.sessionId === sessionId ? { ...conversation, unread: 0 } : conversation));
    } catch {}
  }

  async function replyToConversation(event: React.FormEvent<HTMLFormElement>, sessionId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = String(new FormData(form).get('message') || '').trim();
    if (!message) return;
    try {
      const response = await fetch('/api/admin/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId, message }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not send the reply.');
      setChatConversations((current) => current.map((conversation) => conversation.sessionId === sessionId
        ? {
            ...conversation,
            unread: 0,
            updatedAt: result.createdAt,
            messages: [...conversation.messages, { id: result.id, role: 'bot', content: message, source: 'admin', createdAt: result.createdAt }],
          }
        : conversation));
      form.reset();
      setNotice('Reply sent. It appears in the customer chat on the next refresh.');
    } catch (error: any) {
      setNotice(error.message || 'Could not send the reply.');
    }
  }

  function productForm(p?: Any) {
    const thumb = p ? getProductDisplayImage(p.slug, p.image) : '/products/jaya-bangle-gold.webp';
    const hero = p
      ? getProductHeroVisual({ slug: String(p.slug || ''), image: p.image, color: p.color, material: p.material, options: p.options })
      : { theme: 'gold' as const, poster: '', heroVideo: '', heroVideoMobile: '' };
    return (
      <form className="admin-product-form" onSubmit={(e) => productSubmit(e, p?.id)} key={p?.id || 'new'}>
        <input name="options" type="hidden" defaultValue={p?.options || '{}'} />
        <div className="form-grid">
          <div className="field">
            <label>Product name</label>
            <input name="name" defaultValue={p?.name || ''} required />
          </div>
          <div className="field">
            <label>URL slug</label>
            <input name="slug" defaultValue={p?.slug || ''} required pattern="[a-z0-9-]+" />
          </div>
          <div className="field">
            <label>Category</label>
            <select name="category" defaultValue={p?.category || 'Bangles'}>
              <option>Bangles</option>
              <option>Hair Accessories</option>
            </select>
          </div>
          <div className="field">
            <label>Occasion</label>
            <input name="occasion" defaultValue={p?.occasion || 'Bridal'} required />
          </div>
          <div className="field">
            <label>Color</label>
            <input name="color" defaultValue={p?.color || 'Gold'} required />
          </div>
          <div className="field">
            <label>Material</label>
            <input name="material" defaultValue={p?.material || 'Gold finish'} required />
          </div>
          <div className="field">
            <label>Sample price (₹)</label>
            <input name="price" type="number" min="0" defaultValue={p?.price || 0} required />
          </div>
          <div className="field">
            <label>Stock</label>
            <input name="stock" type="number" min="0" defaultValue={p?.stock || 0} required />
          </div>
          <div className="field full">
            <label>Product photo URL (or choose upload below)</label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="admin-thumb-preview">
                <Image src={thumb} alt={p?.name || 'Preview'} fill sizes="72px" style={{ objectFit: 'cover' }} />
              </div>
              <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: 8 }}>
                <input name="image" defaultValue={p?.image || '/products/jaya-bangle-gold.webp'} />
                <input
                  name="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload product photo"
                />
              </div>
            </div>
          </div>
          <div className="field full">
            <label>Description</label>
            <textarea name="description" defaultValue={p?.description || ''} />
          </div>
          <fieldset className="field full" style={{ border: '1px solid var(--line)', padding: 16, borderRadius: 14 }}>
            <legend style={{ paddingInline: 6, fontWeight: 700 }}>Featured-stage visual (optional)</legend>
            <p className="notice" style={{ margin: '0 0 12px' }}>
              Each featured product can use its own real product film. Leave video fields empty to show its product image until the studio uploads the matching MP4 or WebM.
            </p>
            <div className="form-grid">
              <div className="field">
                <label>Visual theme</label>
                <select name="heroTheme" defaultValue={hero.theme}>
                  {heroThemes.map((theme) => <option value={theme} key={theme}>{theme[0].toUpperCase() + theme.slice(1)}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Poster image URL (optional)</label>
                <input name="heroPoster" defaultValue={hero.poster} placeholder="Uses product photo when empty" />
              </div>
              <div className="field">
                <label>Desktop cinematic video URL</label>
                <input name="heroVideo" defaultValue={hero.heroVideo} placeholder="https://… or /uploads/…" />
                <input name="heroVideoFile" type="file" accept="video/mp4,video/webm" aria-label="Upload desktop product video" style={{ marginTop: 6 }} />
              </div>
              <div className="field">
                <label>Mobile cinematic video URL</label>
                <input name="heroVideoMobile" defaultValue={hero.heroVideoMobile} placeholder="Optional mobile variant" />
                <input name="heroVideoMobileFile" type="file" accept="video/mp4,video/webm" aria-label="Upload mobile product video" style={{ marginTop: 6 }} />
              </div>
            </div>
          </fieldset>
          <div className="field full" style={{ display: 'flex', gap: 18, flexWrap: 'wrap', flexDirection: 'row' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center' }}>
              <input name="featured" type="checkbox" defaultChecked={Boolean(p?.featured)} /> Featured on home page
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center' }}>
              <input name="isDemo" type="checkbox" defaultChecked={p ? Boolean(p.isDemo) : true} /> Mark as demo
              product / sample price
            </label>
          </div>
        </div>
        <button className="button small" style={{ marginTop: 14 }}>
          <Save size={14} /> Save product
        </button>
      </form>
    );
  }

  async function addFaq(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = read(e.currentTarget);
    try {
      await save('/api/admin/faqs', 'POST', {
        question: f.get('question'),
        answer: f.get('answer'),
        questionTa: f.get('questionTa'),
        answerTa: f.get('answerTa'),
        category: f.get('category'),
      });
      setFaqs(await (await fetch('/api/admin/faqs')).json());
      e.currentTarget.reset();
    } catch (x: any) {
      setNotice(x.message);
    }
  }

  async function faqSubmit(e: React.FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();
    const f = read(e.currentTarget);
    try {
      await save(`/api/admin/faqs/${id}`, 'PATCH', {
        question: f.get('question'),
        answer: f.get('answer'),
        questionTa: f.get('questionTa'),
        answerTa: f.get('answerTa'),
        category: f.get('category'),
      });
      setFaqs(await (await fetch('/api/admin/faqs')).json());
    } catch (x: any) {
      setNotice(x.message);
    }
  }

  async function addLesson(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = read(e.currentTarget);
    try {
      const uploaded = await uploadLessonVideo(f.get('videoFile') as File);
      await save('/api/admin/lessons', 'POST', {
        title: f.get('title'),
        description: f.get('description'),
        videoUrl: uploaded || f.get('videoUrl'),
        materialUrl: f.get('materialUrl'),
        order: Number(f.get('order')),
      });
      setLessons(await (await fetch('/api/admin/lessons')).json());
      e.currentTarget.reset();
    } catch (x: any) {
      setNotice(x.message);
    }
  }

  async function lessonSubmit(e: React.FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();
    const f = read(e.currentTarget);
    try {
      const uploaded = await uploadLessonVideo(f.get('videoFile') as File);
      await save(`/api/admin/lessons/${id}`, 'PATCH', {
        title: f.get('title'),
        description: f.get('description'),
        videoUrl: uploaded || f.get('videoUrl'),
        materialUrl: f.get('materialUrl'),
        order: Number(f.get('order')),
      });
      setLessons(await (await fetch('/api/admin/lessons')).json());
    } catch (x: any) {
      setNotice(x.message);
    }
  }

  async function addReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = read(e.currentTarget);
    try {
      await save('/api/admin/reviews', 'POST', {
        author: f.get('author'),
        rating: Number(f.get('rating')),
        text: f.get('text'),
        isDemo: f.get('isDemo') === 'on',
      });
      setReviews(await (await fetch('/api/admin/reviews')).json());
      e.currentTarget.reset();
    } catch (x: any) {
      setNotice(x.message);
    }
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPwBusy(true);
    setPwMessage('');
    const form = e.currentTarget;
    const f = read(form);
    const currentPassword = String(f.get('currentPassword') || '');
    const newPassword = String(f.get('newPassword') || '');
    const confirmPassword = String(f.get('confirmPassword') || '');
    if (newPassword !== confirmPassword) {
      setPwMessage('New password and confirmation do not match.');
      setPwBusy(false);
      return;
    }
    try {
      const r = await fetch('/api/auth/admin/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not update password.');
      setPwMessage('Admin password updated securely with bcrypt hashing.');
      form.reset();
    } catch (err: any) {
      setPwMessage(err.message || 'Could not update password.');
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <span className="eyebrow">Owner workspace</span>
          <h1 style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.7rem)', margin: '8px 0 0' }}>Studio dashboard</h1>
        </div>
        <button className="button secondary small" onClick={logout}>
          <LogOut size={15} /> Sign out
        </button>
      </div>

      <div className="admin-stats">
        <div className="stat-card">
          <span>Catalog pieces</span>
          <strong>{products.length}</strong>
        </div>
        <div className="stat-card">
          <span>Orders & inquiries</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="stat-card">
          <span>Needs attention</span>
          <strong>{orders.filter((o) => ['New', 'Confirmed'].includes(o.deliveryStatus)).length}</strong>
        </div>
        <div className="stat-card">
          <span>Verified online payments</span>
          <strong>
            ₹
            {orders
              .filter((o) => o.paymentStatus === 'Verified')
              .reduce((sum, o) => sum + Number(o.total || 0), 0)
              .toLocaleString('en-IN')}
          </strong>
        </div>
      </div>

      {notice && (
        <p className="success-box" role="status">
          {notice}
        </p>
      )}

      <div className="admin-workspace">
        <aside className="admin-sidebar">
          <nav className="admin-nav" aria-label="Admin sections">
            {tabs.map(({ id, icon: Icon }) => (
              <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
                <Icon size={16} />
                <span>{id}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="admin-main">
          {tab === 'Orders' && (
            <section className="panel">
              <div className="admin-actions">
                <input
                  placeholder="Search customer, phone, email, order"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search orders"
                  style={{ flex: 1, minWidth: 200 }}
                />
                <a className="button secondary small" href="/api/admin/orders/export">
                  <Download size={14} /> Export CSV
                </a>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Item / customization</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Delivery</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => (
                    <tr key={o.id}>
                      <td>
                        #{o.id}
                        <br />
                        <small>{new Date(o.createdAt).toLocaleDateString()}</small>
                      </td>
                      <td>
                        {o.customerName}
                        <br />
                        {o.phone}
                        <br />
                        {o.email}
                      </td>
                      <td>
                        {JSON.parse(o.items)
                          .map((i: Any) => `${i.name || i.kind || 'Custom request'} × ${i.quantity || 1}`)
                          .join(', ')}
                        <br />
                        <small>{o.notes}</small>
                      </td>
                      <td>
                        ₹{o.total.toLocaleString('en-IN')}
                        <br />
                        <small>Discount ₹{o.discount}</small>
                      </td>
                      <td>
                        {o.paymentMethod}
                        <br />
                        {o.paymentStatus}
                        <br />
                        <small>{o.paymentReference}</small>
                      </td>
                      <td>
                        <select
                          value={o.deliveryStatus}
                          onChange={(e) => orderStatus(o.id, e.target.value)}
                          aria-label={`Delivery status for order ${o.id}`}
                        >
                          {statuses.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="admin-cards">
                {filtered.map((o) => (
                  <article className="admin-card" key={o.id}>
                    <div className="admin-order-card-head">
                      <div>
                        <small>{new Date(o.createdAt).toLocaleString()}</small>
                        <h3>
                          Order #{o.id} · {o.customerName}
                        </h3>
                      </div>
                      <strong style={{ color: 'var(--rose-deep)' }}>
                        ₹{o.total.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div className="admin-order-facts">
                      <div>
                        <small>Contact</small>
                        <span>
                          {o.phone} · {o.email}
                        </span>
                      </div>
                      <div>
                        <small>Payment</small>
                        <span>
                          {o.paymentMethod} · {o.paymentStatus}
                        </span>
                      </div>
                      <div>
                        <small>Items</small>
                        <span>
                          {JSON.parse(o.items)
                            .map((i: Any) => `${i.name || i.kind || 'Custom request'} × ${i.quantity || 1}`)
                            .join(', ')}
                        </span>
                      </div>
                      <div>
                        <small>Delivery</small>
                        <span>{o.requestedDelivery || 'To be confirmed'}</span>
                      </div>
                    </div>
                    <select
                      value={o.deliveryStatus}
                      onChange={(e) => orderStatus(o.id, e.target.value)}
                      style={{ width: '100%', minHeight: 40, borderRadius: 10, padding: '6px 10px' }}
                    >
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </article>
                ))}
              </div>
              <details className="admin-order-reference">
                <summary>
                  <span className="reference-flower">✿</span>
                  <span>
                    <strong>Handwritten studio orders</strong>
                    <small>Private ledger reference · visible to signed-in admins only</small>
                  </span>
                </summary>
                <div className="admin-order-reference-body">
                  <p>This notebook photo is served through the authenticated admin portal.</p>
                  <Image
                    src="/api/admin/orders/reference"
                    alt="Private handwritten Jaya Bridal Bangles order ledger"
                    width={720}
                    height={860}
                    unoptimized
                    loading="lazy"
                  />
                </div>
              </details>
              {!filtered.length && <p className="empty-state">No orders match this search.</p>}
            </section>
          )}

          {tab === 'Customers' && (
            <section className="panel">
              <div className="section-head">
                <div>
                  <span className="eyebrow">People who placed an order</span>
                  <h2>Customers & inquiries</h2>
                </div>
                <span className="noindex">{customers.length} customer records</span>
              </div>
              <p className="notice" style={{ marginBottom: 16 }}>
                Contact details shown here come from shop orders and custom requests. Keep this information
                private.
              </p>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>Orders / inquiries</th>
                    <th>Order value</th>
                    <th>Last activity</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.email}>
                      <td>{c.name}</td>
                      <td>
                        {c.phone}
                        <br />
                        <small>{c.email}</small>
                      </td>
                      <td>{c.count}</td>
                      <td>₹{c.total.toLocaleString('en-IN')}</td>
                      <td>{new Date(c.last).toLocaleDateString()}</td>
                      <td>{[...c.methods].join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="admin-cards">
                {customers.map((c) => (
                  <article className="admin-card" key={c.email}>
                    <h3>{c.name}</h3>
                    <p>
                      {c.phone} · {c.email}
                    </p>
                    <p>
                      {c.count} orders or inquiries · ₹{c.total.toLocaleString('en-IN')}
                    </p>
                    <p>Last activity: {new Date(c.last).toLocaleDateString()}</p>
                  </article>
                ))}
              </div>
              {!customers.length && (
                <p className="empty-state">
                  Customer records will appear here after the first order or custom inquiry.
                </p>
              )}
            </section>
          )}

          {tab === 'Conversations' && (
            <section>
              <div className="section-head">
                <div>
                  <span className="eyebrow">Customer chat inbox</span>
                  <h2>Live conversations</h2>
                </div>
                <span className="noindex">{chatConversations.reduce((total, conversation) => total + Number(conversation.unread || 0), 0)} unread messages</span>
              </div>
              <p className="notice" style={{ marginBottom: 16 }}>
                These are the conversations started from the storefront chat. Session IDs are shown because a shopper has not supplied contact information in chat; use their order or enquiry details only when they share them.
              </p>
              <div style={{ display: 'grid', gap: 12 }}>
                {chatConversations.map((conversation) => (
                  <details
                    className="panel"
                    key={conversation.sessionId}
                    onToggle={(event) => {
                      if (event.currentTarget.open && conversation.unread) void markConversationRead(conversation.sessionId);
                    }}
                  >
                    <summary style={{ cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                      <span><strong>Chat {conversation.sessionId.slice(0, 12)}</strong><small className="noindex" style={{ display: 'block' }}>{new Date(conversation.updatedAt).toLocaleString()}</small></span>
                      {conversation.unread > 0 && <span className="tag">{conversation.unread} unread</span>}
                    </summary>
                    <div className="admin-conversation-thread">
                      {conversation.messages.map((message: Any) => (
                        <article className={`admin-conversation-message ${message.role === 'you' ? 'is-customer' : 'is-studio'}`} key={message.id}>
                          <small>{message.role === 'you' ? 'Customer' : message.source === 'admin' ? 'Studio reply' : 'AI concierge'} · {new Date(message.createdAt).toLocaleString()}</small>
                          <p>{message.content}</p>
                        </article>
                      ))}
                    </div>
                    <form className="admin-conversation-reply" onSubmit={(event) => replyToConversation(event, conversation.sessionId)}>
                      <textarea name="message" required maxLength={1000} placeholder="Reply as Jaya Bridal Bangles…" aria-label="Reply to customer" />
                      <button className="button small"><MessageCircle size={14} /> Send reply</button>
                    </form>
                  </details>
                ))}
              </div>
              {!chatConversations.length && <p className="empty-state">Customer chats will appear here as soon as someone starts a conversation.</p>}
            </section>
          )}

          {tab === 'Products' && (
            <section>
              <details className="panel" style={{ marginBottom: 15 }}>
                <summary style={{ cursor: 'pointer', color: 'var(--rose-deep)', fontWeight: 700 }}>
                  <Plus size={15} style={{ verticalAlign: 'middle' }} /> Add a product
                </summary>
                {productForm()}
              </details>
              <div className="admin-product-list">
                {products.map((p) => (
                  <details className="panel" key={p.id}>
                    <summary
                      style={{
                        cursor: 'pointer',
                        color: 'var(--charcoal)',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <span
                        className="admin-thumb-preview"
                        style={{ width: 42, height: 42, borderRadius: 10 }}
                      >
                        <Image
                          src={getProductDisplayImage(p.slug, p.image)}
                          alt={p.name}
                          fill
                          sizes="42px"
                          style={{ objectFit: 'cover' }}
                        />
                      </span>
                      <span>
                        {p.name} · ₹{p.price.toLocaleString('en-IN')} · stock {p.stock}
                      </span>
                    </summary>
                    {productForm(p)}
                    <button
                      className="button secondary small"
                      style={{ marginTop: 10 }}
                      onClick={async () => {
                        if (confirm(`Delete ${p.name}?`)) {
                          await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                          setProducts(products.filter((x) => x.id !== p.id));
                          router.refresh();
                        }
                      }}
                    >
                      <Trash2 size={14} /> Delete product
                    </button>
                  </details>
                ))}
              </div>
            </section>
          )}

          {tab === 'Collection Themes' && <ThemeManager />}

          {tab === 'Image Sequences' && <SequenceManager />}

          {tab === 'Store content' && (
            <form
              key={JSON.stringify(settings)}
              className="form-card"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = read(e.currentTarget);
                const data: any = {};
                for (const k of [
                  'businessName',
                  'brandLogo',
                  'ownerWhatsapp',
                  'ownerEmail',
                  'heroTitle',
                  'heroSubtitle',
                  'heroImage',
                  'heroVideo',
                  'heroVideoMobile',
                  'featuredProductLimit',
                  'featuredAutoAdvanceSeconds',
                  'bangleVideo',
                  'hairpinVideo',
                  'aboutHeadline',
                  'aboutCopy',
                  'deliveryPolicy',
                  'customPolicy',
                  'customizationOptions',
                  'classTitle',
                  'classStartsAt',
                  'classRoomUrl',
                ])
                  data[k] = f.get(k);
                if (data.classStartsAt) data.classStartsAt = new Date(String(data.classStartsAt)).toISOString();
                data.cornerRibbonEnabled = f.get('cornerRibbonEnabled') === 'on' ? 'true' : 'false';
                data.adminOffers = JSON.stringify(
                  adminOffers.filter((item) => item.title.trim().length > 0)
                );
                const banner = await upload(e.currentTarget);
                if (banner) data.heroImage = banner;
                const logoFile = f.get('brandLogoFile') as File;
                if (logoFile?.size) data.brandLogo = await uploadImageFile(logoFile);
                for (const [fieldKey, fileKey] of [
                  ['heroVideo', 'heroVideoFile'],
                  ['heroVideoMobile', 'heroVideoMobileFile'],
                  ['bangleVideo', 'bangleVideoFile'],
                  ['hairpinVideo', 'hairpinVideoFile'],
                ] as const) {
                  const vid = f.get(fileKey) as File;
                  if (vid?.size) data[fieldKey] = await uploadLessonVideo(vid);
                }
                try {
                  await save('/api/admin/content', 'PUT', data);
                  setSettings((prev: Any) => ({ ...prev, ...data }));
                  window.dispatchEvent(new Event('offers-updated'));
                } catch (x: any) {
                  setNotice(x.message);
                }
              }}
            >
              <h2>Editable shop details</h2>
              <p className="notice" style={{ marginBottom: 16 }}>
                Changes made here update the live storefront banner, contact links, and customization options
                immediately.
              </p>
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="brandLogo">Brand logo URL (transparent PNG / WebP / SVG)</label>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div className="admin-thumb-preview" style={{ background: '#FFFDF9' }}>
                      <Image
                        src={settings.brandLogo || '/brand-emblem.svg'}
                        alt="Current brand logo"
                        fill
                        unoptimized
                        sizes="72px"
                        style={{ objectFit: 'contain', padding: 4 }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: 8 }}>
                      <input
                        id="brandLogo"
                        name="brandLogo"
                        defaultValue={settings.brandLogo || '/brand-emblem.svg'}
                      />
                      <input
                        id="brandLogoFile"
                        name="brandLogoFile"
                        type="file"
                        accept="image/png,image/webp,image/jpeg,image/avif"
                        aria-label="Upload brand logo image"
                      />
                    </div>
                  </div>
                </div>
                <div className="field full">
                  <label htmlFor="heroImage">Homepage banner poster image URL</label>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div className="admin-thumb-preview">
                      <Image
                        src={getHeroDisplayImage(settings.heroImage)}
                        alt="Current hero banner"
                        fill
                        sizes="72px"
                        style={{ objectFit: 'cover' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: 8 }}>
                      <input
                        id="heroImage"
                        name="heroImage"
                        defaultValue={settings.heroImage || '/products/jaya-bangle-gold.webp'}
                      />
                      <input
                        id="bannerFile"
                        name="file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label="Upload homepage banner photo"
                      />
                    </div>
                  </div>
                </div>
                {[
                  ['heroVideo', 'heroVideoFile', 'Hero showcase video (Desktop MP4 / WebM)', '/videos/hero-bangle-showcase.mp4'],
                  ['heroVideoMobile', 'heroVideoMobileFile', 'Hero showcase video (Mobile variant MP4 / WebM)', '/videos/hero-bangle-showcase.mp4'],
                  ['bangleVideo', 'bangleVideoFile', 'Bridal bangles macro video reel (MP4 / WebM)', '/videos/bridal-bangle-macro.mp4'],
                  ['hairpinVideo', 'hairpinVideoFile', 'Hairpins cinematic video reel (MP4 / WebM)', '/videos/hairpin-showcase.mp4'],
                ].map(([urlKey, fileKey, labelText, fallbackUrl]) => (
                  <div className="field" key={urlKey}>
                    <label htmlFor={urlKey}>{labelText}</label>
                    <video
                      src={settings[urlKey] || fallbackUrl}
                      controls
                      muted
                      playsInline
                      preload="metadata"
                      style={{ width: '100%', maxHeight: 140, borderRadius: 12, marginBottom: 8, background: '#FAF2EC' }}
                    />
                    <input id={urlKey} name={urlKey} defaultValue={settings[urlKey] || fallbackUrl} />
                    <input
                      name={fileKey}
                      type="file"
                      accept="video/mp4,video/webm"
                      aria-label={`Upload ${labelText}`}
                      style={{ marginTop: 6 }}
                    />
                  </div>
                ))}
                {[
                  ['businessName', 'Business name'],
                  ['ownerWhatsapp', 'WhatsApp number (country code, digits only)'],
                  ['ownerEmail', 'Owner email'],
                  ['featuredProductLimit', 'Featured products shown in the homepage stage (1–12)'],
                  ['featuredAutoAdvanceSeconds', 'Homepage product auto-change seconds (4–20)'],
                  ['heroTitle', 'Homepage title'],
                  ['heroSubtitle', 'Homepage introduction'],
                  ['aboutHeadline', 'About page heading'],
                  ['aboutCopy', 'About page copy'],
                  ['deliveryPolicy', 'Delivery policy'],
                  ['customPolicy', 'Custom order policy'],
                ].map(([k, l]) => (
                  <div
                    className={`field ${
                      ['heroSubtitle', 'aboutCopy', 'deliveryPolicy', 'customPolicy'].includes(k) ? 'full' : ''
                    }`}
                    key={k}
                  >
                    <label>{l}</label>
                    {['heroSubtitle', 'aboutCopy', 'deliveryPolicy', 'customPolicy'].includes(k) ? (
                      <textarea name={k} defaultValue={settings[k] || ''} />
                    ) : (
                      <input name={k} defaultValue={settings[k] || ''} />
                    )}
                  </div>
                ))}
                <div className="field full">
                  <label>Customization options (JSON)</label>
                  <textarea
                    name="customizationOptions"
                    defaultValue={
                      settings.customizationOptions ||
                      '{"Color":["Ruby","Rose","Green","Gold","Ivory"],"Size":["2.2","2.4","2.6","2.8"],"Design":["Classic","Temple","Floral"],"Embellishments":["None","Kemp","Pearl"]}'
                    }
                  />
                  <small className="noindex">
                    Valid JSON. Use keys Color, Size, Design, and Embellishments (up to 8 options per group).
                  </small>
                </div>
                <div className="field">
                  <label>Next live class title</label>
                  <input
                    name="classTitle"
                    defaultValue={settings.classTitle || ''}
                    placeholder="Silk-thread workshop"
                  />
                </div>
                <div className="field">
                  <label>Live class start time</label>
                  <input
                    name="classStartsAt"
                    type="datetime-local"
                    defaultValue={
                      settings.classStartsAt
                        ? new Date(settings.classStartsAt)
                            .toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
                            .replace(' ', 'T')
                            .slice(0, 16)
                        : ''
                    }
                  />
                </div>
                <div className="field full">
                  <label>Live class room link (Meet / Zoom)</label>
                  <input
                    name="classRoomUrl"
                    type="url"
                    defaultValue={settings.classRoomUrl || ''}
                    placeholder="https://meet.google.com/..."
                  />
                  <small className="noindex">
                    The join button is shown to signed-in students near the scheduled start time.
                  </small>
                </div>
                <div className="field full" style={{ borderTop: '1px solid #ece3d4', paddingTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                    <div>
                      <label style={{ marginBottom: 2 }}>Special Offers &amp; Exclusive Bridal Deals (floating above Chatbot)</label>
                      <small className="noindex">
                        Shown in the compact floating deals card above the chatbot only when at least one active offer is added.
                      </small>
                    </div>
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() =>
                        setAdminOffers((prev) => [
                          ...prev,
                          {
                            id: `offer-${Date.now().toString(36)}`,
                            title: '',
                            titleTa: '',
                            detail: '',
                            detailTa: '',
                            code: '',
                            href: '/bangles',
                            active: true,
                          },
                        ])
                      }
                    >
                      + Add Special Offer
                    </button>
                  </div>
                  {adminOffers.length === 0 ? (
                    <p className="notice" style={{ margin: 0 }}>
                      No offers configured. The floating Special Offers pill stays hidden on the storefront until an active offer is added.
                    </p>
                  ) : (
                    <div style={{ display: 'grid', gap: 12 }}>
                      {adminOffers.map((offer, idx) => (
                        <div
                          key={offer.id || idx}
                          style={{
                            border: '1px solid #e4d8c3',
                            borderRadius: 10,
                            padding: 12,
                            background: '#fffaf3',
                            display: 'grid',
                            gap: 10,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, margin: 0 }}>
                              <input
                                type="checkbox"
                                checked={offer.active}
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, active: e.target.checked } : item))
                                  )
                                }
                                style={{ width: 16, height: 16 }}
                              />
                              Active on storefront
                            </label>
                            <button
                              type="button"
                              className="button secondary"
                              style={{ padding: '4px 10px', fontSize: 12 }}
                              onClick={() => setAdminOffers((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              Remove
                            </button>
                          </div>
                          <div className="form-grid" style={{ gap: 10 }}>
                            <div className="field">
                              <label>Offer title (English)</label>
                              <input
                                value={offer.title}
                                placeholder="Bridal Combo — Free Matching Hairpin"
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                                  )
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Offer title (Tamil)</label>
                              <input
                                value={offer.titleTa}
                                placeholder="மணப்பெண் சலுகை"
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, titleTa: e.target.value } : item))
                                  )
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Details (English)</label>
                              <input
                                value={offer.detail}
                                placeholder="Complimentary custom color-match with bridal bangle orders"
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, detail: e.target.value } : item))
                                  )
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Details (Tamil)</label>
                              <input
                                value={offer.detailTa}
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, detailTa: e.target.value } : item))
                                  )
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Promo code (optional)</label>
                              <input
                                value={offer.code}
                                placeholder="BRIDAL10"
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, code: e.target.value } : item))
                                  )
                                }
                              />
                            </div>
                            <div className="field">
                              <label>Link path</label>
                              <input
                                value={offer.href}
                                placeholder="/bangles"
                                onChange={(e) =>
                                  setAdminOffers((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, href: e.target.value } : item))
                                  )
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="field full" style={{ display: 'flex', gap: 18, flexWrap: 'wrap', flexDirection: 'row' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      name="cornerRibbonEnabled"
                      defaultChecked={settings.cornerRibbonEnabled !== 'false'}
                      style={{ width: 18, height: 18 }}
                    />
                    Show top-left diagonal ribbon &amp; logo
                  </label>
                </div>
              </div>
              <button className="button" style={{ marginTop: 18 }}>
                <Save size={15} /> Save shop details
              </button>
            </form>
          )}

          {tab === 'AI Jackpot' && (
            <section style={{ display: 'grid', gap: 18 }}>
              <div className="admin-stats" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 0 }}>
                <div className="stat-card">
                  <span>Total Bangles Assistant chats</span>
                  <strong>{aiStats?.totalQueries ?? 0}</strong>
                </div>
                <div className="stat-card">
                  <span>Last 24 hours</span>
                  <strong>{aiStats?.last24hQueries ?? 0}</strong>
                </div>
                <div className="stat-card">
                  <span>Active engine</span>
                  <strong style={{ fontSize: 17 }}>{aiStats?.providerName || 'Studio Live Catalog Engine'}</strong>
                </div>
              </div>

              <form
                key={`ai-${settings.aiName || 'default'}-${settings.aiEnabled || 'true'}`}
                className="form-card"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = read(e.currentTarget);
                  const payload = {
                    aiEnabled: f.get('aiEnabled') === 'on' ? 'true' : 'false',
                    aiName: String(f.get('aiName') || ''),
                    aiNameTa: String(f.get('aiNameTa') || ''),
                    aiWelcome: String(f.get('aiWelcome') || ''),
                    aiWelcomeTa: String(f.get('aiWelcomeTa') || ''),
                    aiSystemPrompt: String(f.get('aiSystemPrompt') || ''),
                    aiSuggestions: String(f.get('aiSuggestions') || ''),
                  };
                  try {
                    await save('/api/admin/content', 'PUT', payload);
                    setSettings((prev: Any) => ({ ...prev, ...payload }));
                  } catch (err: any) {
                    setNotice(err.message);
                  }
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <Image src={settings.brandLogo || '/jaya-logo.webp'} alt="" width={40} height={40} unoptimized />
                  <div>
                    <h2 style={{ margin: 0 }}>AI Jackpot settings</h2>
                    <small className="noindex">
                      Configure the live assistant identity, greeting, instructions, and quick-reply prompts.
                    </small>
                  </div>
                </div>
                <div className="form-grid" style={{ marginTop: 14 }}>
                  <div className="field full">
                    <label style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        name="aiEnabled"
                        defaultChecked={settings.aiEnabled !== 'false'}
                        style={{ width: 18, height: 18, marginRight: 8 }}
                      />
                      Enable Bangles Assistant on customer storefront
                    </label>
                  </div>
                  <div className="field">
                    <label htmlFor="aiName">Assistant name (English)</label>
                    <input
                      id="aiName"
                      name="aiName"
                      defaultValue={settings.aiName === 'AI Jackpot · Style Concierge' ? 'Bangles Assistant · Style Concierge' : (settings.aiName || 'Bangles Assistant · Style Concierge')}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="aiNameTa">Assistant name (Tamil)</label>
                    <input
                      id="aiNameTa"
                      name="aiNameTa"
                      defaultValue={settings.aiNameTa === 'AI ஜாக்பாட் · வடிவமைப்பு தோழி' ? 'வளையல் உதவியாளர் · வடிவமைப்பு தோழி' : (settings.aiNameTa || 'வளையல் உதவியாளர் · வடிவமைப்பு தோழி')}
                      required
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="aiWelcome">Welcome message (English)</label>
                    <textarea
                      id="aiWelcome"
                      name="aiWelcome"
                      defaultValue={
                        (settings.aiWelcome?.includes('I am AI Jackpot') ? '' : settings.aiWelcome) ||
                        'Vanakkam ✨ I am your Bangles Assistant. Ask about bangles, hairpins, custom sizing, or online classes.'
                      }
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="aiWelcomeTa">Welcome message (Tamil)</label>
                    <textarea
                      id="aiWelcomeTa"
                      name="aiWelcomeTa"
                      defaultValue={
                        (settings.aiWelcomeTa?.includes('AI ஜாக்பாட்') ? '' : settings.aiWelcomeTa) ||
                        'வணக்கம் ✨ நான் உங்கள் வளையல் உதவியாளர். வளையல்கள், கூந்தல் அலங்காரம், தனிப்பயன் அளவு அல்லது ஆன்லைன் வகுப்புகள் பற்றி கேளுங்கள்.'
                      }
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="aiSystemPrompt">System instructions (server-only, never exposed publicly)</label>
                    <textarea
                      id="aiSystemPrompt"
                      name="aiSystemPrompt"
                      defaultValue={
                        settings.aiSystemPrompt ||
                        'You are the Jaya Bridal Bangles Assistant helping shoppers choose bangles, hairpins, custom bangle sets, and online classes.'
                      }
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="aiSuggestions">Suggested questions (JSON)</label>
                    <textarea
                      id="aiSuggestions"
                      name="aiSuggestions"
                      defaultValue={
                        settings.aiSuggestions ||
                        JSON.stringify([
                          { en: 'Bridal sets', ta: 'மணப்பெண் வளையல்', prompt: 'Show me your bridal bangle sets.' },
                          { en: 'Hairpins & combs', ta: 'கூந்தல் அலங்காரம்', prompt: 'Show me your hairpins and hair accessories.' },
                          { en: 'Match colours', ta: 'நிறம் பொருத்த', prompt: 'Help me match bangle colours to my saree.' },
                          { en: 'Custom bangle', ta: 'தனிப்பயன் வளையல்', prompt: 'I want to customize a bridal bangle.' },
                          { en: 'Online class', ta: 'ஆன்லைன் வகுப்பு', prompt: 'Tell me about the silk-thread bangle class.' },
                        ])
                      }
                    />
                  </div>
                </div>
                <button className="button" style={{ marginTop: 16 }}>
                  <Save size={15} /> Save Bangles Assistant settings
                </button>
              </form>

              <div className="panel">
                <div className="section-head" style={{ marginBottom: 14 }}>
                  <div>
                    <span className="eyebrow">Live usage log</span>
                    <h2>Recent customer questions</h2>
                  </div>
                  <span className="noindex">{aiStats?.recentLogs?.length || 0} recent entries</span>
                </div>
                {aiStats?.recentLogs?.length ? (
                  <>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Time</th>
                          <th>Topic</th>
                          <th>Lang</th>
                          <th>Question</th>
                          <th>Engine</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aiStats.recentLogs.map((log: Any) => (
                          <tr key={log.id}>
                            <td>{new Date(log.createdAt).toLocaleString()}</td>
                            <td>
                              <span className="tag">{log.topic}</span>
                            </td>
                            <td>{log.lang.toUpperCase()}</td>
                            <td>{log.question}</td>
                            <td>{log.source}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="admin-cards">
                      {aiStats.recentLogs.map((log: Any) => (
                        <article className="admin-card" key={`m-${log.id}`}>
                          <span className="tag">{log.topic}</span>
                          <p style={{ marginTop: 8, color: 'var(--charcoal)', fontWeight: 600 }}>
                            {log.question}
                          </p>
                          <small className="noindex">
                            {new Date(log.createdAt).toLocaleString()} · {log.lang.toUpperCase()} · {log.source}
                          </small>
                        </article>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="empty-state" style={{ margin: 0 }}>
                    Customer conversations with the Bangles Assistant will appear here as shoppers ask questions.
                  </p>
                )}
              </div>
            </section>
          )}

          {tab === 'FAQs' && (
            <section>
              <form className="form-card" onSubmit={addFaq}>
                <h2>Add an FAQ</h2>
                <div className="form-grid">
                  <div className="field">
                    <label>Category</label>
                    <input name="category" />
                  </div>
                  <div className="field">
                    <label>Question (English)</label>
                    <input name="question" required />
                  </div>
                  <div className="field full">
                    <label>Answer (English)</label>
                    <textarea name="answer" required />
                  </div>
                  <div className="field">
                    <label>Question (Tamil)</label>
                    <input name="questionTa" />
                  </div>
                  <div className="field full">
                    <label>Answer (Tamil)</label>
                    <textarea name="answerTa" />
                  </div>
                </div>
                <button className="button small" style={{ marginTop: 14 }}>
                  <Plus size={14} /> Add FAQ
                </button>
              </form>
              {faqs.map((f) => (
                <details className="panel" key={f.id} style={{ marginTop: 12 }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{f.question}</summary>
                  <form onSubmit={(e) => faqSubmit(e, f.id)} className="form-grid" style={{ marginTop: 15 }}>
                    <div className="field">
                      <label>Category</label>
                      <input name="category" defaultValue={f.category} />
                    </div>
                    <div className="field">
                      <label>Question (English)</label>
                      <input name="question" defaultValue={f.question} />
                    </div>
                    <div className="field full">
                      <label>Answer (English)</label>
                      <textarea name="answer" defaultValue={f.answer} />
                    </div>
                    <div className="field">
                      <label>Question (Tamil)</label>
                      <input name="questionTa" defaultValue={f.questionTa} />
                    </div>
                    <div className="field full">
                      <label>Answer (Tamil)</label>
                      <textarea name="answerTa" defaultValue={f.answerTa} />
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className="button small">
                        <Save size={14} /> Save FAQ
                      </button>
                      <button
                        type="button"
                        className="button secondary small"
                        onClick={async () => {
                          await fetch(`/api/admin/faqs/${f.id}`, { method: 'DELETE' });
                          setFaqs(faqs.filter((x) => x.id !== f.id));
                          router.refresh();
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </form>
                </details>
              ))}
            </section>
          )}

          {tab === 'Class access' && <ClassAccessEditor />}

          {tab === 'Class lessons' && (
            <section>
              <form className="form-card" onSubmit={addLesson}>
                <h2>Add a class lesson</h2>
                <div className="form-grid">
                  <div className="field">
                    <label>Lesson title</label>
                    <input name="title" required />
                  </div>
                  <div className="field">
                    <label>Order</label>
                    <input name="order" type="number" defaultValue="99" />
                  </div>
                  <div className="field full">
                    <label>Description</label>
                    <textarea name="description" required />
                  </div>
                  <div className="field">
                    <label>Video URL</label>
                    <input name="videoUrl" type="url" />
                  </div>
                  <div className="field">
                    <label>Material download URL</label>
                    <input name="materialUrl" type="url" />
                  </div>
                  <div className="field full">
                    <label>Upload lesson video (MP4 or WebM, up to 150 MB with Blob)</label>
                    <input name="videoFile" type="file" accept="video/mp4,video/webm" />
                  </div>
                </div>
                <button className="button small" style={{ marginTop: 14 }}>
                  <Plus size={14} /> Add lesson
                </button>
              </form>
              {lessons.map((l) => (
                <details className="panel" key={l.id} style={{ marginTop: 12 }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                    {l.order}. {l.title}
                  </summary>
                  <form onSubmit={(e) => lessonSubmit(e, l.id)} className="form-grid" style={{ marginTop: 15 }}>
                    <div className="field">
                      <label>Title</label>
                      <input name="title" defaultValue={l.title} />
                    </div>
                    <div className="field">
                      <label>Order</label>
                      <input name="order" type="number" defaultValue={l.order} />
                    </div>
                    <div className="field full">
                      <label>Description</label>
                      <textarea name="description" defaultValue={l.description} />
                    </div>
                    <div className="field">
                      <label>Video URL</label>
                      <input name="videoUrl" defaultValue={l.videoUrl} />
                    </div>
                    <div className="field">
                      <label>Material URL</label>
                      <input name="materialUrl" defaultValue={l.materialUrl} />
                    </div>
                    <div className="field full">
                      <label>Replace lesson video (MP4 or WebM)</label>
                      <input name="videoFile" type="file" accept="video/mp4,video/webm" />
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className="button small">
                        <Save size={14} /> Save lesson
                      </button>
                      <button
                        type="button"
                        className="button secondary small"
                        onClick={async () => {
                          await fetch(`/api/admin/lessons/${l.id}`, { method: 'DELETE' });
                          setLessons(lessons.filter((x) => x.id !== l.id));
                          router.refresh();
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </form>
                </details>
              ))}
            </section>
          )}

          {tab === 'Reviews' && (
            <section>
              <form className="form-card" onSubmit={addReview}>
                <h2>Add a review</h2>
                <p className="notice" style={{ marginBottom: 14 }}>
                  Only publish customer feedback you have permission to share. Uncheck “demo” to publish on the
                  customer storefront.
                </p>
                <div className="form-grid">
                  <div className="field">
                    <label>Display name</label>
                    <input name="author" required />
                  </div>
                  <div className="field">
                    <label>Rating</label>
                    <select name="rating">
                      <option>5</option>
                      <option>4</option>
                      <option>3</option>
                      <option>2</option>
                      <option>1</option>
                    </select>
                  </div>
                  <div className="field full">
                    <label>Review text</label>
                    <textarea name="text" required />
                  </div>
                  <div className="field full">
                    <label style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <input type="checkbox" name="isDemo" defaultChecked style={{ width: 18, height: 18, marginRight: 8 }} />{' '}
                      Mark as demo review
                    </label>
                  </div>
                </div>
                <button className="button small" style={{ marginTop: 14 }}>
                  <Plus size={14} /> Add review
                </button>
              </form>
              <div className="reviews-grid" style={{ marginTop: 16 }}>
                {reviews.map((r) => (
                  <article className="review-card" key={r.id}>
                    <div className="stars">{'★'.repeat(r.rating)}</div>
                    <p>“{r.text}”</p>
                    <span>
                      {r.author}
                      <b className="demo-tag">{r.isDemo ? 'Demo' : 'Customer'}</b>
                    </span>
                    <div style={{ marginTop: 12 }}>
                      <button
                        className="button secondary small"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
                          setReviews(reviews.filter((x) => x.id !== r.id));
                          router.refresh();
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {tab === 'Security' && (
            <form className="form-card class-access-editor" onSubmit={changePassword}>
              <span className="eyebrow">
                <ShieldCheck size={14} /> Account security
              </span>
              <h2>Change admin password</h2>
              <p className="notice" style={{ marginBottom: 16 }}>
                Passwords are salted and hashed with bcrypt before storage and are never stored in plain text or
                exposed to the storefront.
              </p>
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="currentPassword">Current password</label>
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                    minLength={8}
                  />
                </div>
                <div className="field">
                  <label htmlFor="newPassword">New password (min 8 characters)</label>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={100}
                  />
                </div>
                <div className="field">
                  <label htmlFor="confirmPassword">Confirm new password</label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={100}
                  />
                </div>
              </div>
              {pwMessage && (
                <p
                  className={pwMessage.includes('updated') ? 'success-box' : 'field-error'}
                  role="status"
                  style={{ marginTop: 14 }}
                >
                  {pwMessage}
                </p>
              )}
              <button className="button" disabled={pwBusy} style={{ marginTop: 16 }}>
                <KeyRound size={15} /> {pwBusy ? 'Updating password…' : 'Update admin password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
