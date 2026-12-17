import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PenLine,
  Search,
  RefreshCw,
  Dices,
  AlertCircle,
  Check,
  ShieldCheck,
  PhoneCall,
  X,
  Users,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import PostCard, { PersonaAvatar } from '../components/komunitas/PostCard';
import ReportModal from '../components/komunitas/ReportModal';
import BottomSheetModal from '../components/common/BottomSheetModal';
import {
  PAGE_SIZE,
  createPersona,
  createPost,
  deletePost,
  getForumStats,
  getMyPersona,
  listCategories,
  listPosts,
  randomPersonaName,
  renamePersona,
} from '../service/forumService';
import { useToast } from '../context/ToastContext';

const ALL = 'ALL';

export default function KomunitasPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [persona, setPersona] = useState(null);
  const [personaLoaded, setPersonaLoaded] = useState(false);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [topic, setTopic] = useState(ALL);
  const [sort, setSort] = useState('terbaru');
  const [search, setSearch] = useState('');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [reportTarget, setReportTarget] = useState(null);

  // Composer sheet state
  const [composerOpen, setComposerOpen] = useState(false);
  const [personaNameDraft, setPersonaNameDraft] = useState(() => randomPersonaName());
  const [savingPersona, setSavingPersona] = useState(false);
  const [categoryId, setCategoryId] = useState(null);
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [posting, setPosting] = useState(false);
  const [composerError, setComposerError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getMyPersona()
      .then((p) => !cancelled && setPersona(p))
      .catch(() => {})
      .finally(() => !cancelled && setPersonaLoaded(true));
    listCategories()
      .then((rows) => !cancelled && setCategories(rows))
      .catch(() => {});
    getForumStats()
      .then((s) => !cancelled && setStats(s))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    listPosts({ categoryId: topic === ALL ? null : topic, sort })
      .then((rows) => {
        if (cancelled) return;
        setPosts(rows);
        setHasMore(rows.length === PAGE_SIZE);
        setError('');
        setNow(Date.now());
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [topic, sort, reloadKey]);

  const changeFeed = (update) => {
    setLoading(true);
    update();
  };

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const rows = await listPosts({
        categoryId: topic === ALL ? null : topic,
        sort,
        offset: posts.length,
      });
      setPosts((prev) => [...prev, ...rows.filter((r) => !prev.some((p) => p.id_post === r.id_post))]);
      setHasMore(rows.length === PAGE_SIZE);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleCreatePersona = async (e) => {
    e.preventDefault();
    if (!personaNameDraft.trim()) {
      setComposerError('Nama persona belum dibuat. Coba tekan Acak ulang.');
      return;
    }
    setSavingPersona(true);
    setComposerError('');
    try {
      const created = await createPersona(personaNameDraft);
      setPersona(created);
      setStats((s) => (s ? { ...s, jumlah_anggota: s.jumlah_anggota + 1 } : s));
      showToast('Persona anonimmu siap digunakan.');
    } catch (err) {
      setComposerError(err.message);
    } finally {
      setSavingPersona(false);
    }
  };

  const handleRenamePersona = async () => {
    try {
      const updated = await renamePersona(randomPersonaName());
      setPersona(updated);
      showToast(`Nama anonim diperbarui menjadi ${updated.nama_persona}`);
    } catch (err) {
      setComposerError(err.message);
    }
  };

  const handleSubmitPost = async (e) => {
    e.preventDefault();
    if (!isi.trim() || posting) return;
    setPosting(true);
    setComposerError('');
    try {
      const created = await createPost({ categoryId, judul, isi });
      setNow(Date.now());
      if (topic === ALL || topic === created.id_category) {
        setPosts((prev) => [created, ...prev]);
      }
      setStats((s) => (s ? { ...s, jumlah_cerita: s.jumlah_cerita + 1 } : s));
      setJudul('');
      setIsi('');
      setComposerOpen(false);
      showToast('Ceritamu berhasil dibagikan secara anonim.');
    } catch (err) {
      setComposerError(err.message);
    } finally {
      setPosting(false);
    }
  };

  const updatePost = (updated) =>
    setPosts((prev) => prev.map((p) => (p.id_post === updated.id_post ? updated : p)));

  const handleDelete = async (post) => {
    try {
      await deletePost(post.id_post);
      setPosts((prev) => prev.filter((p) => p.id_post !== post.id_post));
      setStats((s) => (s ? { ...s, jumlah_cerita: Math.max(0, s.jumlah_cerita - 1) } : s));
      showToast('Cerita dihapus.');
    } catch (err) {
      showToast(err.message || 'Gagal menghapus cerita.', 'error');
    }
  };

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) =>
      [p.judul, p.isi, p.kategori?.nama_kategori, p.persona?.nama_persona]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [posts, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Ruang Cerita"
        subtitle="Anonim, aman, saling menguatkan."
        rightAction={
          <button
            type="button"
            className="jw-btn-primary jw-btn-sm"
            onClick={() => setComposerOpen(true)}
            style={{ borderRadius: 12 }}
          >
            <PenLine size={16} />
            <span>Tulis cerita</span>
          </button>
        }
      />

      <main className="jw-content">
        <div className="jw-two-col">
          {/* Left Main Feed */}
          <div className="jw-main-col">
            {/* Search & Sort */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="jw-search-bar" style={{ flex: '1 1 220px' }}>
                <Search size={17} color="#8A968E" />
                <input
                  type="text"
                  placeholder="Cari cerita atau topik…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button type="button" onClick={() => setSearch('')} aria-label="Hapus pencarian">
                    <X size={15} color="#8A968E" />
                  </button>
                )}
              </div>

              <div className="jw-tabs" style={{ flexShrink: 0 }}>
                <button
                  type="button"
                  className={`jw-tab-btn ${sort === 'terbaru' ? 'active' : ''}`}
                  style={{ padding: '6px 12px', minHeight: 34, fontSize: 12 }}
                  onClick={() => sort !== 'terbaru' && changeFeed(() => setSort('terbaru'))}
                >
                  Terbaru
                </button>
                <button
                  type="button"
                  className={`jw-tab-btn ${sort === 'populer' ? 'active' : ''}`}
                  style={{ padding: '6px 12px', minHeight: 34, fontSize: 12 }}
                  onClick={() => sort !== 'populer' && changeFeed(() => setSort('populer'))}
                >
                  Populer
                </button>
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="jw-chips-scroll" role="tablist" aria-label="Filter topik">
              {[{ id_category: ALL, nama_kategori: 'Semua' }, ...categories].map((cat) => (
                <button
                  key={cat.id_category}
                  type="button"
                  className={`jw-chip ${topic === cat.id_category ? 'active' : ''}`}
                  onClick={() => topic !== cat.id_category && changeFeed(() => setTopic(cat.id_category))}
                  aria-pressed={topic === cat.id_category}
                >
                  {cat.nama_kategori}
                </button>
              ))}
            </div>

            {error && (
              <div className="jw-alert error">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </span>
                <button
                  type="button"
                  style={{ fontWeight: 700, textDecoration: 'underline' }}
                  onClick={() => changeFeed(() => setReloadKey((k) => k + 1))}
                >
                  Coba lagi
                </button>
              </div>
            )}

            {/* Feed */}
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="jw-skeleton" style={{ height: 170 }} />
                <div className="jw-skeleton" style={{ height: 170 }} />
                <div className="jw-skeleton" style={{ height: 170 }} />
              </div>
            ) : visiblePosts.length === 0 ? (
              <div className="jw-empty-card">
                <div className="jw-empty-illustration">
                  <Users size={28} />
                </div>
                <h2 className="jw-display" style={{ fontSize: 18 }}>
                  {topic === ALL ? 'Belum ada cerita' : 'Belum ada cerita di topik ini'}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 340 }}>
                  Jadilah yang pertama berbagi — ceritamu bisa menguatkan orang lain tanpa perlu membuka identitas.
                </p>
                <button
                  type="button"
                  className="jw-btn-primary jw-btn-sm"
                  onClick={() => setComposerOpen(true)}
                >
                  <PenLine size={15} />
                  <span>Tulis cerita pertama</span>
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {visiblePosts.map((post) => (
                  <PostCard
                    key={post.id_post}
                    post={post}
                    now={now}
                    categories={categories}
                    onChange={updatePost}
                    onDelete={handleDelete}
                    onReport={setReportTarget}
                  />
                ))}
              </div>
            )}

            {hasMore && !loading && !search && (
              <button
                type="button"
                className="jw-btn-secondary"
                style={{ width: '100%' }}
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                <RefreshCw size={15} />
                <span>{loadingMore ? 'Memuat…' : 'Muat cerita lainnya'}</span>
              </button>
            )}
          </div>

          {/* Right Rail (Desktop) */}
          <aside className="jw-rail-col">
            {/* Topik Hangat */}
            {categories.length > 0 && (
              <div className="jw-card">
                <h2 className="jw-section-title" style={{ marginBottom: 12 }}>Topik hangat</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {categories.slice(0, 4).map((cat, i) => (
                    <button
                      key={cat.id_category}
                      type="button"
                      onClick={() => changeFeed(() => setTopic(cat.id_category))}
                      style={{
                        background: i % 2 === 0 ? 'var(--primary-light)' : 'var(--accent-soft)',
                        borderRadius: 14,
                        padding: 14,
                        textAlign: 'left',
                        border: topic === cat.id_category ? '1.5px solid var(--primary)' : '1px solid transparent',
                      }}
                    >
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                        {cat.nama_kategori}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                        Lihat cerita →
                      </div>
                    </button>
                  ))}
                </div>
                {stats && (
                  <p style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 12 }}>
                    {stats.jumlah_anggota.toLocaleString('id-ID')} jiwa terhubung ·{' '}
                    {stats.jumlah_cerita.toLocaleString('id-ID')} cerita dibagikan
                  </p>
                )}
              </div>
            )}

            {/* Crisis Card */}
            <div className="jw-card-clay">
              <h2 className="jw-section-title">Butuh bantuan sekarang?</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>
                Layanan krisis 119 siap 24 jam, gratis dan rahasia.
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <a href="tel:119" className="jw-btn-crisis" style={{ minHeight: 44, flex: 1 }}>
                  <PhoneCall size={15} />
                  <span>Hubungi 119</span>
                </a>
                <button
                  type="button"
                  className="jw-btn-secondary jw-btn-sm"
                  style={{ borderColor: 'transparent', minHeight: 44 }}
                  onClick={() => navigate('/krisis')}
                >
                  Bantuan
                </button>
              </div>
            </div>

            {/* Guide Card */}
            <div className="jw-card">
              <h2 className="jw-section-title" style={{ marginBottom: 12 }}>Jaga ruang tetap aman</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  'Cerita tanpa nama asli',
                  'Tidak menghakimi perasaan siapa pun',
                  'Laporkan konten yang menyakitkan',
                ].map((rule) => (
                  <div key={rule} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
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
                    <span>{rule}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Write Story Sheet / Modal */}
      <BottomSheetModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        title={persona ? 'Tulis cerita anonim' : 'Pilih nama anonimmu'}
        subtitle="Identitas aslimu selalu disembunyikan dari anggota lain."
        maxWidth={640}
      >
        {!personaLoaded ? (
          <div className="jw-skeleton" style={{ height: 140 }} />
        ) : !persona ? (
          <form onSubmit={handleCreatePersona} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <PersonaAvatar name={personaNameDraft} size={44} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{personaNameDraft}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nama samaran di Ruang Cerita</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <div
                className="jw-input"
                role="textbox"
                aria-readonly="true"
                aria-label="Nama persona otomatis"
                tabIndex={-1}
                style={{ display: 'flex', alignItems: 'center', flex: 1 }}
              >
                {personaNameDraft}
              </div>
              <button
                type="button"
                className="jw-btn-secondary"
                onClick={() => setPersonaNameDraft(randomPersonaName())}
              >
                <Dices size={16} />
                <span>Acak ulang</span>
              </button>
            </div>

            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Nama dibuat otomatis supaya identitasmu tetap samaran. Kamu tidak bisa menulis nama sendiri.
            </p>

            {composerError && (
              <div className="jw-alert error">
                <span>{composerError}</span>
              </div>
            )}

            <button type="submit" className="jw-btn-primary" disabled={savingPersona}>
              {savingPersona ? 'Menyimpan…' : 'Simpan nama & lanjutkan'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmitPost} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <PersonaAvatar name={persona.nama_persona} size={38} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>Anonim · {persona.nama_persona}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>Dimoderasi tim Jiwara</div>
                </div>
              </div>
              <button
                type="button"
                className="jw-btn-ghost jw-btn-sm"
                onClick={handleRenamePersona}
                title="Ganti nama anonim"
              >
                <RefreshCw size={13} />
                <span>Acak nama</span>
              </button>
            </div>

            {categories.length > 0 && (
              <div>
                <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Topik</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className={`jw-chip-soft ${categoryId === null ? 'selected' : ''}`}
                    onClick={() => setCategoryId(null)}
                  >
                    Umum
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id_category}
                      type="button"
                      className={`jw-chip-soft clay ${categoryId === cat.id_category ? 'selected' : ''}`}
                      onClick={() => setCategoryId(cat.id_category)}
                    >
                      {cat.nama_kategori}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <input
              className="jw-input"
              placeholder="Judul singkat (opsional)"
              value={judul}
              maxLength={200}
              onChange={(e) => setJudul(e.target.value)}
            />

            <textarea
              className="jw-textarea"
              rows={5}
              maxLength={5000}
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Ceritakan apa yang kamu rasakan hari ini…"
              required
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--text-light)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldCheck size={13} color="#4F7259" /> Identitas asli tetap aman
              </span>
              <span>{isi.length}/5000</span>
            </div>

            {composerError && (
              <div className="jw-alert error">
                <span>{composerError}</span>
              </div>
            )}

            <button type="submit" className="jw-btn-primary" disabled={!isi.trim() || posting}>
              {posting ? 'Mengirim…' : 'Bagikan cerita anonim'}
            </button>
          </form>
        )}
      </BottomSheetModal>

      {reportTarget && <ReportModal target={reportTarget} onClose={() => setReportTarget(null)} />}
    </div>
  );
}
