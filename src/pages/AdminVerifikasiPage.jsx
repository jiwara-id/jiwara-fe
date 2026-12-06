import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ShieldX,
  FileText,
  MapPin,
  AlertCircle,
  RefreshCw,
  Inbox,
  Search,
  ArrowLeft,
  KeyRound,
  LogOut,
  Stethoscope,
  Tags,
  Flag,
  CalendarDays,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import JiwaraLogo from '../components/common/JiwaraLogo';
import BottomSheetModal from '../components/common/BottomSheetModal';
import CategoryAdmin from '../components/admin/CategoryAdmin';
import ReportAdmin from '../components/admin/ReportAdmin';
import EventAdmin from '../components/admin/EventAdmin';
import PaymentAdmin from '../components/admin/PaymentAdmin';
import '../styles/psikolog.css';
import '../styles/profil-psikolog.css';
import '../styles/admin-verifikasi.css';
import '../styles/payment.css';
import { splitSpecializations, safeExternalUrl } from '../service/psychologistService';
import {
  adminKeyStore,
  checkAdminKey,
  adminListPsychologists,
  verifyPsychologist,
} from '../service/adminService';
import { ApiError } from '../service/apiClient';
import { useToast } from '../context/ToastContext';

const SECTIONS = [
  {
    id: 'psikolog',
    label: 'Verifikasi Psikolog',
    icon: Stethoscope,
    title: 'Verifikasi Psikolog',
    description:
      'Tinjau dokumen, nomor HIMPSI/SIPP, dan portofolio sebelum menyetujui psikolog tampil di Jiwara.',
  },
  {
    id: 'events',
    label: 'Event & Proposal',
    icon: CalendarDays,
    title: 'Event & Proposal',
    description: 'Buat event dari proposal yang masuk, publikasikan, dan kelola peserta.',
  },
  {
    id: 'pembayaran',
    label: 'Pembayaran',
    icon: Wallet,
    title: 'Pembayaran',
    description: 'Pendapatan, komisi, dan status transaksi sesi konseling serta event.',
  },
  {
    id: 'laporan',
    label: 'Laporan Komunitas',
    icon: Flag,
    title: 'Laporan Komunitas',
    description: 'Tinjau konten yang dilaporkan pengguna agar Ruang Cerita tetap aman.',
  },
  {
    id: 'kategori',
    label: 'Topik Komunitas',
    icon: Tags,
    title: 'Topik Komunitas',
    description: 'Atur topik yang dapat dipilih pengguna saat menulis cerita.',
  },
];

const TABS = [
  { id: 'PENDING', label: 'Menunggu' },
  { id: 'VERIFIED', label: 'Terverifikasi' },
  { id: 'REJECTED', label: 'Ditolak' },
  { id: 'DRAFT', label: 'Draf' },
];

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const initialOf = (name = '') => {
  const clean = name.replace(/^(dr\.|drs\.)\s*/i, '').trim();
  return (clean[0] || name.trim()[0] || 'P').toUpperCase();
};

function RejectModal({ psychologist, onClose, onConfirm, busy }) {
  const [reason, setReason] = useState(psychologist.catatan_verifikasi || '');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Tuliskan alasan penolakan agar psikolog tahu apa yang perlu diperbaiki.');
      return;
    }
    onConfirm(reason);
  };

  return (
    <BottomSheetModal
      isOpen
      onClose={onClose}
      title="Tolak verifikasi"
      subtitle={psychologist.nama_profesional}
      maxWidth={480}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
            Alasan penolakan (ditampilkan ke psikolog)
          </label>
          <textarea
            className="jw-textarea"
            rows={4}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError('');
            }}
            placeholder="Contoh: Nomor SIPP belum sesuai. Mohon lampirkan dokumen SIPP aktif."
            maxLength={1000}
            autoFocus
          />
        </div>

        {error && (
          <div className="jw-alert error">
            <span>{error}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="jw-btn-secondary" style={{ flex: 1 }} onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="submit" className="jw-btn-crisis" style={{ flex: 1, minHeight: 46 }} disabled={busy || !reason.trim()}>
            <ShieldX size={16} />
            <span>{busy ? 'Menyimpan…' : 'Tolak'}</span>
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
}

function AccessGate({ onUnlock }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!key.trim()) return;
    setChecking(true);
    setError('');
    try {
      await checkAdminKey(key.trim());
      adminKeyStore.set(key.trim());
      onUnlock();
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', padding: 20 }}>
      <div style={{ maxWidth: 1120, width: '100%', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/dashboard" className="jw-btn-ghost" style={{ borderRadius: 9999 }}>
          <ArrowLeft size={16} />
          <span>Kembali ke aplikasi</span>
        </Link>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <JiwaraLogo size={34} variant="badge" />
          <span className="jw-display" style={{ fontSize: 20 }}>Jiwara</span>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <form className="jw-card" style={{ maxWidth: 420, width: '100%', padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }} onSubmit={handleSubmit}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
            }}
          >
            <KeyRound size={26} />
          </div>

          <div style={{ textAlign: 'center' }}>
            <span className="jw-badge clay">Panel Admin</span>
            <h1 className="jw-display" style={{ fontSize: 24, marginTop: 10 }}>Panel Admin Jiwara</h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
              Masukkan kode akses admin untuk mengelola verifikasi, event, laporan, dan pembayaran.
            </p>
          </div>

          <input
            type="password"
            className="jw-input"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setError('');
            }}
            placeholder="Kode akses admin"
            autoComplete="current-password"
            autoFocus
          />

          {error && (
            <div className="jw-alert error">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} /> {error}
              </span>
            </div>
          )}

          <button type="submit" className="jw-btn-primary" disabled={checking || !key.trim()}>
            <ShieldCheck size={17} />
            <span>{checking ? 'Memeriksa…' : 'Masuk Panel Admin'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminVerifikasiPage() {
  const { showToast } = useToast();
  const [unlocked, setUnlocked] = useState(() => Boolean(adminKeyStore.get()));
  const [psychologists, setPsychologists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [section, setSection] = useState('psikolog');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('jiwara_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('jiwara_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const lock = () => {
    adminKeyStore.clear();
    setUnlocked(false);
    setPsychologists([]);
    setRejectTarget(null);
  };

  const handleSectionError = useCallback((err) => {
    if (err instanceof ApiError && err.status === 401) {
      adminKeyStore.clear();
      setUnlocked(false);
      return true;
    }
    return false;
  }, []);

  const handleError = (err) => {
    if (err instanceof ApiError && err.status === 401) {
      lock();
      return;
    }
    setError(err.message);
  };

  useEffect(() => {
    if (!unlocked) return;
    let cancelled = false;
    adminListPsychologists()
      .then((rows) => {
        if (!cancelled) {
          setPsychologists(rows);
          setError('');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          adminKeyStore.clear();
          setUnlocked(false);
        } else {
          setError(err.message);
        }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [unlocked, reloadKey]);

  const counts = useMemo(() => {
    const c = { PENDING: 0, VERIFIED: 0, REJECTED: 0, DRAFT: 0 };
    psychologists.forEach((p) => {
      c[p.verification_status] = (c[p.verification_status] || 0) + 1;
    });
    return c;
  }, [psychologists]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return psychologists.filter((p) => {
      if (p.verification_status !== activeTab) return false;
      if (!q) return true;
      return [p.nama_profesional, p.kota, p.nomor_himpsi, p.nomor_sipp, p.spesialisasi]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [psychologists, activeTab, search]);

  const applyUpdate = (updated) => {
    setPsychologists((prev) =>
      prev.map((p) => (p.id_psychologist === updated.id_psychologist ? updated : p))
    );
  };

  const handleApprove = async (p) => {
    setBusyId(p.id_psychologist);
    setError('');
    try {
      applyUpdate(await verifyPsychologist(p.id_psychologist, 'VERIFIED'));
      showToast(`${p.nama_profesional} disetujui.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reason) => {
    const p = rejectTarget;
    setBusyId(p.id_psychologist);
    setError('');
    try {
      applyUpdate(await verifyPsychologist(p.id_psychologist, 'REJECTED', reason));
      showToast(`Verifikasi ${p.nama_profesional} ditolak.`);
      setRejectTarget(null);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  };

  if (!unlocked) {
    return (
      <AccessGate
        onUnlock={() => {
          setLoading(true);
          setUnlocked(true);
        }}
      />
    );
  }

  const currentSection = SECTIONS.find((s) => s.id === section) || SECTIONS[0];

  return (
    <div className={`jw-shell ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      {/* Admin Desktop Sidebar */}
      <aside className={`jw-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`} aria-label="Navigasi admin">
        <button
          type="button"
          className="jw-sidebar-toggle-btn"
          onClick={toggleSidebar}
          aria-expanded={!sidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
          title={sidebarCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>

        <div className="jw-sidebar-brand">
          <JiwaraLogo size={38} variant="badge" />
          <div className="jw-sidebar-brand-text">
            <span className="jw-sidebar-brand-title">Jiwara</span>
            <span className="jw-sidebar-brand-role role-admin">Panel Admin</span>
          </div>
        </div>

        <nav className="jw-sidebar-nav">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`jw-nav-item ${section === id ? 'active' : ''}`}
              onClick={() => setSection(id)}
              title={sidebarCollapsed ? label : undefined}
            >
              <Icon size={18} />
              <span className="jw-nav-label">{label}</span>
            </button>
          ))}

          <div className="jw-sidebar-divider" />

          <Link
            to="/dashboard"
            className="jw-nav-item"
            title={sidebarCollapsed ? 'Kembali ke aplikasi' : undefined}
          >
            <ArrowLeft size={18} />
            <span className="jw-nav-label">Kembali ke aplikasi</span>
          </Link>
        </nav>

        <div className="jw-sidebar-user">
          <span className="jw-avatar" style={{ width: 38, height: 38, fontSize: 14 }}>A</span>
          <div className="jw-sidebar-user-info">
            <span className="jw-sidebar-user-name">Admin Jiwara</span>
            <span className="jw-sidebar-user-meta">Panel moderasi</span>
          </div>
          <button
            type="button"
            className="jw-icon-btn ghost"
            onClick={lock}
            title="Kunci Panel"
            aria-label="Kunci Panel"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="jw-main-area">
        {/* Mobile Header */}
        <header className="jw-mobile-header scrolled">
          <div className="jw-mobile-header-left">
            <Link to="/dashboard" className="jw-back-btn" aria-label="Kembali">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h1 className="jw-display" style={{ fontSize: 20 }}>Admin · {currentSection.label}</h1>
              <p style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Panel moderasi Jiwara</p>
            </div>
          </div>
          <button type="button" className="jw-icon-btn" onClick={lock} aria-label="Kunci Panel" title="Kunci Panel">
            <LogOut size={17} />
          </button>
        </header>

        {/* Desktop Header */}
        <header className="jw-desktop-header">
          <div>
            <h1 className="jw-page-title">{currentSection.title}</h1>
            <p className="jw-page-sub">{currentSection.description}</p>
          </div>
          <button
            type="button"
            className="jw-icon-btn"
            onClick={() => {
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
            aria-label="Muat ulang"
            title="Muat ulang"
          >
            <RefreshCw size={17} />
          </button>
        </header>

        <main className="jw-content no-bottom-nav">
          {/* Mobile Section Chips */}
          <div className="jw-chips-scroll jw-admin-mobile-tabs" style={{ marginBottom: 16 }}>
            {SECTIONS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`jw-chip ${section === id ? 'active' : ''}`}
                onClick={() => setSection(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {section === 'events' && <EventAdmin onError={handleSectionError} />}
          {section === 'pembayaran' && <PaymentAdmin onError={handleSectionError} />}
          {section === 'kategori' && <CategoryAdmin onError={handleSectionError} />}
          {section === 'laporan' && <ReportAdmin onError={handleSectionError} />}

          {section === 'psikolog' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* KPI Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                <div className="jw-card-sm">
                  <div className="jw-display" style={{ fontSize: 26, color: 'var(--accent)' }}>{counts.PENDING}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Menunggu verifikasi</div>
                </div>
                <div className="jw-card-sm">
                  <div className="jw-display" style={{ fontSize: 26, color: 'var(--primary)' }}>{counts.VERIFIED}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Psikolog aktif</div>
                </div>
                <div className="jw-card-sm">
                  <div className="jw-display" style={{ fontSize: 26, color: 'var(--text-muted)' }}>{counts.REJECTED}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Ditolak</div>
                </div>
              </div>

              {/* Filter Tabs + Search */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div className="jw-tabs" style={{ minWidth: 300 }}>
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`jw-tab-btn ${activeTab === t.id ? 'active' : ''}`}
                      onClick={() => setActiveTab(t.id)}
                    >
                      {t.label} ({counts[t.id]})
                    </button>
                  ))}
                </div>

                <div className="jw-search-bar" style={{ flex: '1 1 240px', maxWidth: 360 }}>
                  <Search size={16} color="#8A968E" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, kota, SIPP…"
                  />
                </div>
              </div>

              {error && (
                <div className="jw-alert error">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertCircle size={16} /> {error}
                  </span>
                </div>
              )}

              {loading ? (
                <div className="jw-skeleton" style={{ height: 240 }} />
              ) : visible.length === 0 ? (
                <div className="jw-empty-card">
                  <div className="jw-empty-illustration">
                    <Inbox size={26} />
                  </div>
                  <h2 className="jw-display" style={{ fontSize: 18 }}>
                    {search
                      ? 'Tidak ada hasil yang cocok'
                      : {
                          PENDING: 'Tidak ada pengajuan menunggu',
                          VERIFIED: 'Belum ada psikolog terverifikasi',
                          REJECTED: 'Tidak ada pengajuan ditolak',
                          DRAFT: 'Tidak ada pengajuan berstatus draf',
                        }[activeTab]}
                  </h2>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {visible.map((p, idx) => {
                    const tags = splitSpecializations(p.spesialisasi);
                    const docUrl = safeExternalUrl(p.dokumen_verifikasi_url);
                    const busy = busyId === p.id_psychologist;

                    return (
                      <article
                        key={p.id_psychologist}
                        className="jw-card"
                        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span
                              className={`jw-avatar ${idx % 2 === 1 ? 'warm' : ''}`}
                              style={{ width: 46, height: 46, fontSize: 16 }}
                            >
                              {initialOf(p.nama_profesional)}
                            </span>
                            <div>
                              <h3 style={{ fontSize: 15, fontWeight: 700 }}>{p.nama_profesional}</h3>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                                {tags.slice(0, 2).join(' · ') || 'Psikolog'} · SIPP {p.nomor_sipp || '—'} · HIMPSI {p.nomor_himpsi || '—'}
                              </div>
                              {(p.alamat_praktik || p.kota) && (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: 'var(--text-light)', marginTop: 2 }}>
                                  <MapPin size={12} />
                                  {[p.alamat_praktik, p.kota].filter(Boolean).join(', ')}
                                </div>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className={`jw-badge ${p.verification_status === 'VERIFIED' ? 'green' : p.verification_status === 'REJECTED' ? 'red' : p.verification_status === 'DRAFT' ? 'cream' : 'clay'}`}>
                              {p.verification_status === 'VERIFIED'
                                ? 'Terverifikasi'
                                : p.verification_status === 'REJECTED'
                                  ? 'Ditolak'
                                  : p.verification_status === 'DRAFT'
                                    ? 'Draf'
                                    : 'Menunggu'}
                            </span>
                            <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                              {formatDate(p.verified_at || p.submitted_at || p.updated_at)}
                            </span>
                          </div>
                        </div>

                        {p.bio && (
                          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{p.bio}</p>
                        )}

                        {p.verification_status === 'REJECTED' && p.catatan_verifikasi && (
                          <div className="jw-alert error">
                            <span>Alasan ditolak: {p.catatan_verifikasi}</span>
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
                          <div>
                            {docUrl ? (
                              <a
                                href={docUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="jw-btn-secondary jw-btn-sm"
                              >
                                <FileText size={14} />
                                <span>Lihat dokumen</span>
                              </a>
                            ) : (
                              <span style={{ fontSize: 12, color: 'var(--text-light)' }}>Tidak ada tautan dokumen</span>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: 8 }}>
                            {(p.verification_status === 'PENDING' || p.verification_status === 'VERIFIED') && (
                              <button
                                type="button"
                                className="jw-btn-danger-outline jw-btn-sm"
                                onClick={() => setRejectTarget(p)}
                                disabled={busy}
                              >
                                <ShieldX size={14} />
                                <span>{p.verification_status === 'VERIFIED' ? 'Cabut' : 'Tolak'}</span>
                              </button>
                            )}
                            {(p.verification_status === 'PENDING' || p.verification_status === 'REJECTED') && (
                              <button
                                type="button"
                                className="jw-btn-primary jw-btn-sm"
                                onClick={() => handleApprove(p)}
                                disabled={busy}
                              >
                                <ShieldCheck size={14} />
                                <span>Setujui</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {rejectTarget && (
        <RejectModal
          psychologist={rejectTarget}
          busy={busyId === rejectTarget.id_psychologist}
          onClose={() => setRejectTarget(null)}
          onConfirm={handleReject}
        />
      )}

      <style>{`
        @media (min-width: 1024px) {
          .jw-admin-mobile-tabs {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
