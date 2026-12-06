import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Stethoscope,
  FileBadge,
  CalendarClock,
  Plus,
  Trash2,
  Save,
  AlertCircle,
  CheckCircle2,
  LocateFixed,
  Search,
  Wallet,
  Send,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Lock,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import LocationPicker, { reverseGeocode } from '../components/psikolog/LocationPicker';
import '../styles/psikolog.css';
import '../styles/profil-psikolog.css';
import '../styles/payment.css';
import {
  DAY_NAMES,
  formatTime,
  splitSpecializations,
  getMyPsychologistProfile,
  getMyPsychologistOnboarding,
  saveMyPsychologistProfile,
  submitMyPsychologistOnboarding,
  getSchedules,
  addSchedule,
  updateSchedule,
  deleteSchedule,
  safeExternalUrl,
} from '../service/psychologistService';
import {
  KOMISI_PERSEN_PSIKOLOG,
  formatRupiah,
  netForPsychologist,
} from '../service/paymentService';
import { listMyAppointments } from '../service/appointmentService';
import { refreshCurrentUser } from '../service/authService';
import { useToast } from '../context/ToastContext';

const EMPTY_FORM = {
  nama_profesional: '',
  spesialisasi: '',
  bio: '',
  kota: '',
  alamat_praktik: '',
  latitude: null,
  longitude: null,
  nomor_himpsi: '',
  nomor_sipp: '',
  dokumen_verifikasi_url: '',
  tarif_sesi: '0',
  status: 'ACTIVE',
};

const LICENSE_FIELDS = ['nomor_himpsi', 'nomor_sipp', 'dokumen_verifikasi_url'];

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, '0');
  const m = i % 2 === 0 ? '00' : '30';
  return `${h}:${m}`;
}).concat('23:59');

const STATUS_META = {
  NOT_STARTED: { label: 'Belum Dimulai', cls: 'cream' },
  DRAFT: { label: 'Draf', cls: 'cream' },
  PENDING: { label: 'Menunggu Verifikasi', cls: 'clay' },
  VERIFIED: { label: 'Terverifikasi', cls: 'green' },
  REJECTED: { label: 'Ditolak', cls: 'red' },
};

const STEP_LABELS = [
  { id: 'profile', label: '1. Profil Praktik' },
  { id: 'documents', label: '2. Legalitas & Dokumen' },
  { id: 'schedule', label: '3. Jadwal Aktif' },
  { id: 'submit', label: '4. Kirim Pengajuan' },
];

const FIELD_LABELS = {
  nama_profesional: 'Nama profesional',
  spesialisasi: 'Spesialisasi',
  kota: 'Kota',
  nomor_himpsi: 'Nomor HIMPSI',
  nomor_sipp: 'Nomor SIPP',
  dokumen_verifikasi_url: 'Dokumen verifikasi',
};

const formatDateTimeWib = (iso) => {
  if (!iso) return null;
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function profileToForm(profile) {
  return {
    ...EMPTY_FORM,
    ...Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, profile[k] ?? EMPTY_FORM[k]])),
    latitude: profile.latitude !== null && profile.latitude !== undefined ? Number(profile.latitude) : null,
    longitude: profile.longitude !== null && profile.longitude !== undefined ? Number(profile.longitude) : null,
    tarif_sesi: String(Number(profile.tarif_sesi) || 0),
  };
}

function VisibilityBanner({ profile, onboarding }) {
  const status = onboarding?.status || profile?.verification_status || 'NOT_STARTED';

  if (status === 'NOT_STARTED') {
    return (
      <div className="jw-alert info">
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Mulai pendaftaran Mitra Psikolog.</strong> Isi profil praktik, unggah dokumen HIMPSI/SIPP, atur minimal 1 jadwal aktif, lalu kirim untuk verifikasi admin.
          </span>
        </span>
      </div>
    );
  }
  if (status === 'DRAFT') {
    return (
      <div className="jw-alert info">
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Profil masih berstatus Draf.</strong> Lengkapi seluruh langkah onboarding lalu tekan tombol <strong>Kirim untuk Verifikasi</strong> agar ditinjau admin.
          </span>
        </span>
      </div>
    );
  }
  if (status === 'PENDING') {
    return (
      <div className="jw-alert warning">
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Menunggu verifikasi admin.</strong>
            {onboarding?.submitted_at && <> Dikirim pada {formatDateTimeWib(onboarding.submitted_at)} WIB.</>} Profil belum tampil di Cari Psikolog sampai diverifikasi.
          </span>
        </span>
      </div>
    );
  }
  if (status === 'REJECTED') {
    return (
      <div className="jw-alert error">
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Verifikasi ditolak.</strong>{' '}
            {onboarding?.catatan_verifikasi && <>Alasan: {onboarding.catatan_verifikasi}. </>}
            Perbaiki data atau dokumen lalu simpan, kemudian tekan <strong>Ajukan Ulang Verifikasi</strong>.
          </span>
        </span>
      </div>
    );
  }
  if (profile?.status === 'INACTIVE') {
    return (
      <div className="jw-alert info" style={{ background: 'var(--bg-card)', color: 'var(--text-muted)', borderColor: 'var(--border-color)' }}>
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <EyeOff size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Profil disembunyikan.</strong> Profilmu sudah terverifikasi, tetapi sedang tidak ditampilkan di Cari Psikolog.
          </span>
        </span>
      </div>
    );
  }
  return (
    <div className="jw-alert success">
      <span style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          <strong>Profil terverifikasi dan tampil di Cari Psikolog.</strong> Perubahan yang kamu simpan langsung terlihat oleh pengguna.
        </span>
      </span>
    </div>
  );
}

function OnboardingChecklistCard({
  onboarding,
  hasProfile,
  submitting,
  onSubmitOnboarding,
  onJumpToStep,
  vertical = false,
  activeStep,
  completedSteps,
  maxUnlockedStepIdx = 3,
}) {
  if (!onboarding) return null;
  const status = onboarding.status || 'NOT_STARTED';
  if (status === 'VERIFIED' && !vertical) return null;

  const statusMeta = STATUS_META[status] || STATUS_META.DRAFT;
  const missingList = (onboarding.missing_fields || []).map((f) => FIELD_LABELS[f] || f);
  const canClickSubmit = Boolean(onboarding.can_submit) && hasProfile && ['DRAFT', 'REJECTED'].includes(status) && !submitting;

  const stepIndex = Math.max(
    0,
    STEP_LABELS.findIndex((s) => s.id === onboarding.next_step)
  );

  return (
    <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <span className={`jw-badge ${statusMeta.cls}`}>{statusMeta.label}</span>
          <h2 className="jw-section-title" style={{ marginTop: 8 }}>Progres Pendaftaran Mitra Psikolog</h2>
        </div>

        {['NOT_STARTED', 'DRAFT', 'REJECTED'].includes(status) && !vertical && (
          <button
            type="button"
            className="jw-btn-primary"
            disabled={!canClickSubmit}
            onClick={onSubmitOnboarding}
            title={!onboarding.can_submit ? 'Lengkapi profil, dokumen, dan minimal 1 jadwal aktif terlebih dahulu' : undefined}
          >
            <Send size={15} />
            <span>
              {submitting
                ? 'Mengirim…'
                : status === 'REJECTED'
                  ? 'Ajukan Ulang Verifikasi'
                  : 'Kirim untuk Verifikasi'}
            </span>
          </button>
        )}
      </div>

      {/* 4 Step Badges */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: vertical ? '1fr' : 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 8,
        }}
      >
        {STEP_LABELS.map((step, idx) => {
          const isLocked = vertical && idx > maxUnlockedStepIdx;
          const isDone = vertical
            ? Boolean(completedSteps?.[step.id])
            : status === 'PENDING' ||
              (step.id === 'schedule' ? onboarding.has_active_schedule : idx < stepIndex);
          const isCurrent = vertical
            ? activeStep === step.id
            : onboarding.next_step === step.id && status !== 'PENDING';
          return (
            <button
              key={step.id}
              type="button"
              disabled={isLocked}
              onClick={() => !isLocked && onJumpToStep(step.id)}
              title={isLocked ? 'Selesaikan langkah sebelumnya terlebih dahulu' : undefined}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 12,
                border: `1.5px solid ${isCurrent ? 'var(--primary)' : isDone ? 'var(--primary-border)' : 'var(--border-color)'}`,
                background: isCurrent ? 'var(--primary-light)' : isDone ? '#FFFDF9' : 'var(--bg-page)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                fontSize: 12.5,
                fontWeight: isCurrent || isDone ? 700 : 600,
                color: isLocked ? 'var(--text-light)' : isCurrent ? 'var(--primary)' : 'var(--text-main)',
                opacity: isLocked ? 0.65 : 1,
                cursor: isLocked ? 'not-allowed' : 'pointer',
              }}
            >
              <span>{step.label}</span>
              {isLocked ? (
                <Lock size={13} color="var(--text-light)" />
              ) : isDone ? (
                <CheckCircle2 size={14} color="#3E7A52" />
              ) : null}
            </button>
          );
        })}
      </div>

      {missingList.length > 0 && status !== 'PENDING' && (
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span>
            <strong>Belum lengkap:</strong> {missingList.join(', ')}
            {!onboarding.has_active_schedule ? ', minimal 1 jadwal praktik aktif' : ''}.
          </span>
          {!vertical && ['documents', 'schedule'].includes(onboarding.next_step) && (
            <button
              type="button"
              className="jw-btn-secondary jw-btn-sm"
              onClick={() => onJumpToStep(onboarding.next_step)}
            >
              <span>{onboarding.next_step === 'documents' ? 'Lengkapi Dokumen' : 'Atur Jadwal'}</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      )}

      {missingList.length === 0 && !onboarding.has_active_schedule && status !== 'PENDING' && (
        <div style={{ fontSize: 12.5, color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span>Tambahkan minimal 1 jadwal praktik aktif agar tombol kirim verifikasi aktif.</span>
          {!vertical && (
            <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={() => onJumpToStep('schedule')}>
              <span>Tambah Jadwal</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function ScheduleManager({ profile, onChanged }) {
  const { showToast } = useToast();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ hari: '1', jam_mulai: '09:00', jam_selesai: '17:00' });
  const [busyId, setBusyId] = useState(null);

  const loadSchedules = useCallback(async () => {
    try {
      const rows = await getSchedules(profile.id_psychologist);
      setSchedules(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [profile.id_psychologist]);

  useEffect(() => {
    let cancelled = false;
    getSchedules(profile.id_psychologist)
      .then((rows) => !cancelled && setSchedules(rows))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [profile.id_psychologist]);

  const sortSchedules = (rows) =>
    [...rows].sort((a, b) => a.hari - b.hari || a.jam_mulai.localeCompare(b.jam_mulai));

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    if (draft.jam_selesai <= draft.jam_mulai) {
      setError('Jam selesai harus setelah jam mulai.');
      return;
    }
    setBusyId('new');
    try {
      const created = await addSchedule(draft);
      setSchedules((prev) => sortSchedules([...prev, created]));
      showToast('Jadwal praktik ditambahkan.');
      onChanged?.();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        showToast(err.message, 'error');
        loadSchedules();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = async (schedule) => {
    setError('');
    setBusyId(schedule.id_schedule);
    try {
      const updated = await updateSchedule(schedule.id_schedule, { is_active: !schedule.is_active });
      setSchedules((prev) => prev.map((s) => (s.id_schedule === updated.id_schedule ? updated : s)));
      onChanged?.();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        showToast(err.message, 'error');
        loadSchedules();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (schedule) => {
    setError('');
    setBusyId(schedule.id_schedule);
    try {
      await deleteSchedule(schedule.id_schedule);
      setSchedules((prev) => prev.filter((s) => s.id_schedule !== schedule.id_schedule));
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <CalendarClock size={19} color="#4F7259" />
        <div>
          <h2 className="jw-section-title">Jadwal praktik mingguan</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Ditampilkan sebagai slot ketersediaan di Cari Psikolog.
          </p>
        </div>
      </div>

      {error && (
        <div className="jw-alert error">
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={15} /> {error}
          </span>
        </div>
      )}

      {loading ? (
        <div className="jw-skeleton" style={{ height: 90 }} />
      ) : schedules.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Belum ada jadwal. Tambahkan jadwal praktik pertamamu di bawah.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {DAY_NAMES.map((dayName, idx) => {
            const dayNumber = idx + 1;
            const daySchedules = sortSchedules(schedules).filter((s) => s.hari === dayNumber);
            if (daySchedules.length === 0) return null;
            return (
              <div
                key={dayName}
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  background: '#FFFDF9',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--primary)' }}>{dayName}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>
                    {daySchedules.length} jadwal
                  </span>
                </div>
                <ul className="pp-schedule-list">
                  {daySchedules.map((s) => (
                    <li key={s.id_schedule} className={`pp-schedule-row ${s.is_active ? '' : 'inactive'}`}>
                      <span className="pp-schedule-time" style={{ flex: 1 }}>
                        {formatTime(s.jam_mulai)} – {formatTime(s.jam_selesai)}
                      </span>
                      <button
                        type="button"
                        className="pp-icon-btn"
                        onClick={() => handleToggle(s)}
                        disabled={busyId === s.id_schedule}
                        title={s.is_active ? 'Nonaktifkan sementara' : 'Aktifkan'}
                      >
                        {s.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>
                      <button
                        type="button"
                        className="pp-icon-btn danger"
                        onClick={() => handleDelete(s)}
                        disabled={busyId === s.id_schedule}
                        title="Hapus jadwal"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Hari</label>
            <select
              className="jw-select"
              style={{ minHeight: 38, marginTop: 4 }}
              value={draft.hari}
              onChange={(e) => setDraft((d) => ({ ...d, hari: e.target.value }))}
            >
              {DAY_NAMES.map((name, i) => (
                <option key={name} value={i + 1}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Mulai</label>
            <select
              className="jw-select"
              style={{ minHeight: 38, marginTop: 4 }}
              value={draft.jam_mulai}
              onChange={(e) => setDraft((d) => ({ ...d, jam_mulai: e.target.value }))}
            >
              {TIME_OPTIONS.map((t) => (
                <option key={`m-${t}`} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Selesai</label>
            <select
              className="jw-select"
              style={{ minHeight: 38, marginTop: 4 }}
              value={draft.jam_selesai}
              onChange={(e) => setDraft((d) => ({ ...d, jam_selesai: e.target.value }))}
            >
              {TIME_OPTIONS.map((t) => (
                <option key={`s-${t}`} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" className="jw-btn-secondary jw-btn-sm" disabled={busyId === 'new'}>
          <Plus size={15} />
          <span>{busyId === 'new' ? 'Menyimpan…' : 'Tambah jadwal'}</span>
        </button>
      </form>
      {['NOT_STARTED', 'DRAFT', 'REJECTED'].includes(status) && vertical && (
        <button
          type="button"
          className="jw-btn-primary"
          style={{ width: '100%' }}
          disabled={!canClickSubmit}
          onClick={onSubmitOnboarding}
          title={!onboarding.can_submit ? 'Simpan draf dan lengkapi profil, dokumen, serta minimal 1 jadwal aktif terlebih dahulu' : undefined}
        >
          <Send size={15} />
          <span>
            {submitting
              ? 'Mengirim…'
              : status === 'REJECTED'
                ? 'Ajukan Ulang Verifikasi'
                : 'Kirim untuk Verifikasi'}
          </span>
        </button>
      )}
    </section>
  );
}

export default function ProfilPsikologPage({ user, onUpdateUser, standalone = false }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [onboarding, setOnboarding] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submittingOnboarding, setSubmittingOnboarding] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [locating, setLocating] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [summarySchedules, setSummarySchedules] = useState([]);
  const [activeStep, setActiveStep] = useState('profile');

  const errorAlertRef = useRef(null);
  const profileSectionRef = useRef(null);
  const documentsSectionRef = useRef(null);
  const scheduleSectionRef = useRef(null);

  const userRole = user?.role;
  const isDoctor = userRole === 'doctor';

  const refreshOnboarding = useCallback(async () => {
    try {
      const ob = await getMyPsychologistOnboarding();
      setOnboarding(ob);
      if (ob?.status === 'VERIFIED' && userRole !== 'doctor') {
        const fresh = await refreshCurrentUser();
        if (fresh) onUpdateUser?.(fresh);
      }
      return ob;
    } catch {
      return null;
    }
  }, [onUpdateUser, userRole]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMyPsychologistProfile(), getMyPsychologistOnboarding()])
      .then(async ([data, ob]) => {
        if (cancelled) return;
        setProfile(data);
        setOnboarding(ob);
        setForm(data ? profileToForm(data) : { ...EMPTY_FORM, nama_profesional: user?.name || '' });
        if (standalone && ob) {
          if (['waiting', 'done'].includes(ob.next_step) || ['PENDING', 'VERIFIED'].includes(ob.status)) {
            setActiveStep('submit');
          } else if (['profile', 'documents', 'schedule', 'submit'].includes(ob.next_step)) {
            setActiveStep(ob.next_step);
          }
        }
        if (ob?.status === 'VERIFIED' && user?.role !== 'doctor') {
          const fresh = await refreshCurrentUser();
          if (!cancelled && fresh) onUpdateUser?.(fresh);
        }
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    if (isDoctor) {
      listMyAppointments()
        .then((rows) => !cancelled && setAppointments(rows))
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [isDoctor, onUpdateUser, standalone, user?.name, user?.role]);

  useEffect(() => {
    if (!standalone || activeStep !== 'submit' || !profile?.id_psychologist) return undefined;
    let cancelled = false;
    getSchedules(profile.id_psychologist)
      .then((rows) => {
        if (!cancelled) setSummarySchedules((rows || []).filter((s) => s.is_active));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeStep, profile?.id_psychologist, standalone]);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSuccess('');
    setError('');
  };

  const setLocation = (latitude, longitude) => {
    setForm((f) => ({ ...f, latitude, longitude }));
    setSuccess('');
    setError('');
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser kamu tidak mendukung deteksi lokasi.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(7));
        const lng = Number(pos.coords.longitude.toFixed(7));
        setLocation(lat, lng);
        try {
          const geo = await reverseGeocode(lat, lng);
          if (geo) {
            setForm((f) => ({
              ...f,
              latitude: lat,
              longitude: lng,
              ...(geo.city ? { kota: geo.city } : {}),
              ...(geo.address ? { alamat_praktik: geo.address } : {}),
            }));
          }
        } catch {
          // Koordinat tetap tersimpan meski reverse geocoding gagal.
        } finally {
          setLocating(false);
        }
      },
      () => {
        setError('Tidak dapat mengambil lokasi. Izinkan akses lokasi atau klik titik di peta.');
        setLocating(false);
      }
    );
  };

  const handleJumpToStep = (stepId) => {
    if (standalone) {
      setError('');
      setSuccess('');
      setActiveStep(stepId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const map = {
      profile: profileSectionRef.current,
      documents: documentsSectionRef.current,
      schedule: scheduleSectionRef.current,
    };
    map[stepId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSaveStep1 = async (e) => {
    e.preventDefault();
    setHasSubmitted(true);
    setError('');
    setSuccess('');

    if (!form.nama_profesional.trim() || !form.spesialisasi.trim() || !form.kota.trim()) {
      setError('Nama profesional, spesialisasi, dan kota wajib diisi.');
      errorAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const tarif = Number(form.tarif_sesi);
    if (!Number.isFinite(tarif) || tarif < 0 || tarif > 10000000) {
      setError('Tarif sesi harus antara 0 sampai 10.000.000.');
      errorAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nama_profesional: form.nama_profesional,
        spesialisasi: form.spesialisasi,
        bio: form.bio,
        kota: form.kota,
        alamat_praktik: form.alamat_praktik,
        latitude: form.latitude,
        longitude: form.longitude,
        tarif_sesi: tarif || 0,
        status: form.status,
      };
      const saved = await saveMyPsychologistProfile(payload, { isNew: !profile });
      setProfile(saved);
      setForm(profileToForm(saved));
      setHasSubmitted(false);
      await refreshOnboarding();
      showToast('Profil praktik tersimpan. Lanjutkan ke Step 2.');
      setActiveStep('documents');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStep2 = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.nomor_himpsi.trim() || !form.nomor_sipp.trim()) {
      setError('Nomor HIMPSI dan Nomor SIPP wajib diisi.');
      errorAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!safeExternalUrl(form.dokumen_verifikasi_url)) {
      setError('Masukkan link Google Drive dokumen verifikasi yang valid (dimulai dengan https://).');
      errorAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveMyPsychologistProfile(
        {
          nomor_himpsi: form.nomor_himpsi,
          nomor_sipp: form.nomor_sipp,
          dokumen_verifikasi_url: form.dokumen_verifikasi_url,
        },
        { isNew: !profile }
      );
      setProfile(saved);
      setForm(profileToForm(saved));
      await refreshOnboarding();
      showToast('Dokumen legalitas tersimpan. Lanjutkan ke Step 3.');
      setActiveStep('schedule');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const licenseChanged =
    profile?.verification_status === 'VERIFIED' &&
    LICENSE_FIELDS.some((k) => (form[k] || '') !== (profile[k] || ''));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setHasSubmitted(true);
    setError('');
    setSuccess('');

    const missing = [];
    if (!form.nama_profesional?.trim()) missing.push('Nama Profesional');
    if (!form.spesialisasi?.trim()) missing.push('Spesialisasi');
    if (!form.kota?.trim()) missing.push('Kota');
    if (form.tarif_sesi === '' || isNaN(Number(form.tarif_sesi)) || Number(form.tarif_sesi) < 0) {
      missing.push('Tarif Konsultasi');
    }

    if (missing.length > 0) {
      setError(`Mohon lengkapi: ${missing.join(', ')}.`);
      setTimeout(() => errorAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      return;
    }

    if (form.dokumen_verifikasi_url?.trim()) {
      try {
        const parsed = new URL(form.dokumen_verifikasi_url.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch {
        setError('Link dokumen verifikasi harus diawali http:// atau https://.');
        setTimeout(() => errorAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        return;
      }
    }

    setSaving(true);
    try {
      const saved = await saveMyPsychologistProfile(
        { ...form, tarif_sesi: Number(form.tarif_sesi) || 0 },
        { isNew: !profile }
      );
      setProfile(saved);
      setForm(profileToForm(saved));
      setHasSubmitted(false);
      const ob = await refreshOnboarding();
      const msg = !profile
        ? 'Draf profil praktik tersimpan. Lengkapi dokumen & jadwal lalu klik Kirim untuk Verifikasi.'
        : ob?.status === 'REJECTED'
          ? 'Perubahan tersimpan. Jika sudah siap, tekan Ajukan Ulang Verifikasi.'
          : 'Perubahan profil praktik berhasil disimpan.';
      setSuccess(msg);
      showToast(msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitOnboarding = async () => {
    setError('');
    setSuccess('');
    setSubmittingOnboarding(true);
    try {
      const ob = await submitMyPsychologistOnboarding();
      setOnboarding(ob);
      const freshProfile = await getMyPsychologistProfile();
      if (freshProfile) setProfile(freshProfile);
      const msg = 'Pengajuan verifikasi berhasil dikirim! Menunggu peninjauan admin.';
      setSuccess(msg);
      showToast(msg);
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmittingOnboarding(false);
    }
  };

  const tags = splitSpecializations(form.spesialisasi);
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;
  const activeStatus = onboarding?.status || profile?.verification_status || 'NOT_STARTED';
  const docSafeUrl = safeExternalUrl(form.dokumen_verifikasi_url);

  const isStep1Done = Boolean(
    profile &&
      profile.nama_profesional?.trim() &&
      profile.spesialisasi?.trim() &&
      profile.kota?.trim()
  );
  const isStep2Done =
    isStep1Done &&
    Boolean(
      profile?.nomor_himpsi?.trim() &&
        profile?.nomor_sipp?.trim() &&
        safeExternalUrl(profile?.dokumen_verifikasi_url)
    );
  const isStep3Done = isStep2Done && Boolean(onboarding?.has_active_schedule);
  const isStep4Done = ['PENDING', 'VERIFIED'].includes(activeStatus);

  const maxUnlockedStepIdx = isStep4Done || isStep3Done ? 3 : isStep2Done ? 2 : isStep1Done ? 1 : 0;
  const completedSteps = {
    profile: isStep1Done,
    documents: isStep2Done,
    schedule: isStep3Done,
    submit: isStep4Done,
  };

  const showProfileStep = !standalone || activeStep === 'profile';
  const showDocumentsStep = !standalone || activeStep === 'documents';
  const showScheduleStep = !standalone || activeStep === 'schedule';
  const showSubmitStep = standalone && activeStep === 'submit';
  const useOuterForm = !standalone || activeStep === 'profile' || activeStep === 'documents';
  const MainContainer = useOuterForm ? 'form' : 'div';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {!standalone && (
        <DashboardHeader
          title={isDoctor ? 'Profil Praktik' : 'Pendaftaran Mitra Psikolog'}
          subtitle="Kelola profil praktik, dokumen verifikasi, dan jadwal mingguanmu."
          backTo={isDoctor ? undefined : '/profil'}
          rightAction={
            isDoctor ? (
              <button
                type="button"
                className="jw-btn-secondary jw-btn-sm"
                onClick={() => navigate('/janji-temu')}
              >
                <CalendarClock size={15} />
                <span>Janji temu</span>
              </button>
            ) : null
          }
        />
      )}

      <main
        className="jw-content"
        style={standalone ? { paddingTop: 20, width: '100%' } : undefined}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Top Practice KPI Cards */}
          {(!standalone || isDoctor) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            <div className="jw-card" style={{ background: 'var(--primary)', color: '#FFFFFF', border: 'none' }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary-border)' }}>Tarif per sesi</div>
              <div className="jw-display" style={{ fontSize: 24, color: '#FFFFFF', marginTop: 6 }}>
                {Number(form.tarif_sesi) > 0 ? formatRupiah(Number(form.tarif_sesi)) : 'Gratis'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--primary-border)', marginTop: 4 }}>
                Terima bersih {formatRupiah(netForPsychologist(Number(form.tarif_sesi) || 0))} / sesi
              </div>
            </div>

            <div className="jw-card">
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>Sesi selesai</div>
              <div className="jw-display" style={{ fontSize: 24, color: 'var(--text-main)', marginTop: 6 }}>
                {completedCount}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 4 }}>
                {pendingCount} permintaan baru menunggu
              </div>
            </div>

            <div className="jw-card">
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>Status verifikasi</div>
              <div className="jw-display" style={{ fontSize: 20, color: 'var(--primary)', marginTop: 6 }}>
                {(STATUS_META[activeStatus] || STATUS_META.NOT_STARTED).label}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 4 }}>
                {onboarding?.verified_at
                  ? `Diverifikasi ${formatDateTimeWib(onboarding.verified_at)}`
                  : form.status === 'ACTIVE'
                    ? 'Ditampilkan setelah terverifikasi'
                    : 'Disembunyikan'}
              </div>
            </div>
          </div>
          )}

          {loading ? (
            <div className="jw-skeleton" style={{ height: 300 }} />
          ) : (
            <div className={standalone ? 'jw-ob-layout' : undefined}>
              {standalone && (
                <aside className="jw-ob-sidebar">
                  <OnboardingChecklistCard
                    onboarding={onboarding}
                    hasProfile={Boolean(profile)}
                    submitting={submittingOnboarding}
                    onSubmitOnboarding={handleSubmitOnboarding}
                    onJumpToStep={handleJumpToStep}
                    vertical
                    activeStep={activeStep}
                    completedSteps={completedSteps}
                    maxUnlockedStepIdx={maxUnlockedStepIdx}
                  />
                </aside>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <VisibilityBanner profile={profile} onboarding={onboarding} />

                {!standalone && (
                  <OnboardingChecklistCard
                    onboarding={onboarding}
                    hasProfile={Boolean(profile)}
                    submitting={submittingOnboarding}
                    onSubmitOnboarding={handleSubmitOnboarding}
                    onJumpToStep={handleJumpToStep}
                  />
                )}

                <div className={standalone ? undefined : 'jw-two-col'} style={standalone ? { display: 'flex', flexDirection: 'column', gap: 18 } : undefined}>
                <MainContainer
                  className="jw-main-col"
                  {...(useOuterForm
                    ? {
                        onSubmit: standalone
                          ? activeStep === 'profile'
                            ? handleSaveStep1
                            : handleSaveStep2
                          : handleSubmit,
                        noValidate: true,
                      }
                    : {})}
                >
                  {error && (
                    <div className="jw-alert error" ref={errorAlertRef}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertCircle size={17} /> {error}
                      </span>
                    </div>
                  )}

                  {showProfileStep && (
                  <>
                  <section ref={profileSectionRef} className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Stethoscope size={18} color="#4F7259" />
                      <div>
                        <h2 className="jw-section-title">Data profesional</h2>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nama dan keahlian yang tampil di kartu psikolog.</p>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                        Nama profesional (dengan gelar) *
                      </label>
                      <input
                        className={`jw-input ${hasSubmitted && !form.nama_profesional?.trim() ? 'pp-input-error' : ''}`}
                        value={form.nama_profesional}
                        onChange={setField('nama_profesional')}
                        placeholder="Contoh: Nadia Pratiwi, M.Psi., Psikolog"
                        maxLength={100}
                        required
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                        Spesialisasi (pisahkan dengan koma) *
                      </label>
                      <input
                        className={`jw-input ${hasSubmitted && !form.spesialisasi?.trim() ? 'pp-input-error' : ''}`}
                        value={form.spesialisasi}
                        onChange={setField('spesialisasi')}
                        placeholder="Contoh: Kecemasan, Burnout, Trauma"
                        maxLength={150}
                        required
                      />
                      {tags.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                          {tags.map((t) => (
                            <span key={t} className="jw-chip-soft">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                        Bio &amp; pendekatan terapi
                      </label>
                      <textarea
                        className="jw-textarea"
                        value={form.bio}
                        onChange={setField('bio')}
                        placeholder="Ceritakan pengalaman, pendekatan terapi, dan siapa saja yang kamu dampingi."
                        rows={4}
                      />
                    </div>
                  </section>

                  <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <MapPin size={18} color="#4F7259" />
                      <div>
                        <h2 className="jw-section-title">Lokasi praktik</h2>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kota wajib diisi; tandai titik klinik bila menerima tatap muka.</p>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Kota *</label>
                        <input
                          className={`jw-input ${hasSubmitted && !form.kota?.trim() ? 'pp-input-error' : ''}`}
                          value={form.kota}
                          onChange={setField('kota')}
                          placeholder="Contoh: Jakarta Selatan"
                          maxLength={50}
                          required
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Alamat praktik</label>
                        <input
                          className="jw-input"
                          value={form.alamat_praktik}
                          onChange={setField('alamat_praktik')}
                          placeholder="Klinik Jiwara, Jl. …"
                        />
                      </div>
                    </div>

                    <LocationPicker
                      lat={form.latitude}
                      lng={form.longitude}
                      onChange={setLocation}
                      suggestedQuery={[form.alamat_praktik, form.kota].filter(Boolean).join(', ')}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, color: form.latitude !== null ? 'var(--text-muted)' : 'var(--accent)' }}>
                        {form.latitude !== null && form.longitude !== null
                          ? `Koordinat: ${form.latitude}, ${form.longitude}`
                          : 'Titik koordinat opsional (diperlukan untuk tatap muka)'}
                      </span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {form.latitude !== null && (
                          <button type="button" className="jw-btn-ghost jw-btn-sm" onClick={() => setLocation(null, null)}>
                            Hapus titik
                          </button>
                        )}
                        <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={handleUseMyLocation} disabled={locating}>
                          <LocateFixed size={14} />
                          <span>{locating ? 'Mencari…' : 'Gunakan lokasi saya'}</span>
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Wallet size={18} color="#4F7259" />
                      <div>
                        <h2 className="jw-section-title">Tarif konsultasi</h2>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tarif per sesi 60 menit (isi 0 untuk sesi gratis).</p>
                      </div>
                    </div>

                    <input
                      type="number"
                      className="jw-input"
                      value={form.tarif_sesi}
                      onChange={setField('tarif_sesi')}
                      min={0}
                      max={10000000}
                      step={1000}
                      inputMode="numeric"
                      required
                    />

                    {Number(form.tarif_sesi) > 0 && (
                      <dl className="pay-split">
                        <div>
                          <dt>Dibayar klien</dt>
                          <dd>{formatRupiah(Number(form.tarif_sesi))}</dd>
                        </div>
                        <div>
                          <dt>Komisi Jiwara ({KOMISI_PERSEN_PSIKOLOG}%)</dt>
                          <dd>{formatRupiah(Number(form.tarif_sesi) - netForPsychologist(form.tarif_sesi))}</dd>
                        </div>
                        <div>
                          <dt>Diterima per sesi</dt>
                          <dd>{formatRupiah(netForPsychologist(form.tarif_sesi))}</dd>
                        </div>
                      </dl>
                    )}
                  </section>

                  <section className="jw-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>Tampilkan di Cari Psikolog</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Matikan bila kamu sedang cuti atau tidak menerima klien baru.
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`jw-toggle ${form.status === 'ACTIVE' ? 'on' : ''}`}
                      onClick={() => {
                        setForm((f) => ({ ...f, status: f.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }));
                        setSuccess('');
                      }}
                      aria-pressed={form.status === 'ACTIVE'}
                      aria-label="Tampilkan di Cari Psikolog"
                    >
                      <span className="jw-toggle-knob" />
                    </button>
                  </section>
                  </>
                  )}

                  {showDocumentsStep && (
                  <section ref={documentsSectionRef} className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <FileBadge size={18} color="#4F7259" />
                      <div>
                        <h2 className="jw-section-title">Legalitas &amp; verifikasi</h2>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Wajib dilengkapi sebelum submit verifikasi. Dokumen hanya dilihat admin.</p>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>No. HIMPSI *</label>
                        <input
                          className="jw-input"
                          value={form.nomor_himpsi}
                          onChange={setField('nomor_himpsi')}
                          placeholder="Nomor anggota HIMPSI"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>No. SIPP *</label>
                        <input
                          className="jw-input"
                          value={form.nomor_sipp}
                          onChange={setField('nomor_sipp')}
                          placeholder="Nomor SIPP"
                          maxLength={50}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                        Link Dokumen Verifikasi (Google Drive) *
                      </label>
                      <div className="jw-alert info" style={{ marginBottom: 10, fontSize: 12 }}>
                        <span>
                          Unggah dokumen pendukung (STR / SIPP / Ijazah) ke <strong>Google Drive</strong>, ubah akses berbagi menjadi{' '}
                          <strong>Siapa saja yang memiliki link — Pelihat (View Only)</strong>, lalu tempel tautannya di bawah.
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <input
                          type="url"
                          className="jw-input"
                          style={{ flex: '1 1 280px' }}
                          value={form.dokumen_verifikasi_url}
                          onChange={setField('dokumen_verifikasi_url')}
                          placeholder="https://drive.google.com/file/d/..."
                          maxLength={500}
                        />
                        {docSafeUrl && (
                          <a
                            href={docSafeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="jw-btn-secondary jw-btn-sm"
                          >
                            <ExternalLink size={14} />
                            <span>Lihat file</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {licenseChanged && (
                      <div className="jw-alert warning">
                        <span>Mengubah data legalitas akan mengembalikan status ke Menunggu Verifikasi sementara.</span>
                      </div>
                    )}
                  </section>
                  )}

                  {success && (
                    <div className="jw-alert success">
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} /> {success}
                      </span>
                    </div>
                  )}

                  {showScheduleStep && standalone && (
                    <div ref={scheduleSectionRef}>
                      {profile ? (
                        <ScheduleManager profile={profile} onChanged={refreshOnboarding} />
                      ) : (
                        <div className="jw-card">
                          <h2 className="jw-section-title">Jadwal praktik mingguan</h2>
                          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>
                            Selesaikan Step 1 terlebih dahulu untuk menambahkan jadwal aktif.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {showSubmitStep && (
                    <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div>
                        <span className={`jw-badge ${(STATUS_META[activeStatus] || STATUS_META.DRAFT).cls}`}>
                          {(STATUS_META[activeStatus] || STATUS_META.DRAFT).label}
                        </span>
                        <h2 className="jw-section-title" style={{ marginTop: 8 }}>
                          Ringkasan &amp; Pengajuan Verifikasi
                        </h2>
                        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          Periksa kembali seluruh data yang sudah kamu isi sebelum mengirim ke admin untuk diverifikasi.
                        </p>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                        <div style={{ background: 'var(--bg-page)', borderRadius: 14, padding: 14 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>1. Profil Praktik</div>
                          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>{form.nama_profesional || '—'}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>{form.spesialisasi || '—'}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>{form.kota || '—'}</div>
                          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)', marginTop: 6 }}>
                            {Number(form.tarif_sesi) > 0
                              ? `${formatRupiah(Number(form.tarif_sesi))} (terima ${formatRupiah(netForPsychologist(form.tarif_sesi))})`
                              : 'Sesi Gratis'}
                          </div>
                        </div>

                        <div style={{ background: 'var(--bg-page)', borderRadius: 14, padding: 14 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>2. Legalitas &amp; Dokumen</div>
                          <div style={{ fontSize: 13, marginTop: 6 }}>
                            <strong>HIMPSI:</strong> {form.nomor_himpsi || '—'}
                          </div>
                          <div style={{ fontSize: 13, marginTop: 2 }}>
                            <strong>SIPP:</strong> {form.nomor_sipp || '—'}
                          </div>
                          {docSafeUrl && (
                            <a
                              href={docSafeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--primary)', marginTop: 8 }}
                            >
                              <ExternalLink size={13} />
                              <span>Lihat dokumen Google Drive</span>
                            </a>
                          )}
                        </div>

                        <div style={{ background: 'var(--bg-page)', borderRadius: 14, padding: 14 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>3. Jadwal Aktif</div>
                          {summarySchedules.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                              {DAY_NAMES.map((dayName, idx) => {
                                const daySlots = summarySchedules
                                  .filter((s) => s.hari === idx + 1)
                                  .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));
                                if (daySlots.length === 0) return null;
                                return (
                                  <div key={dayName} style={{ fontSize: 12.5, lineHeight: 1.45 }}>
                                    <strong style={{ color: 'var(--text-main)' }}>{dayName}:</strong>{' '}
                                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>
                                      {daySlots.map((s) => `${formatTime(s.jam_mulai)}–${formatTime(s.jam_selesai)}`).join(', ')}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <>
                              <div style={{ fontSize: 13, fontWeight: 700, color: onboarding?.has_active_schedule ? 'var(--primary)' : 'var(--accent)', marginTop: 6 }}>
                                {onboarding?.has_active_schedule ? 'Minimal 1 jadwal aktif terpenuhi' : 'Belum ada jadwal aktif'}
                              </div>
                              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                                Kamu tetap bisa mengubah jadwal kapan saja melalui menu Profil Praktik.
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {standalone ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      {activeStep === 'profile' && (
                        <button type="submit" className="jw-btn-primary" style={{ marginLeft: 'auto' }} disabled={saving}>
                          <Save size={16} />
                          <span>{saving ? 'Menyimpan…' : 'Simpan & Lanjut ke Step 2'}</span>
                          <ArrowRight size={16} />
                        </button>
                      )}

                      {activeStep === 'documents' && (
                        <>
                          <button type="button" className="jw-btn-secondary" onClick={() => handleJumpToStep('profile')} disabled={saving}>
                            <ArrowLeft size={16} />
                            <span>Kembali</span>
                          </button>
                          <button type="submit" className="jw-btn-primary" disabled={saving}>
                            <Save size={16} />
                            <span>{saving ? 'Menyimpan…' : 'Simpan & Lanjut ke Step 3'}</span>
                            <ArrowRight size={16} />
                          </button>
                        </>
                      )}

                      {activeStep === 'schedule' && (
                        <>
                          <button type="button" className="jw-btn-secondary" onClick={() => handleJumpToStep('documents')}>
                            <ArrowLeft size={16} />
                            <span>Kembali</span>
                          </button>
                          <button
                            type="button"
                            className="jw-btn-primary"
                            disabled={!isStep3Done}
                            onClick={() => handleJumpToStep('submit')}
                            title={!isStep3Done ? 'Tambahkan minimal 1 jadwal praktik aktif terlebih dahulu' : undefined}
                          >
                            <span>Lanjut ke Step 4</span>
                            <ArrowRight size={16} />
                          </button>
                        </>
                      )}

                      {activeStep === 'submit' && (
                        <>
                          {['NOT_STARTED', 'DRAFT', 'REJECTED'].includes(activeStatus) ? (
                            <button type="button" className="jw-btn-secondary" onClick={() => handleJumpToStep('schedule')} disabled={submittingOnboarding}>
                              <ArrowLeft size={16} />
                              <span>Kembali</span>
                            </button>
                          ) : (
                            <div />
                          )}
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            {['NOT_STARTED', 'DRAFT', 'REJECTED'].includes(activeStatus) && (
                              <button
                                type="button"
                                className="jw-btn-primary"
                                disabled={!(Boolean(onboarding?.can_submit) && Boolean(profile) && ['DRAFT', 'REJECTED'].includes(activeStatus) && !submittingOnboarding)}
                                onClick={handleSubmitOnboarding}
                              >
                                <Send size={16} />
                                <span>
                                  {submittingOnboarding
                                    ? 'Mengirim…'
                                    : activeStatus === 'REJECTED'
                                      ? 'Ajukan Ulang Verifikasi'
                                      : 'Kirim untuk Verifikasi'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              className={isStep4Done ? 'jw-btn-primary' : 'jw-btn-secondary'}
                              onClick={() => navigate('/dashboard')}
                            >
                              <span>Masuk ke Dashboard</span>
                              <ArrowRight size={16} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <button type="submit" className="jw-btn-primary" disabled={saving}>
                      <Save size={16} />
                      <span>{saving ? 'Menyimpan…' : profile ? 'Simpan perubahan' : 'Simpan Draf Profil'}</span>
                    </button>
                  )}
                </MainContainer>

                {!standalone && (
                  <aside ref={scheduleSectionRef} className="jw-rail-col">
                    {profile ? (
                      <ScheduleManager profile={profile} onChanged={refreshOnboarding} />
                    ) : (
                      <div className="jw-card">
                        <h2 className="jw-section-title">Jadwal praktik mingguan</h2>
                        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>
                          Simpan draf profil praktik terlebih dahulu untuk menambahkan minimal 1 jadwal aktif.
                        </p>
                      </div>
                    )}

                    <button type="button" className="jw-btn-secondary" onClick={() => navigate('/psikolog')}>
                      <Search size={16} />
                      <span>Lihat halaman Cari Psikolog</span>
                    </button>
                  </aside>
                )}
              </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
