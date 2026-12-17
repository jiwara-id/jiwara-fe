import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  X,
  Check,
  Search,
  Link2,
  CalendarX,
  RefreshCw,
  Wallet,
  Plus,
  PhoneCall,
  Sparkles,
  Volume2,
  Wifi,
  PenLine,
  Lock,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import BottomSheetModal from '../components/common/BottomSheetModal';
import { PaymentModal } from '../components/payment/PaymentPanel';
import {
  formatAppointmentRange,
  listMyAppointments,
  saveSessionNote,
  updateAppointment,
} from '../service/appointmentService';
import { PAYMENT_STATUS, formatRupiah } from '../service/paymentService';
import { useToast } from '../context/ToastContext';

const STATUS_META = {
  PENDING: { badge: 'clay', label: 'Menunggu' },
  CONFIRMED: { badge: 'sage', label: 'Terkonfirmasi' },
  COMPLETED: { badge: 'green', label: 'Selesai' },
  CANCELLED: { badge: 'red', label: 'Dibatalkan' },
};

const PREP_TIPS = [
  { icon: Volume2, title: 'Cari tempat tenang', desc: 'Sesi berlangsung 60 menit, usahakan tanpa gangguan.' },
  { icon: Wifi, title: 'Cek koneksi & mikrofon', desc: 'Gunakan earphone bila tersedia agar suara lebih jernih.' },
  { icon: PenLine, title: 'Tulis hal yang ingin dibahas', desc: 'Tidak perlu rapi, cukup jujur dengan apa yang kamu rasakan.' },
];

const initialOf = (name = '') => {
  const clean = name.replace(/^(dr\.|drs\.)\s*/i, '').trim();
  return (clean[0] || name.trim()[0] || 'P').toUpperCase();
};

function MiniAppointmentCalendar({ appointments }) {
  const [{ year, month, todayDay, monthTitle, offset, totalDays }] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const rawDay = new Date(y, m, 1).getDay();
    return {
      year: y,
      month: m,
      todayDay: now.getDate(),
      monthTitle: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      offset: (rawDay + 6) % 7,
      totalDays: new Date(y, m + 1, 0).getDate(),
    };
  });

  const markedDays = useMemo(() => {
    const set = new Set();
    appointments.forEach((a) => {
      if (a.status === 'CANCELLED') return;
      const d = new Date(a.tanggal_mulai);
      if (d.getFullYear() === year && d.getMonth() === month) set.add(d.getDate());
    });
    return set;
  }, [appointments, year, month]);

  return (
    <div className="jw-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2 className="jw-section-title" style={{ textTransform: 'capitalize' }}>{monthTitle}</h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center', marginBottom: 6 }}>
        {['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((d, i) => (
          <span key={i} style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-light)' }}>{d}</span>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {Array.from({ length: offset }).map((_, i) => (
          <div key={`e-${i}`} style={{ height: 32 }} />
        ))}
        {Array.from({ length: totalDays }).map((_, i) => {
          const day = i + 1;
          const isToday = day === todayDay;
          const hasSession = markedDays.has(day);
          return (
            <div
              key={day}
              style={{
                height: 32,
                borderRadius: 9,
                background: isToday ? 'var(--primary)' : 'var(--bg-page)',
                color: isToday ? '#FFFFFF' : 'var(--text-muted)',
                fontSize: 11.5,
                fontWeight: isToday || hasSession ? 700 : 500,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <span>{day}</span>
              {hasSession && (
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 9999,
                    background: isToday ? '#FFFFFF' : 'var(--accent)',
                    position: 'absolute',
                    bottom: 3,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      <p style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 12 }}>
        Titik terakota menandai jadwal sesi.
      </p>
    </div>
  );
}

function AppointmentCard({ apt, userId, now, busy, onUpdate, onPay, onNoteSaved }) {
  const navigate = useNavigate();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [editingLink, setEditingLink] = useState(false);
  const [linkValue, setLinkValue] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteValue, setNoteValue] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState('');

  const asClient = apt.id_user === userId;
  const counterpart = asClient
    ? { name: apt.psikolog?.nama_profesional || 'Psikolog', role: 'Psikolog Klinis' }
    : { name: apt.klien?.nama_lengkap || 'Klien', role: 'Klien' };
  const status = apt.perlu_bayar
    ? { badge: 'clay', label: asClient ? 'Menunggu bayar' : 'Menunggu bayar klien' }
    : STATUS_META[apt.status] || STATUS_META.PENDING;
  const payment = apt.pembayaran;
  const paymentBadge =
    payment && ['PAID', 'REFUNDED'].includes(payment.status) ? PAYMENT_STATUS[payment.status] : null;
  const isUpcoming = new Date(apt.tanggal_selesai).getTime() > now;
  const hasStarted = new Date(apt.tanggal_mulai).getTime() <= now;
  const isActive = apt.status === 'PENDING' || apt.status === 'CONFIRMED';

  const d = new Date(apt.tanggal_mulai);
  const dayNum = d.toLocaleDateString('id-ID', { day: '2-digit' });
  const monStr = d.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase();

  const submitLink = (e) => {
    e.preventDefault();
    if (!linkValue.trim()) return;
    onUpdate(apt, { lokasi: linkValue.trim() }).then((ok) => ok && setEditingLink(false));
  };

  const openNoteModal = () => {
    setNoteValue(apt.catatan_sesi?.catatan || '');
    setNoteError('');
    setNoteOpen(true);
  };

  const submitNote = async () => {
    const clean = noteValue.trim();
    if (!clean) {
      setNoteError('Catatan tidak boleh kosong.');
      return;
    }
    setNoteSaving(true);
    setNoteError('');
    try {
      const note = await saveSessionNote(apt.id_appointment, clean);
      onNoteSaved?.(apt.id_appointment, note);
      setNoteOpen(false);
    } catch (err) {
      setNoteError(err.message || 'Gagal menyimpan catatan sesi.');
    } finally {
      setNoteSaving(false);
    }
  };

  const canWriteNote = !asClient && ['CONFIRMED', 'COMPLETED'].includes(apt.status);

  return (
    <article className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div className={`jw-date-box ${apt.status === 'PENDING' ? 'clay' : ''}`}>
            <span className="jw-date-box-day">{dayNum}</span>
            <span className="jw-date-box-mon">{monStr}</span>
          </div>
          <span className="jw-avatar" style={{ width: 46, height: 46, fontSize: 17 }}>
            {initialOf(counterpart.name)}
          </span>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{counterpart.name}</h3>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{counterpart.role}</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--primary)', fontWeight: 600, marginTop: 4 }}>
              <Clock size={13} />
              <span>{formatAppointmentRange(apt.tanggal_mulai, apt.tanggal_selesai)}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          <span className={`jw-badge ${status.badge}`}>{status.label}</span>
          {paymentBadge && (
            <span className={`jw-badge ${payment.status === 'PAID' ? 'green' : 'red'}`}>
              <Wallet size={11} /> {paymentBadge.label} · {formatRupiah(payment.total)}
            </span>
          )}
        </div>
      </div>

      {/* Mode & Lokasi */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--text-muted)' }}>
        <span className={`jw-badge ${apt.type === 'ONLINE' ? 'sage' : 'cream'}`}>
          {apt.type === 'ONLINE' ? 'Online video' : 'Tatap muka'}
        </span>
        {/^https?:\/\//i.test(apt.lokasi || '') ? (
          <a
            href={apt.lokasi}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'underline' }}
          >
            {apt.lokasi}
          </a>
        ) : (
          <span>{apt.lokasi}</span>
        )}
      </div>

      {apt.perlu_bayar && isUpcoming && (
        asClient ? (
          <div className="jw-alert warning" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, flex: '1 1 240px' }}>
              Selesaikan pembayaran {formatRupiah(apt.tarif_sesi)} + biaya layanan agar psikolog dapat mengonfirmasi sesi.
            </span>
            <button type="button" className="jw-btn-primary jw-btn-sm" onClick={() => onPay(apt)}>
              <Wallet size={14} />
              <span>Bayar sekarang</span>
            </button>
          </div>
        ) : (
          <div className="jw-alert info">
            <span>Klien belum menyelesaikan pembayaran. Sesi bisa dikonfirmasi setelah lunas.</span>
          </div>
        )
      )}

      {apt.catatan && (
        <div
          style={{
            background: 'var(--bg-page)',
            borderRadius: 12,
            padding: '10px 12px',
            fontSize: 12.5,
            color: 'var(--text-muted)',
          }}
        >
          Catatan{asClient ? 'mu' : ' klien'}: “{apt.catatan}”
        </div>
      )}

      {canWriteNote && (
        <div
          style={{
            background: 'var(--bg-page)',
            borderRadius: 12,
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: 'var(--primary)',
              }}
            >
              Catatan sesi · privat
            </div>
            {apt.catatan_sesi ? (
              <p
                style={{
                  fontSize: 12.5,
                  color: 'var(--text-muted)',
                  marginTop: 4,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {apt.catatan_sesi.catatan}
              </p>
            ) : (
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                Belum ada catatan. Hanya kamu yang bisa melihat isinya.
              </p>
            )}
          </div>
          <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={openNoteModal}>
            <PenLine size={14} />
            <span>{apt.catatan_sesi ? 'Edit' : 'Tulis'}</span>
          </button>
        </div>
      )}

      {editingLink && (
        <form onSubmit={submitLink} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="url"
            className="jw-input"
            style={{ flex: '1 1 200px' }}
            placeholder="https://meet.google.com/…"
            value={linkValue}
            onChange={(e) => setLinkValue(e.target.value)}
            autoFocus
            required
          />
          <button type="submit" className="jw-btn-primary jw-btn-sm" disabled={busy}>
            Simpan
          </button>
          <button type="button" className="jw-btn-ghost jw-btn-sm" onClick={() => setEditingLink(false)}>
            Batal
          </button>
        </form>
      )}

      {/* Actions */}
      {asClient && isActive && isUpcoming && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
          {apt.status === 'CONFIRMED' && !confirmCancel && (
            <button
              type="button"
              className="jw-btn-primary jw-btn-sm"
              onClick={() => navigate(`/pesan?psikolog=${apt.id_psychologist}&klien=${apt.id_user}`)}
            >
              <MessageSquare size={14} />
              <span>Kirim pesan</span>
            </button>
          )}
          {confirmCancel ? (
            <>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)', alignSelf: 'center' }}>
                Batalkan sesi ini?{payment?.status === 'PAID' && ' Dana dikembalikan.'}
              </span>
              <button
                type="button"
                className="jw-btn-danger-outline jw-btn-sm"
                disabled={busy}
                onClick={() => onUpdate(apt, { status: 'CANCELLED' })}
              >
                Ya, batalkan
              </button>
              <button type="button" className="jw-btn-ghost jw-btn-sm" onClick={() => setConfirmCancel(false)}>
                Tidak
              </button>
            </>
          ) : (
            <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={() => setConfirmCancel(true)}>
              Batalkan
            </button>
          )}
        </div>
      )}

      {!asClient && apt.status === 'PENDING' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
          <button
            type="button"
            className="jw-btn-primary jw-btn-sm"
            disabled={busy || apt.perlu_bayar}
            onClick={() => onUpdate(apt, { status: 'CONFIRMED' })}
          >
            <Check size={14} />
            <span>Konfirmasi</span>
          </button>
          <button
            type="button"
            className="jw-btn-danger-outline jw-btn-sm"
            disabled={busy}
            onClick={() => onUpdate(apt, { status: 'CANCELLED' })}
          >
            <X size={14} />
            <span>Tolak</span>
          </button>
        </div>
      )}

      {!asClient && apt.status === 'CONFIRMED' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
          {hasStarted && (
            <button
              type="button"
              className="jw-btn-primary jw-btn-sm"
              disabled={busy}
              onClick={() => onUpdate(apt, { status: 'COMPLETED' })}
            >
              <CheckCircle2 size={14} />
              <span>Tandai selesai</span>
            </button>
          )}
          <button
            type="button"
            className="jw-btn-secondary jw-btn-sm"
            onClick={() => navigate(`/pesan?psikolog=${apt.id_psychologist}&klien=${apt.id_user}`)}
          >
            <MessageSquare size={14} />
            <span>Pesan</span>
          </button>
          {apt.type === 'ONLINE' && !editingLink && (
            <button
              type="button"
              className="jw-btn-ghost jw-btn-sm"
              onClick={() => {
                setLinkValue(/^https?:\/\//i.test(apt.lokasi || '') ? apt.lokasi : '');
                setEditingLink(true);
              }}
            >
              <Link2 size={14} />
              <span>Atur tautan</span>
            </button>
          )}
          {confirmCancel ? (
            <>
              <button
                type="button"
                className="jw-btn-danger-outline jw-btn-sm"
                disabled={busy}
                onClick={() => onUpdate(apt, { status: 'CANCELLED' })}
              >
                Ya, batalkan
              </button>
              <button type="button" className="jw-btn-ghost jw-btn-sm" onClick={() => setConfirmCancel(false)}>
                Tidak
              </button>
            </>
          ) : (
            <button type="button" className="jw-btn-danger-outline jw-btn-sm" onClick={() => setConfirmCancel(true)}>
              Batalkan
            </button>
          )}
        </div>
      )}

      {apt.status === 'CANCELLED' && asClient && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={() => navigate('/psikolog')}>
            <Search size={14} />
            <span>Cari jadwal lain</span>
          </button>
        </div>
      )}

      {canWriteNote && (
        <BottomSheetModal
          isOpen={noteOpen}
          onClose={() => !noteSaving && setNoteOpen(false)}
          title="Catatan sesi"
          subtitle={`${counterpart.name} · ${formatAppointmentRange(apt.tanggal_mulai, apt.tanggal_selesai)}`}
          maxWidth={560}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: '9px 11px',
                borderRadius: 10,
                background: 'var(--primary-light)',
                color: 'var(--text-muted)',
                fontSize: 12,
              }}
            >
              <Lock size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>Hanya kamu yang bisa melihat catatan ini. Klien tidak dapat membacanya.</span>
            </div>

            <label
              htmlFor={`session-note-${apt.id_appointment}`}
              style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}
            >
              Isi catatan
            </label>
            <textarea
              id={`session-note-${apt.id_appointment}`}
              className="jw-input"
              rows={7}
              maxLength={5000}
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Observasi sesi, hal yang perlu dilanjutkan, atau rencana pendampingan berikutnya."
              style={{ minHeight: 150, resize: 'vertical', lineHeight: 1.6 }}
            />

            {noteError && (
              <div className="jw-alert error">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {noteError}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>{noteValue.length}/5000</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="jw-btn-ghost jw-btn-sm"
                  onClick={() => setNoteOpen(false)}
                  disabled={noteSaving}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="jw-btn-primary jw-btn-sm"
                  onClick={submitNote}
                  disabled={noteSaving || !noteValue.trim()}
                >
                  {noteSaving ? 'Menyimpan…' : 'Simpan catatan'}
                </button>
              </div>
            </div>
          </div>
        </BottomSheetModal>
      )}
    </article>
  );
}

export default function JanjiTemuPage({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groupTab, setGroupTab] = useState('upcoming'); // upcoming | history
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [payTarget, setPayTarget] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listMyAppointments()
      .then((rows) => {
        if (!cancelled) {
          setAppointments(rows);
          setNow(Date.now());
          setError('');
        }
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const upcomingRows = useMemo(
    () =>
      appointments
        .filter((a) => ['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.tanggal_selesai).getTime() > now)
        .sort((a, b) => new Date(a.tanggal_mulai) - new Date(b.tanggal_mulai)),
    [appointments, now]
  );

  const historyRows = useMemo(
    () =>
      appointments
        .filter((a) => !(['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.tanggal_selesai).getTime() > now))
        .sort((a, b) => new Date(b.tanggal_mulai) - new Date(a.tanggal_mulai)),
    [appointments, now]
  );

  const visible = groupTab === 'upcoming' ? upcomingRows : historyRows;

  const handleUpdate = async (apt, patch) => {
    setBusyId(apt.id_appointment);
    setError('');
    try {
      const updated = await updateAppointment(apt.id_appointment, patch);
      setAppointments((prev) => prev.map((a) => (a.id_appointment === updated.id_appointment ? updated : a)));
      showToast('Status janji temu diperbarui.');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleNoteSaved = (appointmentId, note) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id_appointment === appointmentId ? { ...a, catatan_sesi: note } : a))
    );
    showToast('Catatan sesi disimpan.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Janji Temu"
        subtitle="Kelola sesi, persiapan, dan riwayat konsultasimu."
        rightAction={
          <div style={{ display: 'flex', gap: 8 }}>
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
            {user?.role !== 'doctor' && (
              <button
                type="button"
                className="jw-btn-primary jw-btn-sm"
                style={{ borderRadius: 12 }}
                onClick={() => navigate('/psikolog')}
              >
                <Plus size={16} />
                <span>Jadwal baru</span>
              </button>
            )}
          </div>
        }
      />

      <main className="jw-content">
        <div className="jw-two-col">
          {/* Left Main Column */}
          <div className="jw-main-col">
            <div className="jw-tabs">
              <button
                type="button"
                className={`jw-tab-btn ${groupTab === 'upcoming' ? 'active' : ''}`}
                onClick={() => setGroupTab('upcoming')}
              >
                Mendatang ({upcomingRows.length})
              </button>
              <button
                type="button"
                className={`jw-tab-btn ${groupTab === 'history' ? 'active' : ''}`}
                onClick={() => setGroupTab('history')}
              >
                Riwayat ({historyRows.length})
              </button>
            </div>

            {error && (
              <div className="jw-alert error">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {error}
                </span>
              </div>
            )}

            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="jw-skeleton" style={{ height: 150 }} />
                <div className="jw-skeleton" style={{ height: 150 }} />
              </div>
            ) : visible.length === 0 ? (
              <div className="jw-empty-card">
                <div className="jw-empty-illustration">
                  <CalendarX size={26} />
                </div>
                <h2 className="jw-display" style={{ fontSize: 18 }}>
                  {groupTab === 'upcoming' ? 'Belum ada sesi mendatang' : 'Belum ada riwayat sesi'}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {user?.role === 'doctor'
                    ? 'Permintaan janji temu dari klien akan tampil di sini.'
                    : 'Temukan psikolog yang tepat dan jadwalkan sesi pertamamu.'}
                </p>
                {user?.role !== 'doctor' && groupTab === 'upcoming' && (
                  <button type="button" className="jw-btn-primary jw-btn-sm" onClick={() => navigate('/psikolog')}>
                    <Search size={15} />
                    <span>Cari psikolog</span>
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {visible.map((apt) => (
                  <AppointmentCard
                    key={apt.id_appointment}
                    apt={apt}
                    userId={user?.id}
                    now={now}
                    busy={busyId === apt.id_appointment}
                    onUpdate={handleUpdate}
                    onPay={setPayTarget}
                    onNoteSaved={handleNoteSaved}
                  />
                ))}
              </div>
            )}

            {/* Persiapan Sesi */}
            <section style={{ marginTop: 6 }}>
              <h2 className="jw-section-title" style={{ marginBottom: 10 }}>Persiapan sesi</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {PREP_TIPS.map((tip) => {
                  const Icon = tip.icon;
                  return (
                    <div
                      key={tip.title}
                      className="jw-card-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px' }}
                    >
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 9999,
                          background: 'var(--primary-light)',
                          color: 'var(--primary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={15} />
                      </span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{tip.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{tip.desc}</div>
                      </div>
                      <Check size={16} color="#4F7259" />
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Rail */}
          <aside className="jw-rail-col">
            <MiniAppointmentCalendar appointments={appointments} />

            <div className="jw-card-clay">
              <Sparkles size={20} color="#C4704F" />
              <h2 className="jw-section-title" style={{ marginTop: 10 }}>Butuh bantuan sekarang?</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>
                Tim dukungan dan layanan krisis 119 siap 24 jam.
              </p>
              <a href="tel:119" className="jw-btn-crisis" style={{ marginTop: 14, minHeight: 44, width: '100%' }}>
                <PhoneCall size={15} />
                <span>Hubungi 119</span>
              </a>
            </div>

            <div className="jw-card">
              <h2 className="jw-section-title">Kebijakan pembatalan</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                Pembatalan gratis hingga 12 jam sebelum sesi dimulai. Pembayaran sesi yang dibatalkan dikembalikan sesuai kebijakan simulasi.
              </p>
            </div>
          </aside>
        </div>
      </main>

      {payTarget && (
        <PaymentModal
          title="Pembayaran Sesi Konsultasi"
          subtitle={formatAppointmentRange(payTarget.tanggal_mulai, payTarget.tanggal_selesai)}
          target={{ jenis: 'APPOINTMENT', id_appointment: payTarget.id_appointment }}
          itemLabel="Tarif sesi"
          onPaid={() => setReloadKey((k) => k + 1)}
          onClose={() => setPayTarget(null)}
        />
      )}
    </div>
  );
}
