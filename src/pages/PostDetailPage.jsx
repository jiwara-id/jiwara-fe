import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Send,
  Share2,
  Stethoscope,
  CornerDownRight,
  AlertCircle,
  Check,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import { PersonaAvatar } from '../components/komunitas/PostCard';
import ContentMenu from '../components/komunitas/ContentMenu';
import ReportModal from '../components/komunitas/ReportModal';
import {
  createAnswer,
  createComment,
  deleteAnswer,
  deleteComment,
  deletePost,
  getMyPersona,
  listAnswers,
  listComments,
  listPosts,
  relativeTime,
  toggleAnswerHug,
  togglePostHug,
} from '../service/forumService';
import { useToast } from '../context/ToastContext';

function CommentsBlock({ answer, now, persona, onReport, onCountChange }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listComments(answer.id_answer)
      .then((rows) => !cancelled && setComments(rows))
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [answer.id_answer]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      const created = await createComment(answer.id_answer, input);
      setComments((prev) => [...prev, created]);
      onCountChange(1);
      setInput('');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (comment) => {
    await deleteComment(comment.id_comment);
    setComments((prev) => prev.filter((c) => c.id_comment !== comment.id_comment));
    onCountChange(-1);
  };

  return (
    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {loading && <span style={{ fontSize: 12, color: 'var(--text-light)' }}>Memuat tanggapan…</span>}
      {comments.map((c) => (
        <div key={c.id_comment} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          <CornerDownRight size={14} color="#8A968E" style={{ marginTop: 4, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 12 }}>
                <strong>{c.persona?.nama_persona || 'Anonim'}</strong>
                {c.oleh_psikolog && <span className="jw-badge sage">Psikolog</span>}
                {c.milik_saya && <span className="jw-badge clay">Kamu</span>}
                <span style={{ color: 'var(--text-light)' }}>· {relativeTime(c.created_at, now)}</span>
              </div>
              <ContentMenu
                size={14}
                isMine={c.milik_saya}
                onDelete={() => handleDelete(c)}
                onReport={() => onReport({ type: 'ANSWER_COMMENT', id: c.id_comment })}
              />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{c.isi}</p>
          </div>
        </div>
      ))}

      {persona && (
        <form onSubmit={handleSend} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="jw-input"
            style={{ minHeight: 38, fontSize: 12.5 }}
            placeholder={`Tanggapi sebagai ${persona.nama_persona}…`}
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            className="jw-btn-primary jw-btn-sm"
            style={{ minHeight: 38, padding: '0 12px' }}
            disabled={!input.trim() || sending}
          >
            <Send size={14} />
          </button>
        </form>
      )}
    </div>
  );
}

export default function PostDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [post, setPost] = useState(location.state?.post || null);
  const [related, setRelated] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [persona, setPersona] = useState(null);
  const [loadingPost, setLoadingPost] = useState(!location.state?.post);
  const [loadingAnswers, setLoadingAnswers] = useState(true);
  const [error, setError] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    getMyPersona().then((p) => !cancelled && setPersona(p)).catch(() => {});

    listAnswers(id)
      .then((rows) => !cancelled && setAnswers(rows))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoadingAnswers(false));

    listPosts({ sort: 'terbaru' })
      .then((rows) => {
        if (cancelled) return;
        const found = rows.find((p) => String(p.id_post) === String(id));
        if (found) setPost((prev) => prev || found);
        setRelated(rows.filter((p) => String(p.id_post) !== String(id)).slice(0, 3));
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoadingPost(false));

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleHugPost = async () => {
    if (!post) return;
    try {
      const res = await togglePostHug(post.id_post);
      setPost((p) => ({ ...p, sudah_dipeluk: res.dipeluk, jumlah_peluk: res.jumlah_peluk }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeletePost = async () => {
    if (!post) return;
    try {
      await deletePost(post.id_post);
      showToast('Cerita dihapus.');
      navigate('/komunitas', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || sendingReply || !post) return;
    setSendingReply(true);
    try {
      const created = await createAnswer(post.id_post, replyText);
      setAnswers((prev) => [...prev, created]);
      setPost((p) => (p ? { ...p, jumlah_balasan: (p.jumlah_balasan || 0) + 1 } : p));
      setReplyText('');
      showToast('Balasan yang menguatkan terkirim.');
    } catch (err) {
      showToast(err.message || 'Gagal mengirim balasan.', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleHugAnswer = async (ans) => {
    try {
      const res = await toggleAnswerHug(ans.id_answer);
      setAnswers((prev) =>
        prev.map((a) =>
          a.id_answer === ans.id_answer
            ? { ...a, sudah_dipeluk: res.dipeluk, jumlah_peluk: res.jumlah_peluk }
            : a
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAnswer = async (ans) => {
    try {
      await deleteAnswer(ans.id_answer);
      setAnswers((prev) => prev.filter((a) => a.id_answer !== ans.id_answer));
      setPost((p) => (p ? { ...p, jumlah_balasan: Math.max(0, (p.jumlah_balasan || 1) - 1) } : p));
      showToast('Balasan dihapus.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Tautan cerita disalin.');
  };

  const personaName = post?.persona?.nama_persona || 'Anonim';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Cerita"
        subtitle={post ? `Ruang Cerita · Anonim · ${relativeTime(post.created_at, now)}` : 'Ruang Cerita · Anonim'}
        backTo="/komunitas"
        rightAction={
          post ? (
            <ContentMenu
              isMine={post.milik_saya}
              onDelete={handleDeletePost}
              onReport={() => setReportTarget({ type: 'POST', id: post.id_post })}
            />
          ) : null
        }
      />

      <main className="jw-content no-bottom-nav" style={{ paddingBottom: 92 }}>
        {loadingPost && !post ? (
          <div className="jw-skeleton" style={{ height: 260 }} />
        ) : !post ? (
          <div className="jw-empty-card">
            <AlertCircle size={28} color="#C4704F" />
            <h2 className="jw-display" style={{ fontSize: 18 }}>Cerita tidak ditemukan</h2>
            <button type="button" className="jw-btn-primary jw-btn-sm" onClick={() => navigate('/komunitas')}>
              Kembali ke Ruang Cerita
            </button>
          </div>
        ) : (
          <div className="jw-two-col">
            {/* Main Column */}
            <div className="jw-main-col">
              <article className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <PersonaAvatar name={personaName} size={44} />
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-main)' }}>
                      {personaName.startsWith('Anonim') ? personaName : `Anonim · ${personaName}`}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                      {relativeTime(post.created_at, now)}
                      {post.kategori ? ` · ${post.kategori.nama_kategori}` : ''}
                    </div>
                  </div>
                </div>

                {post.kategori && (
                  <div>
                    <span className="jw-badge clay">{post.kategori.nama_kategori}</span>
                  </div>
                )}

                {post.judul && !post.isi.startsWith(post.judul.replace(/…$/, '')) && (
                  <h2 className="jw-display" style={{ fontSize: 20 }}>{post.judul}</h2>
                )}

                <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-main)', whiteSpace: 'pre-line' }}>
                  {post.isi}
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-color)',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <button
                      type="button"
                      onClick={handleHugPost}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 700,
                        color: post.sudah_dipeluk ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      <Heart size={18} color="#C4704F" fill={post.sudah_dipeluk ? '#C4704F' : 'none'} />
                      <span>{post.jumlah_peluk} peluk</span>
                    </button>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--text-muted)' }}>
                      <MessageCircle size={18} color="#8A968E" />
                      <span>{post.jumlah_balasan} balasan</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleShare}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                  >
                    <Share2 size={15} />
                    <span>Bagikan</span>
                  </button>
                </div>
              </article>

              {/* Replies */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <h2 className="jw-section-title">Balasan ({answers.length})</h2>
              </div>

              {error && (
                <div className="jw-alert error">
                  <span>{error}</span>
                </div>
              )}

              {loadingAnswers ? (
                <div className="jw-skeleton" style={{ height: 120 }} />
              ) : answers.length === 0 ? (
                <div className="jw-card-sm" style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 13 }}>
                  Belum ada balasan empati. Jadilah yang pertama memberi penguatan.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {answers.map((ans) => {
                    const isMine = ans.milik_saya;
                    return (
                      <div
                        key={ans.id_answer}
                        className="jw-card-sm"
                        style={{
                          background: isMine ? 'var(--primary-light)' : 'var(--bg-card)',
                          borderColor: isMine ? 'var(--primary-border)' : 'var(--border-color)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <PersonaAvatar
                            name={isMine ? 'Kamu' : ans.persona?.nama_persona}
                            size={34}
                            warm={!isMine}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 13, fontWeight: 700 }}>
                                  {isMine ? 'Kamu' : ans.persona?.nama_persona || 'Anonim'}
                                </span>
                                {ans.oleh_psikolog && (
                                  <span className="jw-badge sage">
                                    <Stethoscope size={11} /> Psikolog
                                  </span>
                                )}
                                <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                                  {relativeTime(ans.created_at, now)}
                                </span>
                              </div>
                              <ContentMenu
                                size={15}
                                isMine={isMine}
                                onDelete={() => handleDeleteAnswer(ans)}
                                onReport={() => setReportTarget({ type: 'ANSWER', id: ans.id_answer })}
                              />
                            </div>

                            <p style={{ fontSize: 13.5, color: 'var(--text-main)', marginTop: 6, lineHeight: 1.55 }}>
                              {ans.isi}
                            </p>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
                              <button
                                type="button"
                                onClick={() => handleHugAnswer(ans)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: ans.sudah_dipeluk ? 'var(--accent)' : 'var(--text-muted)',
                                }}
                              >
                                <Heart size={14} color="#C4704F" fill={ans.sudah_dipeluk ? '#C4704F' : 'none'} />
                                <span>{ans.jumlah_peluk || 0}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setOpenCommentsId((cur) => (cur === ans.id_answer ? null : ans.id_answer))
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: 'var(--text-muted)',
                                }}
                              >
                                <MessageCircle size={14} />
                                <span>
                                  {ans.jumlah_komentar > 0 ? `${ans.jumlah_komentar} tanggapan` : 'Tanggapi'}
                                </span>
                              </button>
                            </div>

                            {openCommentsId === ans.id_answer && (
                              <CommentsBlock
                                answer={ans}
                                now={now}
                                persona={persona}
                                onReport={setReportTarget}
                                onCountChange={(delta) =>
                                  setAnswers((prev) =>
                                    prev.map((x) =>
                                      x.id_answer === ans.id_answer
                                        ? { ...x, jumlah_komentar: (x.jumlah_komentar || 0) + delta }
                                        : x
                                    )
                                  )
                                }
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Reply Composer */}
              <form
                onSubmit={handleSendReply}
                className="jw-card-sm jw-reply-composer"
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}
              >
                <PersonaAvatar name={persona?.nama_persona || 'A'} size={34} />
                <input
                  type="text"
                  className="jw-input"
                  style={{ borderRadius: 9999 }}
                  placeholder={
                    persona
                      ? 'Tulis balasan yang menguatkan…'
                      : 'Buat nama anonim di Ruang Cerita untuk membalas'
                  }
                  value={replyText}
                  disabled={!persona || sendingReply}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button
                  type="submit"
                  className="jw-icon-btn"
                  style={{ background: 'var(--primary)', borderColor: 'var(--primary)', color: '#FFFFFF' }}
                  disabled={!persona || !replyText.trim() || sendingReply}
                  aria-label="Kirim balasan"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>

            {/* Right Rail (Desktop) */}
            <aside className="jw-rail-col">
              <div className="jw-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <PersonaAvatar name={personaName} size={50} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>
                      {personaName.startsWith('Anonim') ? personaName : `Anonim · ${personaName}`}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Penulis cerita anonim</div>
                  </div>
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 12, lineHeight: 1.55 }}>
                  Identitas penulis disamarkan agar semua orang dapat bercerita dengan aman dan jujur.
                </p>
              </div>

              {related.length > 0 && (
                <div className="jw-card">
                  <h2 className="jw-section-title" style={{ marginBottom: 12 }}>Cerita serupa</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {related.map((r, i) => (
                      <button
                        key={r.id_post}
                        type="button"
                        onClick={() => navigate(`/komunitas/${r.id_post}`, { state: { post: r } })}
                        style={{ display: 'flex', alignItems: 'stretch', gap: 10, textAlign: 'left' }}
                      >
                        <span
                          style={{
                            width: 5,
                            borderRadius: 9999,
                            background: i % 2 === 0 ? 'var(--primary-light)' : 'var(--accent-soft)',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: 'var(--text-main)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {r.judul || r.isi.slice(0, 48)}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                            {r.persona?.nama_persona || 'Anonim'}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="jw-card">
                <h2 className="jw-section-title">Ruang aman bersama</h2>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                  Hormati privasi. Jangan bagikan identitas siapa pun di luar ruang ini.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12, fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                  <Check size={14} />
                  <span>Dimoderasi komunitas &amp; tim Jiwara</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      {reportTarget && <ReportModal target={reportTarget} onClose={() => setReportTarget(null)} />}

      <style>{`
        @media (max-width: 1023px) {
          .jw-reply-composer {
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 40;
            border-radius: 0 !important;
            border-left: none !important;
            border-right: none !important;
            border-bottom: none !important;
            padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)) !important;
          }
        }
      `}</style>
    </div>
  );
}
