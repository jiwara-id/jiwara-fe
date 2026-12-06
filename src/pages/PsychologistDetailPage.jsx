import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Check,
  Share2,
  ShieldCheck,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import BookingModal from '../components/psikolog/BookingModal';
import { DAY_NAMES, formatTime, listPublishedPsychologists } from '../service/psychologistService';
import { BIAYA_LAYANAN, formatRupiah } from '../service/paymentService';
import { useToast } from '../context/ToastContext';

const initialOf = (name = '') => {
  const clean = name.replace(/^(dr\.|drs\.)\s*/i, '').trim();
  return (clean[0] || name.trim()[0] || 'P').toUpperCase();
};

export default function PsychologistDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialFromState =
    location.state?.psychologist && String(location.state.psychologist.id) === String(id)
      ? location.state.psychologist
      : null;

  const [psychologist, setPsychologist] = useState(initialFromState);
  const [loading, setLoading] = useState(!initialFromState);
  const [tab, setTab] = useState('tentang'); // tentang | jadwal | legalitas
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    if (psychologist && String(psychologist.id) === String(id)) return undefined;
    let cancelled = false;
    listPublishedPsychologists()
      .then((rows) => {
        if (cancelled) return;
        const found = rows.find((r) => String(r.id) === String(id));
        setPsychologist(found || null);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, psychologist]);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Tautan profil psikolog disalin.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Profil Psikolog"
        subtitle={psychologist ? `Cari Psikolog / ${psychologist.name}` : 'Detail pendamping'}
        backTo="/psikolog"
        rightAction={
          <button
            type="button"
            className="jw-icon-btn"
            onClick={handleShare}
            aria-label="Bagikan profil"
          >
            <Share2 size={17} />
          </button>
        }
      />

      <main className="jw-content no-bottom-nav" style={{ paddingBottom: 100 }}>
        {loading ? (
          <div className="jw-skeleton" style={{ height: 340 }} />
        ) : !psychologist ? (
          <div className="jw-empty-card">
            <AlertCircle size={28} color="#C4704F" />
            <h2 className="jw-display" style={{ fontSize: 18 }}>Profil psikolog tidak ditemukan</h2>
            <button type="button" className="jw-btn-primary jw-btn-sm" onClick={() => navigate('/psikolog')}>
              Kembali ke daftar psikolog
            </button>
          </div>
        ) : (
          <div className="jw-ps-detail-grid">
            {/* Left Identity Card */}
            <aside className="jw-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  height: 112,
                  background: 'var(--primary)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    right: -20,
                    top: -20,
                    width: 130,
                    height: 130,
                    borderRadius: '9999px',
                    background: 'var(--primary-mid)',
                    opacity: 0.45,
                  }}
                />
              </div>

              <div style={{ padding: '0 22px 22px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: -42, position: 'relative', zIndex: 1 }}>
                  {psychologist.avatar ? (
                    <img
                      src={psychologist.avatar}
                      alt={psychologist.name}
                      className="jw-avatar"
                      style={{ width: 84, height: 84, border: '3px solid #FFFFFF' }}
                    />
                  ) : (
                    <span
                      className="jw-avatar"
                      style={{ width: 84, height: 84, fontSize: 30, border: '3px solid #FFFFFF' }}
                    >
                      {initialOf(psychologist.name)}
                    </span>
                  )}

                  {psychologist.isVerified && (
                    <span className="jw-badge sage" style={{ marginBottom: 6 }}>
                      <ShieldCheck size={12} /> Terverifikasi
                    </span>
                  )}
                </div>

                <h2 className="jw-display" style={{ fontSize: 22, marginTop: 14 }}>
                  {psychologist.name}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                  Psikolog Klinis{psychologist.tags?.length ? ` · ${psychologist.tags.slice(0, 2).join(' & ')}` : ''}
                </p>

                {(psychologist.address || psychologist.city) && (
                  <p style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8 }}>
                    <MapPin size={14} color="#4F7259" />
                    <span>{[psychologist.address, psychologist.city].filter(Boolean).join(', ')}</span>
                  </p>
                )}

                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 16,
                    paddingBottom: 16,
                    borderTop: '1px solid var(--border-color)',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    textAlign: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--primary)' }}>
                      {psychologist.jadwal.length} hari
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Jadwal aktif</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--primary)' }}>60 mnt</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Durasi sesi</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--primary)' }}>
                      {psychologist.address ? 'Hybrid' : 'Online'}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Mode sesi</div>
                  </div>
                </div>

                {psychologist.tags?.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Spesialisasi</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {psychologist.tags.map((tag) => (
                        <span key={tag} className="jw-chip-soft">{tag}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)' }}>
                    {psychologist.tarif > 0 ? formatRupiah(psychologist.tarif) : 'Gratis'}
                  </div>
                  {psychologist.tarif > 0 && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                      / sesi 60 menit (+ biaya layanan {formatRupiah(BIAYA_LAYANAN)})
                    </div>
                  )}

                  <button
                    type="button"
                    className="jw-btn-primary jw-desktop-cta"
                    style={{ width: '100%', marginTop: 14 }}
                    onClick={() => setBookingOpen(true)}
                  >
                    <Calendar size={16} />
                    <span>Pilih jadwal</span>
                  </button>
                  <p style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 10, textAlign: 'center' }}>
                    100% rahasia · dilindungi kode etik psikologi
                  </p>
                </div>
              </div>
            </aside>

            {/* Right Main Content Card */}
            <section className="jw-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  padding: '12px 18px',
                  borderBottom: '1px solid var(--border-color)',
                }}
              >
                {[
                  { id: 'tentang', label: 'Tentang' },
                  { id: 'jadwal', label: 'Jadwal' },
                  { id: 'legalitas', label: 'Legalitas' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 700,
                      background: tab === t.id ? 'var(--primary-light)' : 'transparent',
                      color: tab === t.id ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 20 }}>
                {tab === 'tentang' && (
                  <>
                    <div>
                      <h3 className="jw-section-title">Pendekatan terapi</h3>
                      <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.65 }}>
                        {psychologist.bio ||
                          'Sesi dimulai dengan ruang untuk bercerita tanpa tekanan. Kita akan memetakan pola pikir, mencoba latihan praktis, dan menyusun langkah kecil yang bisa kamu bawa pulang.'}
                      </p>
                    </div>

                    <div>
                      <h3 className="jw-section-title" style={{ marginBottom: 10 }}>Yang bisa kamu harapkan</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {[
                          'Didengarkan dengan hangat tanpa penghakiman',
                          'Latihan napas & grounding saat cemas datang',
                          'Rencana langkah kecil yang realistis tiap minggu',
                        ].map((item) => (
                          <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-muted)' }}>
                            <span
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 9999,
                                background: 'var(--primary-light)',
                                color: 'var(--primary)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Check size={13} />
                            </span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {(tab === 'tentang' || tab === 'jadwal') && (
                  <div>
                    <h3 className="jw-section-title" style={{ marginBottom: 12 }}>Jadwal praktik</h3>
                    {psychologist.jadwal.length === 0 ? (
                      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        Psikolog ini belum membuka jadwal praktik.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                        {psychologist.jadwal.map((s) => (
                          <button
                            key={s.id_schedule}
                            type="button"
                            onClick={() => setBookingOpen(true)}
                            className="jw-card-sm"
                            style={{ textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                          >
                            <div>
                              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                                {DAY_NAMES[s.hari - 1]}
                              </div>
                              <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--primary)', marginTop: 2 }}>
                                {formatTime(s.jam_mulai)} – {formatTime(s.jam_selesai)}
                              </div>
                            </div>
                            <span className="jw-badge sage">Pilih</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'legalitas' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <h3 className="jw-section-title">Legalitas &amp; Lisensi</h3>
                    <div className="jw-card-sm" style={{ background: 'var(--bg-page)' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Nomor HIMPSI</div>
                      <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>
                        {psychologist.nomorHimpsi || 'Terverifikasi oleh admin Jiwara'}
                      </div>
                    </div>
                    <div className="jw-card-sm" style={{ background: 'var(--bg-page)' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Nomor SIPP</div>
                      <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>
                        {psychologist.nomorSipp || 'Terverifikasi oleh admin Jiwara'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom CTA Bar */}
      {psychologist && (
        <div className="jw-ps-mobile-cta">
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
              {psychologist.tarif > 0 ? formatRupiah(psychologist.tarif) : 'Gratis'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-light)' }}>/ sesi 60 menit</div>
          </div>
          <button
            type="button"
            className="jw-btn-primary"
            style={{ minWidth: 168 }}
            onClick={() => setBookingOpen(true)}
          >
            Pilih jadwal
          </button>
        </div>
      )}

      {bookingOpen && psychologist && (
        <BookingModal psychologist={psychologist} onClose={() => setBookingOpen(false)} />
      )}

      <style>{`
        .jw-ps-detail-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        .jw-ps-mobile-cta {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 40;
          background: var(--bg-card);
          border-top: 1px solid var(--border-color);
          padding: 12px 20px calc(12px + env(safe-area-inset-bottom, 0px));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }
        .jw-desktop-cta {
          display: none;
        }
        @media (min-width: 1024px) {
          .jw-ps-detail-grid {
            grid-template-columns: 360px minmax(0, 1fr);
            gap: 20px;
            align-items: start;
          }
          .jw-ps-mobile-cta {
            display: none;
          }
          .jw-desktop-cta {
            display: inline-flex;
          }
        }
      `}</style>
    </div>
  );
}
