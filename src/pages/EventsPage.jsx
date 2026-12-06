import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  AlertCircle,
  CalendarX,
  CalendarPlus,
  ShieldCheck,
  Clock,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import EventCard from '../components/events/EventCard';
import EventDetailModal from '../components/events/EventDetailModal';
import EventProposalModal from '../components/events/EventProposalModal';
import {
  PROPOSAL_STATUS,
  formatEventDay,
  formatEventTime,
  formatPrice,
  getMyEventProposal,
  isFree,
  listMyEventProposals,
  listMyRegistrations,
  listUpcomingEvents,
} from '../service/eventService';

const CHIPS = ['Semua', 'Gratis', 'Berbayar', 'Online', 'Tatap Muka'];
const PROPOSAL_FILTERS = ['Semua', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELLED'];

const matchesChip = (evt, chip) => {
  if (chip === 'Gratis') return isFree(evt);
  if (chip === 'Berbayar') return !isFree(evt);
  if (chip === 'Online') return evt.type === 'ONLINE';
  if (chip === 'Tatap Muka') return evt.type === 'OFFLINE';
  return true;
};

const sorters = {
  terdekat: (a, b) => new Date(a.tanggal_mulai) - new Date(b.tanggal_mulai),
  populer: (a, b) => b.jumlah_peserta - a.jumlah_peserta,
  gratis: (a, b) => Number(a.harga) - Number(b.harga) || new Date(a.tanggal_mulai) - new Date(b.tanggal_mulai),
};

export default function EventsPage({ user }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const deepProposalId = searchParams.get('proposal');
  const tab = ['upcoming', 'registered', 'proposals'].includes(urlTab) ? urlTab : 'upcoming';

  const [upcoming, setUpcoming] = useState([]);
  const [registered, setRegistered] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [proposalFilter, setProposalFilter] = useState('Semua');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState('Semua');
  const [sort, setSort] = useState('terdekat');
  const [now, setNow] = useState(() => Date.now());
  const [detailEvent, setDetailEvent] = useState(null);
  const [proposalModal, setProposalModal] = useState(undefined); // undefined = closed, null = new, object = edit/view
  const [fetchedDeepProposal, setFetchedDeepProposal] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listUpcomingEvents(),
      listMyRegistrations(),
      listMyEventProposals({ limit: 50 }).catch(() => []),
    ])
      .then(([up, reg, props]) => {
        if (cancelled) return;
        setUpcoming(up);
        setRegistered(reg);
        setProposals(props);
        setNow(Date.now());
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // Ambil proposal spesifik dari API bila belum ada di list lokal (mis. klik notifikasi)
  useEffect(() => {
    if (!deepProposalId) return undefined;
    if (proposals.some((p) => String(p.id_proposal) === String(deepProposalId))) return undefined;
    let cancelled = false;
    getMyEventProposal(deepProposalId)
      .then((found) => {
        if (!cancelled && found) setFetchedDeepProposal(found);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [deepProposalId, proposals]);

  const deepLinkedProposal = useMemo(() => {
    if (!deepProposalId) return null;
    return (
      proposals.find((p) => String(p.id_proposal) === String(deepProposalId)) ||
      (fetchedDeepProposal && String(fetchedDeepProposal.id_proposal) === String(deepProposalId)
        ? fetchedDeepProposal
        : null)
    );
  }, [deepProposalId, proposals, fetchedDeepProposal]);

  const activeProposalModal = proposalModal !== undefined ? proposalModal : deepLinkedProposal || undefined;

  const switchTab = (next) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', next);
    nextParams.delete('proposal');
    setSearchParams(nextParams, { replace: true });
  };

  const closeProposalModal = () => {
    setProposalModal(undefined);
    setFetchedDeepProposal(null);
    if (deepProposalId) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('proposal');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const applyProposalUpdate = (saved) => {
    setProposals((prev) =>
      prev.some((p) => p.id_proposal === saved.id_proposal)
        ? prev.map((p) => (p.id_proposal === saved.id_proposal ? saved : p))
        : [saved, ...prev]
    );
  };

  const applyUpdate = (updated) => {
    const replace = (list) => list.map((e) => (e.id_event === updated.id_event ? updated : e));
    setUpcoming(replace);
    setRegistered((prev) =>
      prev.some((e) => e.id_event === updated.id_event) ? replace(prev) : [updated, ...prev]
    );
    setDetailEvent((d) => (d?.id_event === updated.id_event ? updated : d));
  };

  const activeRegistrations = registered.filter((e) =>
    ['REGISTERED', 'ATTENDED'].includes(e.status_pendaftaran_saya)
  );

  const source = tab === 'upcoming' ? upcoming : registered;
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = source.filter((evt) => {
      if (!matchesChip(evt, chip)) return false;
      if (!q) return true;
      return [evt.judul, evt.deskripsi, evt.penyelenggara?.nama, evt.lokasi]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    return tab === 'upcoming' ? [...rows].sort(sorters[sort]) : rows;
  }, [source, search, chip, sort, tab]);

  const visibleProposals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proposals.filter((p) => {
      if (proposalFilter !== 'Semua' && p.status !== proposalFilter) return false;
      if (!q) return true;
      return [p.judul, p.penyelenggara, p.deskripsi, p.lokasi].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [proposals, proposalFilter, search]);

  const featured = useMemo(
    () => [...upcoming].sort(sorters.terdekat).find((e) => e.pendaftaran_dibuka) || null,
    [upcoming]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Events & Workshop"
        subtitle="Ruang belajar dan bertemu, tanpa tekanan."
        rightAction={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="jw-btn-primary jw-btn-sm"
              onClick={() => setProposalModal(null)}
            >
              <CalendarPlus size={15} />
              <span>Ajukan Event</span>
            </button>
            {tab === 'upcoming' && (
              <select
                className="jw-select"
                style={{ width: 'auto', minHeight: 38, background: 'var(--bg-card)', fontSize: 12.5 }}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Urutkan event"
              >
                <option value="terdekat">Jadwal terdekat</option>
                <option value="populer">Paling diminati</option>
                <option value="gratis">Gratis dulu</option>
              </select>
            )}
          </div>
        }
      />

      <main className="jw-content">
        <div className="jw-two-col">
          {/* Main Column */}
          <div className="jw-main-col">
            {/* Featured Terracotta Hero */}
            {featured && tab === 'upcoming' && (
              <section
                style={{
                  background: 'var(--accent)',
                  color: '#FFFFFF',
                  borderRadius: 24,
                  padding: 24,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    right: -24,
                    top: -24,
                    width: 120,
                    height: 120,
                    borderRadius: '9999px',
                    background: 'var(--accent-hover)',
                    opacity: 0.7,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    right: 40,
                    bottom: -40,
                    width: 110,
                    height: 110,
                    borderRadius: '9999px',
                    background: 'var(--accent-soft)',
                    opacity: 0.25,
                  }}
                />

                <div style={{ position: 'relative', zIndex: 1 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: 'var(--accent-hover)',
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      letterSpacing: '0.07em',
                    }}
                  >
                    PILIHAN MINGGU INI
                  </span>

                  <h2 className="jw-display" style={{ fontSize: 24, color: '#FFFFFF', marginTop: 12, lineHeight: 1.25 }}>
                    {featured.judul}
                  </h2>

                  <p style={{ fontSize: 12.5, color: 'var(--accent-soft)', marginTop: 8 }}>
                    {featured.type === 'ONLINE' ? 'Webinar' : 'Workshop'} ·{' '}
                    {new Date(featured.tanggal_mulai).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' })} ·{' '}
                    {formatEventTime(featured.tanggal_mulai, featured.tanggal_selesai)}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="jw-btn-secondary jw-btn-sm"
                      style={{ background: '#FAF6EF', borderColor: 'transparent', color: 'var(--accent)' }}
                      onClick={() => setDetailEvent(featured)}
                    >
                      {featured.status_pendaftaran_saya === 'REGISTERED'
                        ? 'Lihat tiket'
                        : isFree(featured)
                          ? 'Daftar gratis'
                          : `Daftar · ${formatPrice(featured.harga)}`}
                    </button>

                    {featured.sisa_kursi !== null && (
                      <span style={{ fontSize: 12, color: 'var(--accent-soft)' }}>
                        Tersisa {featured.sisa_kursi} kursi
                      </span>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Tabs */}
            <div className="jw-tabs">
              <button
                type="button"
                className={`jw-tab-btn ${tab === 'upcoming' ? 'active' : ''}`}
                onClick={() => switchTab('upcoming')}
              >
                Semua event ({upcoming.length})
              </button>
              <button
                type="button"
                className={`jw-tab-btn ${tab === 'registered' ? 'active' : ''}`}
                onClick={() => switchTab('registered')}
              >
                Terdaftar saya ({activeRegistrations.length})
              </button>
              <button
                type="button"
                className={`jw-tab-btn ${tab === 'proposals' ? 'active' : ''}`}
                onClick={() => switchTab('proposals')}
              >
                Pengajuan saya ({proposals.length})
              </button>
            </div>

            {/* Search & Chips */}
            <div className="jw-search-bar">
              <Search size={17} color="#8A968E" />
              <input
                type="text"
                placeholder={tab === 'proposals' ? 'Cari pengajuan event…' : 'Cari judul, penyelenggara, atau lokasi…'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Hapus pencarian">
                  <X size={15} color="#8A968E" />
                </button>
              )}
            </div>

            {tab === 'proposals' ? (
              <div className="jw-chips-scroll">
                {PROPOSAL_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`jw-chip ${proposalFilter === st ? 'active' : ''}`}
                    onClick={() => setProposalFilter(st)}
                  >
                    {st === 'Semua' ? 'Semua' : PROPOSAL_STATUS[st]?.label || st}
                  </button>
                ))}
              </div>
            ) : (
              <div className="jw-chips-scroll">
                {CHIPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`jw-chip ${chip === c ? 'active' : ''}`}
                    onClick={() => setChip(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div className="jw-alert error">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {error}
                </span>
              </div>
            )}

            {loading ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                <div className="jw-skeleton" style={{ height: 170 }} />
                <div className="jw-skeleton" style={{ height: 170 }} />
              </div>
            ) : tab === 'proposals' ? (
              visibleProposals.length === 0 ? (
                <div className="jw-empty-card">
                  <div className="jw-empty-illustration">
                    <CalendarPlus size={26} />
                  </div>
                  <h2 className="jw-display" style={{ fontSize: 18 }}>
                    {proposalFilter === 'Semua' ? 'Belum ada pengajuan event' : 'Tidak ada pengajuan dengan status ini'}
                  </h2>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    Punya ide webinar atau workshop untuk komunitas Jiwara? Ajukan langsung lewat sistem.
                  </p>
                  <button type="button" className="jw-btn-primary jw-btn-sm" onClick={() => setProposalModal(null)}>
                    <CalendarPlus size={15} />
                    <span>Ajukan Event Pertama</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {visibleProposals.map((p) => {
                    const meta = PROPOSAL_STATUS[p.status] || PROPOSAL_STATUS.DRAFT;
                    return (
                      <article
                        key={p.id_proposal}
                        className="jw-card"
                        style={{ display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer' }}
                        onClick={() => setProposalModal(p)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                              <span className={`jw-badge ${meta.cls}`}>{meta.label}</span>
                              <span className="jw-badge cream">{p.type === 'ONLINE' ? 'Online' : 'Tatap muka'}</span>
                            </div>
                            <h3 className="jw-display" style={{ fontSize: 17 }}>{p.judul}</h3>
                            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                              {formatEventDay(p.tanggal_mulai)} · {formatEventTime(p.tanggal_mulai, p.tanggal_selesai)} · {formatPrice(p.harga)}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="jw-btn-secondary jw-btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProposalModal(p);
                            }}
                          >
                            <span>{['DRAFT', 'REJECTED'].includes(p.status) ? 'Edit / Kirim' : 'Lihat detail'}</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>

                        {p.status === 'REJECTED' && p.catatan_admin && (
                          <div className="jw-alert error" style={{ fontSize: 12.5 }}>
                            <span><strong>Catatan admin:</strong> {p.catatan_admin}</span>
                          </div>
                        )}

                        {p.status === 'APPROVED' && (
                          <div className="jw-alert success" style={{ fontSize: 12.5 }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <CheckCircle2 size={15} />
                              Disetujui! Event sedang disiapkan admin sebelum dipublikasikan ke daftar publik.
                            </span>
                          </div>
                        )}

                        {p.status === 'SUBMITTED' && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                            <Clock size={13} /> Menunggu peninjauan admin Jiwara
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )
            ) : visible.length === 0 ? (
              <div className="jw-empty-card">
                <div className="jw-empty-illustration">
                  <CalendarX size={26} />
                </div>
                <h2 className="jw-display" style={{ fontSize: 18 }}>
                  {search || chip !== 'Semua' ? 'Tidak ada event yang cocok' : 'Belum ada event'}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {tab === 'upcoming'
                    ? 'Nantikan kelas dan workshop berikutnya dari Jiwara.'
                    : 'Kamu belum mendaftar di event apa pun.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                {visible.map((evt, idx) => (
                  <EventCard
                    key={evt.id_event}
                    event={evt}
                    onOpen={setDetailEvent}
                    warm={idx % 2 === 1}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right Rail */}
          <aside className="jw-rail-col">
            {upcoming.length > 0 && (
              <div className="jw-card">
                <h2 className="jw-section-title" style={{ marginBottom: 12 }}>Agenda mendatang</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {upcoming.slice(0, 3).map((evt) => {
                    const d = new Date(evt.tanggal_mulai);
                    return (
                      <button
                        key={evt.id_event}
                        type="button"
                        onClick={() => setDetailEvent(evt)}
                        style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}
                      >
                        <div className="jw-date-box" style={{ width: 42, minWidth: 42, height: 48, borderRadius: 10 }}>
                          <span style={{ fontSize: 14, fontWeight: 800 }}>
                            {d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit' })}
                          </span>
                          <span style={{ fontSize: 9, fontWeight: 700 }}>
                            {d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', month: 'short' }).toUpperCase()}
                          </span>
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {evt.judul}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                            {formatEventTime(evt.tanggal_mulai, evt.tanggal_selesai)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="jw-card">
              <h2 className="jw-section-title">Kolaborasi bersama Jiwara</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                Punya ide workshop atau webinar yang menguatkan? Ajukan proposal event langsung dari aplikasi dan pantau statusnya.
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                <button
                  type="button"
                  className="jw-btn-primary jw-btn-sm"
                  onClick={() => setProposalModal(null)}
                >
                  <CalendarPlus size={14} />
                  <span>Ajukan Event</span>
                </button>
                <button
                  type="button"
                  className="jw-btn-secondary jw-btn-sm"
                  onClick={() => switchTab('proposals')}
                >
                  <span>Pengajuan saya ({proposals.length})</span>
                </button>
              </div>
            </div>

            <div className="jw-card-sage">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, color: 'var(--primary)' }}>
                <ShieldCheck size={18} />
                <span>Ruang aman untuk semua</span>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                Event difasilitasi psikolog berlisensi. Kamu bisa ikut tanpa menyalakan kamera.
              </p>
            </div>
          </aside>
        </div>
      </main>

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          user={user}
          now={now}
          onClose={() => setDetailEvent(null)}
          onChange={applyUpdate}
        />
      )}

      {activeProposalModal !== undefined && (
        <EventProposalModal
          proposal={activeProposalModal}
          user={user}
          onClose={closeProposalModal}
          onSaved={(saved) => {
            applyProposalUpdate(saved);
            switchTab('proposals');
          }}
        />
      )}
    </div>
  );
}
