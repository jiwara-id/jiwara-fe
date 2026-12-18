import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  RotateCw,
  Search,
  Check,
  CheckCheck,
  Lock,
  Send,
  AlertCircle,
  CalendarCheck,
  MessageSquare,
  Link2,
  ArrowLeft,
  Video,
  X,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import {
  counterpartOf,
  dayKey,
  formatDayLabel,
  formatListTime,
  formatTime,
  listConversations,
  listMessages,
  markConversationRead,
  sendMessage,
  splitLinks,
} from '../service/chatService';
import { formatAppointmentRange, listMyAppointments } from '../service/appointmentService';
import { useDashboardNav } from '../context/DashboardNavContext';

const LIST_POLL_MS = 15000;
const MESSAGE_POLL_MS = 5000;

const USER_QUICK_REPLIES = ['Aku siap', 'Boleh mulai', 'Terima kasih'];
const PSYCHOLOGIST_TEMPLATES = [
  { label: 'Tautan sesi', icon: Link2, text: 'Berikut tautan sesi online kita: ' },
  {
    label: 'Pengingat',
    icon: CalendarCheck,
    text: 'Mohon bergabung 5–10 menit sebelum sesi dimulai, di tempat yang tenang dan nyaman ya.',
  },
];

const initialOf = (name = '') => {
  const clean = name.replace(/^(dr\.|drs\.)\s*/i, '').trim();
  return (clean[0] || name.trim()[0] || 'A').toUpperCase();
};

function MessageText({ text }) {
  return splitLinks(text).map((part, i) =>
    part.isLink ? (
      <a
        key={i}
        href={part.text}
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'underline', fontWeight: 600 }}
      >
        {part.text}
      </a>
    ) : (
      <React.Fragment key={i}>{part.text}</React.Fragment>
    )
  );
}

function ChatWindow({ conversation, userId, nextSession, onSeen, onSent, onBackToList }) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  const conversationId = conversation.id_conversation;
  const active = counterpartOf(conversation, userId);

  const scrollToBottom = () =>
    requestAnimationFrame(() => {
      if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    });

  useEffect(() => {
    let cancelled = false;
    let lastCount = -1;

    const load = (initial) =>
      listMessages(conversationId)
        .then((rows) => {
          if (cancelled) return;
          setMessages(rows);
          if (initial || rows.some((m) => !m.is_read && m.id_sender !== userId)) {
            markConversationRead(conversationId).catch(() => {});
            onSeen(conversationId);
          }
          if (rows.length !== lastCount) {
            lastCount = rows.length;
            scrollToBottom();
          }
        })
        .catch((err) => {
          if (!cancelled && initial) setError(err.message);
        })
        .finally(() => {
          if (!cancelled && initial) setLoading(false);
        });

    load(true);
    const timer = setInterval(() => load(false), MESSAGE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [conversationId, userId, onSeen]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      const sent = await sendMessage(conversationId, text);
      setMessages((prev) => [...prev, sent]);
      onSent(conversationId, sent);
      setInput('');
      scrollToBottom();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const applyQuickText = (text) => {
    setInput((prev) => (prev ? `${prev} ${text}` : text));
    inputRef.current?.focus();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Chat Header */}
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          background: 'var(--bg-card)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          {onBackToList && (
            <button
              type="button"
              className="jw-back-btn jw-chat-mobile-back"
              onClick={onBackToList}
              aria-label="Kembali ke daftar pesan"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <span className="jw-avatar" style={{ width: 42, height: 42, fontSize: 15 }}>
            {initialOf(active.name)}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {active.name}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--primary)', fontWeight: 600 }}>
              {active.role} · Ruang aman terenkripsi
            </div>
          </div>
        </div>

        <button
          type="button"
          className="jw-icon-btn"
          onClick={() => navigate('/janji-temu')}
          title="Lihat jadwal sesi"
          aria-label="Lihat jadwal sesi"
        >
          <Video size={17} color="#4F7259" />
        </button>
      </div>

      {/* Messages Body */}
      <div
        ref={bodyRef}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          padding: '16px 18px',
          background: 'var(--bg-page)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          style={{
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            borderRadius: 12,
            padding: '10px 12px',
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 4,
          }}
        >
          <Lock size={14} style={{ flexShrink: 0 }} />
          <span>
            Percakapan ini hanya dapat dibaca oleh kamu dan {active.role.toLowerCase()}mu.
          </span>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--text-light)', padding: 16 }}>
            Memuat pesan…
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', padding: '24px 12px' }}>
            {active.iAmPsychologist
              ? 'Belum ada pesan. Kirim tautan sesi atau pengingat persiapan untuk klien.'
              : 'Belum ada pesan. Mulai sapa psikologmu di sini.'}
          </div>
        )}

        {messages.map((m, i) => {
          const isMe = m.id_sender === userId;
          const showDay = i === 0 || dayKey(messages[i - 1].created_at) !== dayKey(m.created_at);
          return (
            <React.Fragment key={m.id_message}>
              {showDay && (
                <div style={{ textAlign: 'center', margin: '8px 0 4px', flexShrink: 0 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text-light)', textTransform: 'uppercase' }}>
                    {formatDayLabel(m.created_at)}
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', flexShrink: 0 }}>
                <div
                  style={{
                    maxWidth: '78%',
                    padding: '10px 14px',
                    borderRadius: 18,
                    background: isMe ? 'var(--primary)' : 'var(--bg-card)',
                    color: isMe ? '#FFFFFF' : 'var(--text-main)',
                    border: isMe ? 'none' : '1px solid var(--border-color)',
                    fontSize: 13.5,
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {m.isi && <MessageText text={m.isi} />}
                    {m.attachment_url && /^https?:\/\//i.test(m.attachment_url) && (
                      <div style={{ marginTop: 4 }}>
                        <a
                          href={m.attachment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ textDecoration: 'underline' }}
                        >
                          {m.attachment_url}
                        </a>
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: 4,
                      marginTop: 4,
                      fontSize: 10.5,
                      color: isMe ? 'var(--primary-border)' : 'var(--text-light)',
                    }}
                  >
                    <span>{formatTime(m.created_at)}</span>
                    {isMe && (m.is_read ? <CheckCheck size={13} /> : <Check size={13} />)}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}

        {nextSession && (
          <div
            className="jw-card-sage"
            style={{
              marginTop: 8,
              padding: 14,
              borderRadius: 16,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9999,
                  background: 'var(--primary)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Video size={17} />
              </span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                  Sesi terdekat · {nextSession.type === 'ONLINE' ? 'Video call' : 'Tatap muka'}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {formatAppointmentRange(nextSession.tanggal_mulai, nextSession.tanggal_selesai)}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="jw-btn-primary jw-btn-sm"
              onClick={() => navigate('/janji-temu')}
            >
              Lihat jadwal
            </button>
          </div>
        )}
      </div>

      {/* Quick Replies + Composer */}
      {conversation.status === 'ACTIVE' ? (
        <div style={{ background: 'var(--bg-card)', borderTop: '1px solid var(--border-color)', padding: '10px 14px calc(10px + env(safe-area-inset-bottom, 0px))' }}>
          <div className="jw-chips-scroll" style={{ marginBottom: 10 }}>
            {active.iAmPsychologist
              ? PSYCHOLOGIST_TEMPLATES.map(({ label, icon: Icon, text }) => (
                  <button
                    key={label}
                    type="button"
                    className="jw-chip"
                    style={{ fontSize: 11.5, minHeight: 30, color: 'var(--primary)' }}
                    onClick={() => applyQuickText(text)}
                  >
                    <Icon size={12} />
                    <span>{label}</span>
                  </button>
                ))
              : USER_QUICK_REPLIES.map((label) => (
                  <button
                    key={label}
                    type="button"
                    className="jw-chip"
                    style={{ fontSize: 11.5, minHeight: 30, color: 'var(--primary)' }}
                    onClick={() => applyQuickText(label)}
                  >
                    {label}
                  </button>
                ))}
          </div>

          {error && (
            <div className="jw-alert error" style={{ marginBottom: 8 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={14} /> {error}
              </span>
            </div>
          )}

          <form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              ref={inputRef}
              type="text"
              className="jw-input"
              style={{ borderRadius: 9999 }}
              placeholder={`Tulis pesan untuk ${active.name.split(/[\s,]/)[0]}…`}
              value={input}
              maxLength={4000}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="jw-icon-btn"
              style={{
                background: 'var(--primary)',
                borderColor: 'var(--primary)',
                color: '#FFFFFF',
                opacity: !input.trim() || sending ? 0.5 : 1,
              }}
              disabled={!input.trim() || sending}
              aria-label="Kirim pesan"
            >
              <Send size={17} />
            </button>
          </form>
        </div>
      ) : (
        <div style={{ padding: 14, textAlign: 'center', fontSize: 12.5, color: 'var(--text-light)', borderTop: '1px solid var(--border-color)' }}>
          Percakapan ini sudah ditutup.
        </div>
      )}
    </div>
  );
}

export default function MessagesPage({ user }) {
  const navigate = useNavigate();
  const navContext = useDashboardNav();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState('');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [listReload, setListReload] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const selectedId = searchParams.get('c');
  const userId = user?.id;
  const isDoctor = user?.role === 'doctor';

  // Hide mobile bottom nav when a conversation is open
  useEffect(() => {
    navContext?.setHideBottomNav?.(Boolean(selectedId));
    return () => navContext?.setHideBottomNav?.(false);
  }, [selectedId, navContext]);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      listConversations()
        .then((rows) => {
          if (cancelled) return;
          setConversations(rows);
          setListError('');
          setNowTs(Date.now());
        })
        .catch((err) => {
          if (!cancelled) setListError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoadingList(false);
        });
    load();
    const timer = setInterval(load, LIST_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [listReload]);

  useEffect(() => {
    let cancelled = false;
    listMyAppointments()
      .then((rows) => !cancelled && setAppointments(rows))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedId || conversations.length === 0) return;
    const psikolog = searchParams.get('psikolog');
    const klien = searchParams.get('klien');
    const match =
      psikolog && klien
        ? conversations.find((c) => c.id_psychologist === psikolog && c.id_user === klien)
        : null;
    const target = match || (window.innerWidth >= 1024 ? conversations[0] : null);
    if (target) setSearchParams({ c: target.id_conversation }, { replace: true });
  }, [conversations, selectedId, searchParams, setSearchParams]);

  const handleSeen = useMemo(
    () => (conversationId) =>
      setConversations((prev) =>
        prev.map((c) => (c.id_conversation === conversationId ? { ...c, jumlah_belum_dibaca: 0 } : c))
      ),
    []
  );

  const handleSent = (conversationId, message) =>
    setConversations((prev) =>
      prev.map((c) => (c.id_conversation === conversationId ? { ...c, pesan_terakhir: message } : c))
    );

  const activeConversation = conversations.find((c) => c.id_conversation === selectedId) || null;

  const nextSession = activeConversation
    ? appointments
        .filter(
          (a) =>
            a.id_user === activeConversation.id_user &&
            a.id_psychologist === activeConversation.id_psychologist &&
            a.status === 'CONFIRMED' &&
            new Date(a.tanggal_selesai).getTime() > nowTs
        )
        .sort((a, b) => new Date(a.tanggal_mulai) - new Date(b.tanggal_mulai))[0] || null
    : null;

  const q = search.trim().toLowerCase();
  const visibleConversations = conversations.filter((c) => {
    if (onlyUnread && !c.jumlah_belum_dibaca) return false;
    if (q && !counterpartOf(c, userId).name.toLowerCase().includes(q)) return false;
    return true;
  });

  const totalUnread = conversations.reduce((sum, c) => sum + (c.jumlah_belum_dibaca || 0), 0);
  const todayKey = dayKey(new Date(nowTs).toISOString());

  return (
    <div className={`jw-msg-page ${selectedId ? 'is-chat' : ''}`}>
      {!selectedId && (
        <DashboardHeader
          title="Pesan"
          subtitle="Ruang percakapan pribadi dengan pendampingmu."
          rightAction={
            <button
              type="button"
              className="jw-icon-btn"
              onClick={() => setListReload((n) => n + 1)}
              aria-label="Muat ulang percakapan"
              title="Muat ulang"
            >
              <RotateCw size={17} />
            </button>
          }
        />
      )}

      {selectedId && (
        <div className="jw-desktop-only-header">
          <DashboardHeader
            title="Pesan"
            subtitle="Ruang percakapan pribadi dengan pendampingmu."
            rightAction={
              <button
                type="button"
                className="jw-icon-btn"
                onClick={() => setListReload((n) => n + 1)}
                aria-label="Muat ulang percakapan"
                title="Muat ulang"
              >
                <RotateCw size={17} />
              </button>
            }
          />
        </div>
      )}

      <main className={`jw-content ${selectedId ? 'no-bottom-nav jw-chat-active-main' : ''}`} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className={`jw-msg-grid ${selectedId ? 'has-chat' : ''}`}>
          {/* Conversation List */}
          <aside className="jw-card jw-msg-list-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--border-color)' }}>
              <div className="jw-search-bar" style={{ background: 'var(--bg-page)' }}>
                <Search size={16} color="#8A968E" />
                <input
                  type="text"
                  placeholder={isDoctor ? 'Cari nama klien…' : 'Cari percakapan…'}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button type="button" onClick={() => setSearch('')} aria-label="Hapus pencarian">
                    <X size={14} color="#8A968E" />
                  </button>
                )}
              </div>

              <div className="jw-chips-scroll">
                <button
                  type="button"
                  className={`jw-chip ${!onlyUnread ? 'active' : ''}`}
                  onClick={() => setOnlyUnread(false)}
                >
                  Semua
                </button>
                <button
                  type="button"
                  className={`jw-chip ${onlyUnread ? 'active' : ''}`}
                  onClick={() => setOnlyUnread(true)}
                >
                  Belum dibaca{totalUnread > 0 ? ` (${totalUnread})` : ''}
                </button>
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {loadingList && <div className="jw-skeleton" style={{ height: 140 }} />}

              {!loadingList && listError && (
                <div className="jw-alert error">
                  <span>{listError}</span>
                </div>
              )}

              {!loadingList && !listError && conversations.length === 0 && (
                <div style={{ textAlign: 'center', padding: '28px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div className="jw-empty-illustration" style={{ width: 52, height: 52 }}>
                    <MessageSquare size={22} />
                  </div>
                  <strong style={{ fontSize: 14 }}>Belum ada percakapan</strong>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {isDoctor
                      ? 'Percakapan terbuka setelah kamu mengonfirmasi janji temu.'
                      : 'Percakapan terbuka otomatis setelah janji temu dikonfirmasi.'}
                  </p>
                  <button
                    type="button"
                    className="jw-btn-primary jw-btn-sm"
                    onClick={() => navigate(isDoctor ? '/janji-temu' : '/psikolog')}
                  >
                    {isDoctor ? 'Lihat Janji Temu' : 'Cari Psikolog'}
                  </button>
                </div>
              )}

              {visibleConversations.map((c, idx) => {
                const other = counterpartOf(c, userId);
                const last = c.pesan_terakhir;
                const isSelected = c.id_conversation === selectedId;
                return (
                  <button
                    key={c.id_conversation}
                    type="button"
                    onClick={() => setSearchParams({ c: c.id_conversation })}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 14,
                      background: isSelected ? 'var(--primary-light)' : 'transparent',
                      border: isSelected ? '1px solid var(--primary-border)' : '1px solid transparent',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <span
                      className={`jw-avatar ${idx % 2 === 1 ? 'warm' : ''}`}
                      style={{ width: 44, height: 44, fontSize: 15 }}
                    >
                      {initialOf(other.name)}
                    </span>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: 'var(--text-main)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {other.name}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: c.jumlah_belum_dibaca > 0 ? 700 : 500,
                            color: c.jumlah_belum_dibaca > 0 ? 'var(--primary)' : 'var(--text-light)',
                            flexShrink: 0,
                          }}
                        >
                          {last ? formatListTime(last.created_at, todayKey) : ''}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 3 }}>
                        <span
                          style={{
                            fontSize: 12,
                            color: 'var(--text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {last
                            ? `${last.id_sender === userId ? 'Kamu: ' : ''}${last.isi || 'Lampiran'}`
                            : 'Belum ada pesan'}
                        </span>
                        {c.jumlah_belum_dibaca > 0 && !isSelected && (
                          <span
                            style={{
                              minWidth: 18,
                              height: 18,
                              padding: '0 5px',
                              borderRadius: 9999,
                              background: 'var(--accent)',
                              color: '#FFFFFF',
                              fontSize: 10.5,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {c.jumlah_belum_dibaca}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Chat Window */}
          <section className="jw-card jw-msg-chat-card" style={{ padding: 0, overflow: 'hidden' }}>
            {activeConversation ? (
              <ChatWindow
                key={activeConversation.id_conversation}
                conversation={activeConversation}
                userId={userId}
                nextSession={nextSession}
                onSeen={handleSeen}
                onSent={handleSent}
                onBackToList={() => setSearchParams({})}
              />
            ) : (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center', gap: 10 }}>
                <div className="jw-empty-illustration">
                  <MessageSquare size={26} />
                </div>
                <h2 className="jw-display" style={{ fontSize: 18 }}>Pilih percakapan</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 320 }}>
                  Pesan tersedia antara kamu dan psikolog setelah janji temu dikonfirmasi.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      <style>{`
        .jw-desktop-only-header { display: none; }
        .jw-msg-page {
          display: flex;
          flex-direction: column;
          min-height: 100dvh;
        }
        .jw-msg-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          min-width: 0;
          min-height: 0;
          gap: 16px;
          flex: 1;
        }
        .jw-msg-list-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          padding: 16px;
        }
        .jw-msg-chat-card {
          display: none;
        }
        .jw-msg-grid.has-chat .jw-msg-list-card {
          display: none;
        }
        .jw-msg-grid.has-chat .jw-msg-chat-card {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 0;
          border-radius: 16px;
        }
        @media (max-width: 1023px) {
          .jw-msg-page.is-chat {
            height: 100dvh;
            min-height: 0;
            overflow: hidden;
          }
          .jw-chat-active-main {
            padding: 0 !important;
            min-height: 0;
            overflow: hidden;
          }
          .jw-msg-page.is-chat .jw-msg-grid {
            grid-template-rows: minmax(0, 1fr);
            overflow: hidden;
          }
          .jw-msg-grid.has-chat .jw-msg-chat-card {
            height: 100%;
            border-radius: 0;
            border: none;
          }
        }
        @media (min-width: 1024px) {
          .jw-msg-page {
            height: 100dvh;
            min-height: 0;
            overflow: hidden;
          }
          .jw-chat-active-main {
            min-height: 0;
            overflow: hidden;
          }
          .jw-desktop-only-header { display: block; }
          .jw-chat-mobile-back { display: none !important; }
          .jw-msg-grid {
            grid-template-columns: 360px minmax(0, 1fr);
            grid-template-rows: minmax(0, 1fr);
            gap: 20px;
            overflow: hidden;
          }
          .jw-msg-grid.has-chat .jw-msg-list-card,
          .jw-msg-list-card {
            display: flex;
            height: 100%;
            min-height: 0;
            overflow: hidden;
          }
          .jw-msg-grid.has-chat .jw-msg-chat-card,
          .jw-msg-chat-card {
            display: flex;
            flex-direction: column;
            height: 100%;
            min-height: 0;
          }
        }
      `}</style>
    </div>
  );
}
