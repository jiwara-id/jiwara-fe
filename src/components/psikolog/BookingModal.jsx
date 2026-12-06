import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Video, Clock, CheckCircle2, AlertCircle, CalendarCheck, Wallet } from 'lucide-react';
import {
  buildSlots,
  createAppointment,
  formatAppointmentRange,
  getBusySlots,
  hariOf,
  todayWib,
} from '../../service/appointmentService';
import { BIAYA_LAYANAN, formatRupiah } from '../../service/paymentService';
import PaymentPanel from '../payment/PaymentPanel';
import BottomSheetModal from '../common/BottomSheetModal';
import { useToast } from '../../context/ToastContext';

const addDays = (dateStr, days) => {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const MAX_DAYS_AHEAD = 60;

function firstPracticeDate(jadwal) {
  const today = todayWib();
  const days = new Set(jadwal.map((s) => s.hari));
  for (let i = 0; i < 14; i += 1) {
    const d = addDays(today, i);
    if (days.has(hariOf(d)) && buildSlots(jadwal, d).length > 0) return d;
  }
  return today;
}

export default function BookingModal({ psychologist, onClose }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const canOffline = Boolean(psychologist.address);
  const today = todayWib();

  const [mode, setMode] = useState(canOffline ? 'OFFLINE' : 'ONLINE');
  const [date, setDate] = useState(() => firstPracticeDate(psychologist.jadwal));
  const [busy, setBusy] = useState([]);
  const [loadingBusy, setLoadingBusy] = useState(true);
  const [slot, setSlot] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const [busyReload, setBusyReload] = useState(0);
  const [paid, setPaid] = useState(false);

  const isPaidSession = psychologist.tarif > 0;
  const paying = created && isPaidSession && !paid;

  useEffect(() => {
    let cancelled = false;
    getBusySlots(psychologist.id, date)
      .then((rows) => !cancelled && setBusy(rows))
      .catch(() => !cancelled && setBusy([]))
      .finally(() => !cancelled && setLoadingBusy(false));
    return () => {
      cancelled = true;
    };
  }, [psychologist.id, date, busyReload]);

  const slots = useMemo(
    () => buildSlots(psychologist.jadwal, date, busy),
    [psychologist.jadwal, date, busy]
  );

  const handleDateChange = (value) => {
    setDate(value);
    setSlot(null);
    setError('');
    setLoadingBusy(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!slot) return;
    setSubmitting(true);
    setError('');
    try {
      const appointment = await createAppointment({
        psychologistId: psychologist.id,
        date,
        slot,
        type: mode,
        catatan,
      });
      setCreated(appointment);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        showToast(err.message, 'error');
        setSlot(null);
        setLoadingBusy(true);
        setBusyReload((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheetModal
      isOpen
      onClose={onClose}
      title={paying ? 'Pembayaran sesi' : 'Pilih jadwal konseling'}
      subtitle={psychologist.name}
      maxWidth={640}
    >
      {paying ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Jadwal {formatAppointmentRange(created.tanggal_mulai, created.tanggal_selesai)} sudah ditahan untukmu.
            Selesaikan pembayaran agar psikolog dapat mengonfirmasi sesi.
          </p>
          <PaymentPanel
            target={{ jenis: 'APPOINTMENT', id_appointment: created.id_appointment }}
            itemLabel="Tarif sesi"
            onPaid={() => setPaid(true)}
          />
        </div>
      ) : created ? (
        <div style={{ textAlign: 'center', padding: '16px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '9999px',
              background: 'var(--green-soft)',
              color: 'var(--green)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={32} />
          </div>
          <h3 className="jw-display" style={{ fontSize: 20 }}>
            {paid ? 'Pembayaran berhasil!' : 'Permintaan janji temu terkirim'}
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55 }}>
            {formatAppointmentRange(created.tanggal_mulai, created.tanggal_selesai)}
            <br />
            Status: <strong>Menunggu konfirmasi psikolog</strong>.
          </p>
          <button
            type="button"
            className="jw-btn-primary"
            style={{ width: '100%', marginTop: 6 }}
            onClick={() => navigate('/janji-temu')}
          >
            <CalendarCheck size={16} />
            <span>Lihat janji temu saya</span>
          </button>
        </div>
      ) : psychologist.jadwal.length === 0 ? (
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '12px 0' }}>
          Psikolog ini belum membuka jadwal praktik. Silakan cek kembali nanti.
        </p>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Mode sesi</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className={mode === 'OFFLINE' ? 'jw-btn-primary jw-btn-sm' : 'jw-btn-secondary jw-btn-sm'}
                onClick={() => setMode('OFFLINE')}
                disabled={!canOffline}
              >
                <MapPin size={15} />
                <span>Tatap muka</span>
              </button>
              <button
                type="button"
                className={mode === 'ONLINE' ? 'jw-btn-primary jw-btn-sm' : 'jw-btn-secondary jw-btn-sm'}
                onClick={() => setMode('ONLINE')}
              >
                <Video size={15} />
                <span>Online video</span>
              </button>
            </div>
            {mode === 'OFFLINE' && canOffline && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                <MapPin size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                {[psychologist.address, psychologist.city].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="booking-date" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Tanggal sesi
            </label>
            <input
              id="booking-date"
              type="date"
              className="jw-input"
              value={date}
              min={today}
              max={addDays(today, MAX_DAYS_AHEAD)}
              onChange={(e) => e.target.value && handleDateChange(e.target.value)}
              required
            />
          </div>

          <div>
            <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>
              Pilih jam (WIB, sesi 60 menit)
            </span>
            {loadingBusy ? (
              <div className="jw-skeleton" style={{ height: 42 }} />
            ) : slots.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Tidak ada jam tersedia di tanggal ini. Coba tanggal lain.
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {slots.map((s) => {
                  const active = slot?.start === s.start;
                  return (
                    <button
                      key={s.start}
                      type="button"
                      className={`jw-chip ${active ? 'active' : ''}`}
                      onClick={() => setSlot(s)}
                    >
                      <Clock size={13} />
                      <span>{s.start.replace(':', '.')}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="booking-note" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Catatan singkat (opsional)
            </label>
            <textarea
              id="booking-note"
              className="jw-textarea"
              rows={3}
              maxLength={1000}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Ceritakan singkat hal yang ingin kamu bahas…"
            />
          </div>

          <div
            style={{
              background: 'var(--bg-page)',
              border: '1px solid var(--border-color)',
              borderRadius: 14,
              padding: '12px 14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                <Wallet size={15} /> Tarif sesi
              </span>
              <span>{isPaidSession ? formatRupiah(psychologist.tarif) : 'Gratis'}</span>
            </div>
            {isPaidSession && (
              <p style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 4 }}>
                Ditambah biaya layanan {formatRupiah(BIAYA_LAYANAN)}. Pembayaran dilakukan setelah jadwal dipilih.
              </p>
            )}
          </div>

          {error && (
            <div className="jw-alert error">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} /> {error}
              </span>
            </div>
          )}

          <button type="submit" className="jw-btn-primary" disabled={!slot || submitting}>
            {submitting
              ? 'Mengirim…'
              : isPaidSession
                ? 'Lanjut ke pembayaran'
                : 'Kirim permintaan janji temu'}
          </button>
        </form>
      )}
    </BottomSheetModal>
  );
}
