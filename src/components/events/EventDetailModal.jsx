import { useState } from 'react';
import {
  CheckCircle2,
  Calendar,
  Clock,
  Video,
  MapPin,
  Users,
  ExternalLink,
  AlertCircle,
  Check,
} from 'lucide-react';
import {
  cancelRegistration,
  formatDuration,
  formatEventDay,
  formatEventShort,
  formatEventTime,
  formatPrice,
  getEvent,
  isFree,
  registerEvent,
} from '../../service/eventService';
import PaymentPanel from '../payment/PaymentPanel';
import BottomSheetModal from '../common/BottomSheetModal';
import { useToast } from '../../context/ToastContext';

const isHttp = (url) => /^https?:\/\//i.test(url || '');

export default function EventDetailModal({ event, user, now, onClose, onChange }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [justRegistered, setJustRegistered] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [paying, setPaying] = useState(false);

  const paidEvent = !isFree(event);
  const registered = ['REGISTERED', 'ATTENDED'].includes(event.status_pendaftaran_saya);
  const started = new Date(event.tanggal_mulai).getTime() <= now;
  const deadline = event.batas_pendaftaran || event.tanggal_mulai;

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const updated = await fn();
      onChange(updated);
      return updated;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (paidEvent) {
      setError('');
      setPaying(true);
      return;
    }
    const updated = await run(() => registerEvent(event.id_event));
    if (updated) {
      setJustRegistered(true);
      showToast('Berhasil terdaftar di event ini.');
    }
  };

  const handlePaid = async () => {
    const updated = await run(() => getEvent(event.id_event));
    setPaying(false);
    if (updated) {
      setJustRegistered(true);
      showToast('Pembayaran berhasil, tiketmu aktif.');
    }
  };

  const handleCancel = async () => {
    const updated = await run(() => cancelRegistration(event.id_event));
    if (updated) {
      setConfirmCancel(false);
      showToast('Pendaftaran dibatalkan.');
    }
  };

  return (
    <BottomSheetModal
      isOpen={Boolean(event)}
      onClose={onClose}
      title={paying ? 'Pembayaran tiket' : event.judul}
      subtitle={event.penyelenggara?.nama ? `oleh ${event.penyelenggara.nama}` : 'Event & Workshop Jiwara'}
      maxWidth={680}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Terracotta Cover Banner */}
        {!paying && (
          <div
            style={{
              background: 'var(--accent)',
              color: '#FFFFFF',
              borderRadius: 20,
              padding: 20,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                background: 'var(--accent-hover)',
                fontSize: 10.5,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 9999,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {event.type === 'ONLINE' ? 'WEBINAR · ONLINE' : 'WORKSHOP · TATAP MUKA'}
            </span>
            <h3 className="jw-display" style={{ fontSize: 20, color: '#FFFFFF', marginTop: 10 }}>
              {event.judul}
            </h3>
            <p style={{ fontSize: 12.5, color: 'var(--accent-soft)', marginTop: 6 }}>
              {formatEventDay(event.tanggal_mulai)} · {formatEventTime(event.tanggal_mulai, event.tanggal_selesai)}
            </p>
          </div>
        )}

        {justRegistered && (
          <div className="jw-alert success">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} />
              <span>
                {paidEvent ? 'Pembayaran berhasil, kamu terdaftar!' : 'Pendaftaran berhasil! Detail akses tersedia di bawah.'}
              </span>
            </span>
          </div>
        )}

        {paying ? (
          <>
            <PaymentPanel
              target={{ jenis: 'EVENT', id_event: event.id_event }}
              itemLabel="Harga tiket"
              onPaid={handlePaid}
            />
            <button
              type="button"
              className="jw-btn-ghost jw-btn-sm"
              onClick={() => setPaying(false)}
            >
              Kembali ke detail event
            </button>
          </>
        ) : (
          <>
            {/* Meta Box */}
            <div
              style={{
                background: 'var(--bg-page)',
                border: '1px solid var(--border-color)',
                borderRadius: 16,
                padding: 14,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-light)' }}>Tanggal</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                  <Calendar size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                  {formatEventShort(event.tanggal_mulai)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-light)' }}>Durasi</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                  <Clock size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                  {formatDuration(event.tanggal_mulai, event.tanggal_selesai)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-light)' }}>Lokasi</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                  {event.type === 'ONLINE' ? (
                    <><Video size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} /> Online</>
                  ) : (
                    <><MapPin size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} /> {event.lokasi || 'Tatap muka'}</>
                  )}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-light)' }}>Peserta</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                  <Users size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                  {event.kapasitas ? `${event.jumlah_peserta}/${event.kapasitas}` : `${event.jumlah_peserta} terdaftar`}
                </div>
              </div>
            </div>

            {event.deskripsi && (
              <div>
                <h4 className="jw-section-title">Tentang event</h4>
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.6 }}>
                  {event.deskripsi}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                'Difasilitasi praktisi & psikolog berpengalaman',
                'Ruang aman, tidak wajib menyalakan kamera',
              ].map((item) => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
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
                    }}
                  >
                    <Check size={12} />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {registered && (
              <div className="jw-card-sage" style={{ padding: 14, borderRadius: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>Akses sesi kamu</div>
                {event.type === 'ONLINE' ? (
                  isHttp(event.link_meeting) ? (
                    <a
                      href={event.link_meeting}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 6,
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--primary)',
                        textDecoration: 'underline',
                      }}
                    >
                      <Video size={14} /> Buka tautan meeting <ExternalLink size={12} />
                    </a>
                  ) : (
                    <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                      Tautan meeting akan dibagikan penyelenggara sebelum sesi dimulai.
                    </p>
                  )
                ) : (
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    <MapPin size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {event.lokasi}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="jw-alert error">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {error}
                </span>
              </div>
            )}

            {registered ? (
              event.status_pendaftaran_saya === 'REGISTERED' && !started && event.status === 'PUBLISHED' && (
                confirmCancel ? (
                  <div className="jw-alert warning" style={{ flexDirection: 'column' }}>
                    <span style={{ fontSize: 12.5 }}>
                      Batalkan pendaftaran? Kursimu akan diberikan ke peserta lain.
                      {paidEvent && ' Pembayaranmu akan dikembalikan (simulasi).'}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="jw-btn-danger-outline jw-btn-sm" onClick={handleCancel} disabled={busy}>
                        {busy ? 'Membatalkan…' : 'Ya, batalkan'}
                      </button>
                      <button type="button" className="jw-btn-ghost jw-btn-sm" onClick={() => setConfirmCancel(false)}>
                        Tidak
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="jw-btn-danger-outline" onClick={() => setConfirmCancel(true)}>
                    Batalkan pendaftaran
                  </button>
                )
              )
            ) : event.pendaftaran_dibuka ? (
              <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 6, borderTop: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>
                      {formatPrice(event.harga)}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                      {event.sisa_kursi !== null
                        ? `Tersisa ${event.sisa_kursi} kursi · tutup ${formatEventShort(deadline)}`
                        : `Ditutup ${formatEventShort(deadline)}`}
                    </div>
                  </div>
                  <button type="submit" className="jw-btn-primary" disabled={busy}>
                    {busy
                      ? 'Mendaftarkan…'
                      : paidEvent
                        ? `Daftar (${formatPrice(event.harga)})`
                        : 'Daftar sekarang'}
                  </button>
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                  Terdaftar atas nama <strong>{user?.name || 'Pengguna'}</strong> ({user?.email}).
                </p>
              </form>
            ) : (
              <div className="jw-alert info">
                <span>
                  {event.status === 'CANCELLED'
                    ? 'Event ini dibatalkan oleh penyelenggara.'
                    : event.sisa_kursi === 0
                      ? 'Kursi untuk event ini sudah penuh.'
                      : 'Pendaftaran untuk event ini sudah ditutup.'}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </BottomSheetModal>
  );
}
