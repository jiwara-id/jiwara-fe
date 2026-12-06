import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Clock,
  SlidersHorizontal,
  X,
  AlertCircle,
  Users,
  Map as MapIcon,
  List,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import PsikologLeafletMap from '../components/psikolog/PsikologLeafletMap';
import BookingModal from '../components/psikolog/BookingModal';
import BottomSheetModal from '../components/common/BottomSheetModal';
import { DAY_SHORT, listPublishedPsychologists } from '../service/psychologistService';
import { formatRupiah } from '../service/paymentService';

const ALL_CITIES = 'Semua Kota';

const initialOf = (name = '') => {
  const clean = name.replace(/^(dr\.|drs\.)\s*/i, '').trim();
  return (clean[0] || name.trim()[0] || 'P').toUpperCase();
};

const scheduleDays = (jadwal) =>
  [...new Set(jadwal.map((s) => s.hari))].map((h) => DAY_SHORT[h - 1]).join(', ');

export default function PsikologPage() {
  const navigate = useNavigate();
  const [psychologists, setPsychologists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(ALL_CITIES);
  const [modeFilter, setModeFilter] = useState('ALL'); // ALL | ONLINE | OFFLINE
  const [selectedTags, setSelectedTags] = useState([]);
  const [maxPrice, setMaxPrice] = useState(500000);
  const [onlyAvailableToday, setOnlyAvailableToday] = useState(false);
  const [sortBy, setSortBy] = useState('nama');

  const [viewMode, setViewMode] = useState('list'); // list | map
  const [activePinId, setActivePinId] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [bookingPsikolog, setBookingPsikolog] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listPublishedPsychologists()
      .then((rows) => {
        if (cancelled) return;
        setPsychologists(rows);
        const firstOnMap = rows.find((p) => p.lat !== null && p.lng !== null);
        setActivePinId(firstOnMap ? firstOnMap.id : null);
      })
      .catch((err) => !cancelled && setLoadError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const cities = useMemo(
    () => [...new Set(psychologists.map((p) => p.city).filter(Boolean))].sort(),
    [psychologists]
  );

  const topTags = useMemo(() => {
    const counts = {};
    psychologists.forEach((p) =>
      p.tags.forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      })
    );
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag]) => tag);
  }, [psychologists]);

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const resetFilters = () => {
    setSelectedCity(ALL_CITIES);
    setModeFilter('ALL');
    setSelectedTags([]);
    setMaxPrice(500000);
    setOnlyAvailableToday(false);
  };

  const filteredPsychologists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows = psychologists.filter((p) => {
      if (q) {
        const haystack = [p.name, p.address, p.city, ...p.tags].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (selectedCity !== ALL_CITIES && p.city !== selectedCity) return false;
      if (modeFilter === 'OFFLINE' && !p.address) return false;
      if (onlyAvailableToday && !p.availableToday) return false;
      if (selectedTags.length > 0 && !selectedTags.some((t) => p.tags.includes(t))) return false;
      if (maxPrice < 500000 && p.tarif > maxPrice) return false;
      return true;
    });

    if (sortBy === 'tersedia') {
      return [...rows].sort((a, b) => Number(b.availableToday) - Number(a.availableToday));
    }
    if (sortBy === 'termurah') {
      return [...rows].sort((a, b) => a.tarif - b.tarif);
    }
    return rows;
  }, [psychologists, searchQuery, selectedCity, modeFilter, onlyAvailableToday, selectedTags, maxPrice, sortBy]);

  const mapPsychologists = useMemo(
    () => filteredPsychologists.filter((p) => p.lat !== null && p.lng !== null),
    [filteredPsychologists]
  );

  const FilterPanelContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Mode sesi</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { id: 'ALL', label: 'Semua mode' },
            { id: 'ONLINE', label: 'Online video call' },
            { id: 'OFFLINE', label: 'Tatap muka (klinik)' },
          ].map((m) => (
            <label
              key={m.id}
              style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <input
                type="radio"
                name="modeFilter"
                checked={modeFilter === m.id}
                onChange={() => setModeFilter(m.id)}
                style={{ accentColor: '#4F7259' }}
              />
              <span>{m.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--border-color)' }} />

      <div>
        <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Kota praktik</div>
        <select
          className="jw-select"
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
        >
          <option value={ALL_CITIES}>{ALL_CITIES}</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {topTags.length > 0 && (
        <>
          <div style={{ height: 1, background: 'var(--border-color)' }} />
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Spesialisasi</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topTags.map((tag) => (
                <label
                  key={tag}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={selectedTags.includes(tag)}
                    onChange={() => toggleTag(tag)}
                    style={{ accentColor: '#4F7259' }}
                  />
                  <span>{tag}</span>
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <div style={{ height: 1, background: 'var(--border-color)' }} />

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>
          <span>Tarif maksimal</span>
          <span style={{ color: 'var(--primary)' }}>
            {maxPrice >= 500000 ? 'Semua' : formatRupiah(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="500000"
          step="50000"
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="jw-slider"
          aria-label="Tarif maksimal"
        />
      </div>

      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
        <span>Tersedia hari ini</span>
        <button
          type="button"
          className={`jw-toggle ${onlyAvailableToday ? 'on' : ''}`}
          onClick={() => setOnlyAvailableToday((v) => !v)}
          aria-pressed={onlyAvailableToday}
        >
          <span className="jw-toggle-knob" />
        </button>
      </label>

      <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={resetFilters}>
        Reset filter
      </button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Cari Psikolog"
        subtitle="Temukan pendamping yang cocok dengan kebutuhanmu."
        rightAction={
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="jw-icon-btn"
              onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
              title={viewMode === 'list' ? 'Lihat peta praktik' : 'Lihat daftar'}
              aria-label={viewMode === 'list' ? 'Lihat peta praktik' : 'Lihat daftar'}
            >
              {viewMode === 'list' ? <MapIcon size={18} /> : <List size={18} />}
            </button>
            <button
              type="button"
              className="jw-icon-btn jw-mobile-filter-btn"
              onClick={() => setFilterSheetOpen(true)}
              aria-label="Filter psikolog"
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>
        }
      />

      <main className="jw-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Search + Sort Row */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="jw-search-bar" style={{ flex: '1 1 260px' }}>
              <Search size={17} color="#8A968E" />
              <input
                type="text"
                placeholder="Cari nama, spesialisasi, atau lokasi…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} aria-label="Hapus pencarian">
                  <X size={15} color="#8A968E" />
                </button>
              )}
            </div>

            <select
              className="jw-select"
              style={{ width: 'auto', minWidth: 170, background: 'var(--bg-card)' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Urutkan psikolog"
            >
              <option value="nama">Urutkan: Nama (A–Z)</option>
              <option value="tersedia">Urutkan: Tersedia hari ini</option>
              <option value="termurah">Urutkan: Tarif terendah</option>
            </select>
          </div>

          {/* Mobile Quick Filter Chips */}
          <div className="jw-chips-scroll jw-mobile-chips">
            <button
              type="button"
              className={`jw-chip ${modeFilter === 'ALL' && !onlyAvailableToday && selectedTags.length === 0 ? 'active' : ''}`}
              onClick={resetFilters}
            >
              Semua
            </button>
            <button
              type="button"
              className={`jw-chip ${onlyAvailableToday ? 'active' : ''}`}
              onClick={() => setOnlyAvailableToday((v) => !v)}
            >
              Tersedia hari ini
            </button>
            <button
              type="button"
              className={`jw-chip ${modeFilter === 'ONLINE' ? 'active' : ''}`}
              onClick={() => setModeFilter((m) => (m === 'ONLINE' ? 'ALL' : 'ONLINE'))}
            >
              Online
            </button>
            <button
              type="button"
              className={`jw-chip ${modeFilter === 'OFFLINE' ? 'active' : ''}`}
              onClick={() => setModeFilter((m) => (m === 'OFFLINE' ? 'ALL' : 'OFFLINE'))}
            >
              Tatap muka
            </button>
            {topTags.slice(0, 3).map((tag) => (
              <button
                key={tag}
                type="button"
                className={`jw-chip ${selectedTags.includes(tag) ? 'active' : ''}`}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          {viewMode === 'map' ? (
            <div className="jw-card" style={{ padding: 14 }}>
              <PsikologLeafletMap
                psychologists={mapPsychologists}
                activePinId={activePinId}
                setActivePinId={setActivePinId}
                onOpenBooking={setBookingPsikolog}
                onlyAvailableToday={onlyAvailableToday}
                setOnlyAvailableToday={setOnlyAvailableToday}
              />
            </div>
          ) : (
            <div className="jw-psikolog-layout">
              {/* Desktop Left Filter Sidebar */}
              <aside className="jw-card jw-desktop-filter-card">
                <h2 className="jw-section-title" style={{ marginBottom: 14 }}>Filter</h2>
                {FilterPanelContent}
              </aside>

              {/* Cards Grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
                {loading ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
                    <div className="jw-skeleton" style={{ height: 210 }} />
                    <div className="jw-skeleton" style={{ height: 210 }} />
                  </div>
                ) : loadError ? (
                  <div className="jw-alert error">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertCircle size={16} /> {loadError}
                    </span>
                  </div>
                ) : filteredPsychologists.length === 0 ? (
                  <div className="jw-empty-card">
                    <div className="jw-empty-illustration">
                      <Users size={26} />
                    </div>
                    <h2 className="jw-display" style={{ fontSize: 18 }}>
                      {psychologists.length === 0 ? 'Belum ada psikolog terdaftar' : 'Tidak ada psikolog yang cocok'}
                    </h2>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Coba ubah kata kunci atau reset filter pencarianmu.
                    </p>
                    <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={resetFilters}>
                      Reset filter
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
                      {filteredPsychologists.map((p, idx) => (
                        <article
                          key={p.id}
                          className="jw-card"
                          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                              {p.avatar ? (
                                <img src={p.avatar} alt={p.name} className="jw-avatar" style={{ width: 56, height: 56 }} />
                              ) : (
                                <span
                                  className={`jw-avatar ${idx % 2 === 1 ? 'warm' : ''}`}
                                  style={{ width: 56, height: 56, fontSize: 20 }}
                                >
                                  {initialOf(p.name)}
                                </span>
                              )}
                              <div style={{ minWidth: 0 }}>
                                <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{p.name}</h3>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                                  {p.tags.slice(0, 2).join(' · ') || 'Psikolog Klinis'}
                                </p>
                                {(p.city || p.address) && (
                                  <p style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: 'var(--text-light)', marginTop: 4 }}>
                                    <MapPin size={12} /> {p.city || p.address}
                                  </p>
                                )}
                              </div>
                            </div>

                            {p.isVerified && <span className="jw-badge sage">Terverifikasi</span>}
                          </div>

                          <div style={{ height: 1, background: 'var(--border-color)' }} />

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                color: p.availableToday ? 'var(--primary)' : 'var(--text-muted)',
                              }}
                            >
                              <Clock size={14} color="#4F7259" />
                              <span>
                                {p.availableToday
                                  ? `Tersedia hari ini (${p.slots[0]})`
                                  : p.jadwal.length
                                    ? `Praktik ${scheduleDays(p.jadwal)}`
                                    : p.availableNext}
                              </span>
                            </span>
                            <span className="jw-badge sage">
                              {p.address ? 'Online · Tatap muka' : 'Online'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                            <div>
                              <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--text-main)' }}>
                                {p.tarif > 0 ? formatRupiah(p.tarif) : 'Gratis'}
                              </div>
                              {p.tarif > 0 && (
                                <div style={{ fontSize: 11, color: 'var(--text-light)' }}>/ sesi 60 menit</div>
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: 8 }}>
                              <button
                                type="button"
                                className="jw-btn-secondary jw-btn-sm"
                                onClick={() => navigate(`/psikolog/${p.id}`, { state: { psychologist: p } })}
                              >
                                Lihat profil
                              </button>
                              <button
                                type="button"
                                className="jw-btn-primary jw-btn-sm"
                                onClick={() => setBookingPsikolog(p)}
                              >
                                Pilih jadwal
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>

                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      Menampilkan {filteredPsychologists.length} dari {psychologists.length} psikolog terverifikasi
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Filter Sheet */}
      <BottomSheetModal
        isOpen={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter psikolog"
        subtitle="Sesuaikan pencarian dengan kenyamananmu."
        maxWidth={460}
      >
        {FilterPanelContent}
        <button
          type="button"
          className="jw-btn-primary"
          style={{ width: '100%', marginTop: 18 }}
          onClick={() => setFilterSheetOpen(false)}
        >
          Terapkan filter
        </button>
      </BottomSheetModal>

      {bookingPsikolog && (
        <BookingModal
          psychologist={bookingPsikolog}
          onClose={() => setBookingPsikolog(null)}
        />
      )}

      <style>{`
        .jw-psikolog-layout {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        .jw-desktop-filter-card {
          display: none;
        }
        @media (min-width: 1024px) {
          .jw-mobile-filter-btn,
          .jw-mobile-chips {
            display: none !important;
          }
          .jw-psikolog-layout {
            grid-template-columns: 260px minmax(0, 1fr);
            gap: 20px;
            align-items: start;
          }
          .jw-desktop-filter-card {
            display: block;
          }
        }
      `}</style>
    </div>
  );
}
