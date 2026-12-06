import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Bell,
  ShieldCheck,
  Palette,
  Camera,
  Trash2,
  AlertCircle,
  Save,
  Sun,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import { updateProfileService } from '../service/authService';
import { getMyPsychologistProfile } from '../service/psychologistService';
import {
  PROFILE_IMAGE_BUCKET,
  PROFILE_IMAGE_MAX_BYTES,
  PROFILE_IMAGE_TYPES,
  uploadFile,
} from '../service/storageService';
import { useToast } from '../context/ToastContext';

const PREF_STORAGE_KEY = 'jiwara_prefs_v1';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREF_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    remindCheckin: true,
    remindSession: true,
    notifyCommunity: true,
    anonCommunity: true,
    shareProgress: true,
  };
}

const initialOf = (name = '') => (name.trim()[0] || 'A').toUpperCase();

export default function SettingsPage({ user, onUpdateUser }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const activeSection = searchParams.get('tab') || 'profil';

  const [name, setName] = useState(user?.name || 'Pengguna');
  const [email] = useState(user?.email || 'anggota@jiwara.id');
  const [city, setCity] = useState(user?.city || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [syncedUser, setSyncedUser] = useState(user);
  const [pendingFile, setPendingFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [prefs, setPrefs] = useState(loadPrefs);
  const fileInputRef = useRef(null);

  if (user && user !== syncedUser) {
    setSyncedUser(user);
    setName(user.name || 'Pengguna');
    setAvatar(user.avatar || '');
    setCity(user.city || '');
  }

  useEffect(() => {
    if (user?.city) return undefined;
    let cancelled = false;
    getMyPsychologistProfile()
      .then((practice) => {
        if (!cancelled && practice?.kota) {
          setCity((prev) => prev || practice.kota);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.city]);

  useEffect(() => {
    if (!avatar.startsWith('blob:')) return undefined;
    return () => URL.revokeObjectURL(avatar);
  }, [avatar]);

  const togglePref = (key) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    if (!PROFILE_IMAGE_TYPES.includes(file.type)) {
      setError('Format foto harus PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > PROFILE_IMAGE_MAX_BYTES) {
      setError('Ukuran file foto maksimal 5MB.');
      return;
    }
    setPendingFile(file);
    setAvatar(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      const avatarUrl = pendingFile ? await uploadFile(PROFILE_IMAGE_BUCKET, pendingFile) : avatar;
      const updatedUser = await updateProfileService({
        name,
        avatar: avatarUrl || null,
        city: city || null,
      });
      setPendingFile(null);
      setAvatar(updatedUser.avatar || '');
      onUpdateUser?.(updatedUser);
      try {
        localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs));
      } catch {
        // ignore
      }
      showToast('Perubahan pengaturan tersimpan.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan perubahan profil.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const subNav = [
    { id: 'profil', label: 'Profil', icon: User },
    { id: 'notifikasi', label: 'Notifikasi', icon: Bell },
    { id: 'privasi', label: 'Privasi', icon: ShieldCheck },
    { id: 'tampilan', label: 'Tampilan', icon: Palette },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Pengaturan"
        subtitle="Akun, notifikasi, privasi, dan tampilan."
        backTo="/profil"
      />

      <main className="jw-content no-bottom-nav">
        <div className="jw-settings-grid">
          {/* Desktop Left Sub-Nav */}
          <aside className="jw-card jw-settings-nav" style={{ padding: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {subNav.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`jw-nav-item ${active ? 'active' : ''}`}
                    onClick={() => setSearchParams({ tab: item.id })}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="jw-sidebar-divider" />
            <div style={{ padding: '4px 10px' }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>Butuh bantuan?</div>
              <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                Layanan dukungan &amp; krisis 24 jam
              </div>
              <button
                type="button"
                onClick={() => navigate('/krisis')}
                style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', marginTop: 8 }}
              >
                Buka pusat bantuan →
              </button>
            </div>
          </aside>

          {/* Right Form Sections */}
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && (
              <div className="jw-alert error">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} /> {error}
                </span>
              </div>
            )}

            {/* Akun */}
            <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h2 className="jw-section-title">Profil akun</h2>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  Informasi ini terlihat oleh psikolog yang kamu hubungi.
                </p>
              </div>

              {/* Avatar Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                {avatar ? (
                  <img src={avatar} alt="Avatar" className="jw-avatar" style={{ width: 64, height: 64 }} />
                ) : (
                  <span className="jw-avatar" style={{ width: 64, height: 64, fontSize: 22 }}>
                    {initialOf(name)}
                  </span>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="jw-btn-secondary jw-btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={15} />
                    <span>{avatar ? 'Ubah foto' : 'Unggah foto'}</span>
                  </button>
                  {avatar && (
                    <button
                      type="button"
                      className="jw-btn-danger-outline jw-btn-sm"
                      onClick={() => {
                        setPendingFile(null);
                        setAvatar('');
                      }}
                    >
                      <Trash2 size={14} />
                      <span>Hapus</span>
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={PROFILE_IMAGE_TYPES.join(',')}
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                <div>
                  <label htmlFor="st-name" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                    Nama lengkap
                  </label>
                  <input
                    id="st-name"
                    type="text"
                    className="jw-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="st-email" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                    Email
                  </label>
                  <input
                    id="st-email"
                    type="email"
                    className="jw-input"
                    value={email}
                    disabled
                    readOnly
                    style={{ opacity: 0.75, cursor: 'not-allowed' }}
                  />
                  <span style={{ display: 'block', fontSize: 11.5, color: 'var(--text-light)', marginTop: 4 }}>
                    Email permanen sesuai akun pendaftar dan tidak dapat diubah.
                  </span>
                </div>

                <div>
                  <label htmlFor="st-city" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                    Kota
                  </label>
                  <input
                    id="st-city"
                    type="text"
                    className="jw-input"
                    placeholder="Contoh: Jakarta Selatan"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>

                <div>
                  <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Peran akun</span>
                  <div style={{ paddingTop: 8 }}>
                    <span className="jw-badge sage">
                      {user?.role === 'doctor' ? 'Psikolog Terverifikasi' : 'Pengguna Jiwara'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Notifikasi */}
            <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 className="jw-section-title">Notifikasi</h2>

              {[
                { key: 'remindCheckin', title: 'Pengingat check-in', sub: 'Setiap hari pukul 08.00 WIB' },
                { key: 'remindSession', title: 'Pengingat sesi', sub: '30 menit sebelum jadwal konseling' },
                { key: 'notifyCommunity', title: 'Aktivitas komunitas', sub: 'Balasan dan peluk baru pada ceritamu' },
              ].map((row, idx) => (
                <React.Fragment key={row.key}>
                  {idx > 0 && <div style={{ height: 1, background: 'var(--border-color)' }} />}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{row.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{row.sub}</div>
                    </div>
                    <button
                      type="button"
                      className={`jw-toggle ${prefs[row.key] ? 'on' : ''}`}
                      onClick={() => togglePref(row.key)}
                      aria-pressed={prefs[row.key]}
                      aria-label={row.title}
                    >
                      <span className="jw-toggle-knob" />
                    </button>
                  </div>
                </React.Fragment>
              ))}
            </section>

            {/* Privasi */}
            <section className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 className="jw-section-title">Privasi</h2>

              {[
                { key: 'anonCommunity', title: 'Anonim di komunitas', sub: 'Sembunyikan identitasmu di ruang cerita.' },
                { key: 'shareProgress', title: 'Bagikan progres dengan psikolog', sub: 'Bantu sesi lebih terarah dan personal.' },
              ].map((row, idx) => (
                <React.Fragment key={row.key}>
                  {idx > 0 && <div style={{ height: 1, background: 'var(--border-color)' }} />}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{row.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{row.sub}</div>
                    </div>
                    <button
                      type="button"
                      className={`jw-toggle ${prefs[row.key] ? 'on' : ''}`}
                      onClick={() => togglePref(row.key)}
                      aria-pressed={prefs[row.key]}
                      aria-label={row.title}
                    >
                      <span className="jw-toggle-knob" />
                    </button>
                  </div>
                </React.Fragment>
              ))}
            </section>

            {/* Tampilan & Save */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
              <div className="jw-card-sm" style={{ flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9999,
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Sun size={18} />
                </span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>Tema hangat · Bumi Hangat</div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Sage, krem, terakota</div>
                </div>
              </div>

              <button type="submit" className="jw-btn-primary" style={{ minWidth: 220 }} disabled={isSubmitting}>
                <Save size={16} />
                <span>{isSubmitting ? 'Menyimpan…' : 'Simpan perubahan'}</span>
              </button>
            </div>
          </form>
        </div>
      </main>

      <style>{`
        .jw-settings-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        .jw-settings-nav {
          display: none;
        }
        @media (min-width: 1024px) {
          .jw-settings-grid {
            grid-template-columns: 260px minmax(0, 1fr);
            gap: 20px;
            align-items: start;
          }
          .jw-settings-nav {
            display: block;
          }
        }
      `}</style>
    </div>
  );
}
