'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ProductCard } from './product-card';

type Product = {
  slug: string;
  name: string;
  category: string;
  occasion: string;
  color: string;
  material: string;
  price: number;
  image: string;
  description: string;
  featured: number;
  isDemo: number;
};

export function ProductListing({
  products,
  category,
  occasion: initialOccasion,
}: {
  products: Product[];
  category?: string;
  occasion?: string;
}) {
  const [color, setColor] = useState('All colors');
  const [material, setMaterial] = useState('All materials');
  const [occasion, setOccasion] = useState(initialOccasion || 'All occasions');
  const [price, setPrice] = useState('any');
  const [sort, setSort] = useState('featured');
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState<'en' | 'ta'>('en');

  const scoped = useMemo(
    () => (category ? products.filter((p) => p.category === category) : products),
    [products, category]
  );

  const colors = ['All colors', ...Array.from(new Set(scoped.map((product) => product.color)))];
  const materials = ['All materials', ...Array.from(new Set(scoped.map((product) => product.material)))];
  const occasions = ['All occasions', ...Array.from(new Set(scoped.map((product) => product.occasion)))];

  useEffect(() => setOccasion(initialOccasion || 'All occasions'), [initialOccasion]);
  useEffect(() => {
    const syncLang = () => setLang(document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    syncLang();
    window.addEventListener('language-changed', syncLang);
    return () => window.removeEventListener('language-changed', syncLang);
  }, []);

  const shown = useMemo(() => {
    const list = scoped.filter((product) => {
      const withinPrice =
        price === 'under-1500'
          ? product.price < 1500
          : price === '1500-3000'
            ? product.price >= 1500 && product.price <= 3000
            : price === '3000-5000'
              ? product.price > 3000 && product.price <= 5000
              : price === 'over-5000'
                ? product.price > 5000
                : true;
      return (
        (!query.trim() ||
          `${product.name} ${product.description} ${product.color} ${product.material} ${product.occasion}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase())) &&
        (occasion === 'All occasions' || product.occasion.toLowerCase() === occasion.toLowerCase()) &&
        (color === 'All colors' || product.color === color) &&
        (material === 'All materials' || product.material === material) &&
        withinPrice
      );
    });
    if (sort === 'price-low') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-high') list.sort((a, b) => b.price - a.price);
    if (sort === 'featured') list.sort((a, b) => b.featured - a.featured);
    return list;
  }, [scoped, occasion, color, material, price, sort, query]);

  const tamil = lang === 'ta';
  const hasFilters =
    color !== 'All colors' ||
    material !== 'All materials' ||
    occasion !== 'All occasions' ||
    price !== 'any' ||
    sort !== 'featured' ||
    Boolean(query.trim());

  const resetFilters = () => {
    setColor('All colors');
    setMaterial('All materials');
    setOccasion('All occasions');
    setPrice('any');
    setSort('featured');
    setQuery('');
  };

  return (
    <>
      <div className="listing-search">
        <Search size={18} aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          type="search"
          aria-label="Search products"
          placeholder={
            tamil
              ? 'வளையல் பெயர், நிறம் அல்லது விவரங்களைத் தேடுங்கள்'
              : 'Search bangle names, colours, or details'
          }
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear product search">
            <X size={17} />
          </button>
        )}
      </div>

      <div className="listing-compact-panel">
        <div className="filter-chips" aria-label="Filter by color">
          {colors.map((value) => (
            <button
              key={value}
              type="button"
              className={`filter-chip ${color === value ? 'selected' : ''}`}
              onClick={() => setColor(value)}
            >
              {value === 'All colors' && tamil ? 'அனைத்து நிறங்கள்' : value}
            </button>
          ))}
        </div>
        <div className="filter-chips" aria-label="Filter by material">
          {materials.map((value) => (
            <button
              key={value}
              type="button"
              className={`filter-chip ${material === value ? 'selected' : ''}`}
              onClick={() => setMaterial(value)}
            >
              {value === 'All materials' && tamil ? 'அனைத்து பொருட்கள்' : value}
            </button>
          ))}
        </div>
        <div className="listing-select-bar">
          <div className="listing-select-group">
            <select
              className="select compact-select"
              aria-label="Filter by occasion"
              value={occasion}
              onChange={(event) => setOccasion(event.target.value)}
            >
              {occasions.map((value) => (
                <option key={value} value={value}>
                  {value === 'All occasions' && tamil ? 'அனைத்து நிகழ்வுகள்' : value}
                </option>
              ))}
            </select>
            <select
              className="select compact-select"
              aria-label="Filter by sample price"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            >
              <option value="any">{tamil ? 'எந்த விலையும்' : 'Any sample price'}</option>
              <option value="under-1500">{tamil ? '₹1,500 க்குள்' : 'Under ₹1,500'}</option>
              <option value="1500-3000">₹1,500–₹3,000</option>
              <option value="3000-5000">₹3,001–₹5,000</option>
              <option value="over-5000">{tamil ? '₹5,000 மேல்' : 'Over ₹5,000'}</option>
            </select>
            <select
              className="select compact-select"
              aria-label="Sort products"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="featured">{tamil ? 'சிறப்பு வரிசை' : 'Featured'}</option>
              <option value="price-low">{tamil ? 'விலை: குறைவிலிருந்து அதிகம்' : 'Price: low to high'}</option>
              <option value="price-high">{tamil ? 'விலை: அதிகமிலிருந்து குறைவு' : 'Price: high to low'}</option>
            </select>
          </div>
          <div className="listing-result-meta">
            <span className="noindex" aria-live="polite">
              {shown.length} {tamil ? 'வடிவங்கள்' : 'pieces'}
            </span>
            {hasFilters && (
              <button type="button" className="filter-reset-btn" onClick={resetFilters}>
                {tamil ? 'அழி' : 'Reset'}
              </button>
            )}
          </div>
        </div>
      </div>
      {shown.length ? (
        <div className="product-grid">
          {shown.map((product, index) => (
            <ProductCard key={product.slug} product={product} index={index} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          {tamil
            ? 'இந்தத் தேடல் மற்றும் வடிகட்டலுக்குப் பொருந்தும் வடிவங்கள் இல்லை. வேறு நிறம் அல்லது நிகழ்வைத் தேர்வு செய்யுங்கள்.'
            : 'No pieces match this search and your selected filters. Try another name, color, material, occasion, or price range.'}
        </div>
      )}
    </>
  );
}
