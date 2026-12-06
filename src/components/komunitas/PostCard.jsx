import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Stethoscope, AlertCircle, ArrowRight } from 'lucide-react';
import ContentMenu from './ContentMenu';
import { relativeTime, togglePostHug } from '../../service/forumService';

const initialOf = (name = '') => {
  const clean = name.replace(/^Anonim\s*·\s*/i, '').trim();
  return (clean[0] || 'A').toUpperCase();
};

export function PersonaAvatar({ name = '', size = 38, warm = false, className = '' }) {
  return (
    <span
      className={`jw-avatar ${warm ? 'warm' : ''} ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden="true"
    >
      {initialOf(name)}
    </span>
  );
}

const showTitle = (post) => {
  if (!post.judul) return false;
  const title = post.judul.replace(/…$/, '');
  return !post.isi.startsWith(title);
};

export default function PostCard({ post, now, onChange, onDelete, onReport, categories = [] }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleHug = async (e) => {
    e.stopPropagation();
    try {
      const res = await togglePostHug(post.id_post);
      onChange({ ...post, sudah_dipeluk: res.dipeluk, jumlah_peluk: res.jumlah_peluk });
    } catch (err) {
      setError(err.message);
    }
  };

  const openDetail = () => {
    navigate(`/komunitas/${post.id_post}`, { state: { post, categories } });
  };

  const personaName = post.persona?.nama_persona || 'Anonim';
  const displayWho = personaName.startsWith('Anonim') ? personaName : `Anonim · ${personaName}`;

  return (
    <article
      className="jw-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        cursor: 'pointer',
        transition: 'border-color 160ms ease',
      }}
      onClick={openDetail}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <PersonaAvatar name={personaName} size={38} />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                {displayWho}
              </span>
              {post.milik_saya && <span className="jw-badge sage">Kamu</span>}
            </div>
            <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
              {relativeTime(post.created_at, now)}
            </span>
          </div>
        </div>

        <div onClick={(e) => e.stopPropagation()}>
          <ContentMenu
            isMine={post.milik_saya}
            onDelete={() => onDelete(post)}
            onReport={() => onReport({ type: 'POST', id: post.id_post })}
          />
        </div>
      </div>

      {/* Content */}
      <div>
        {showTitle(post) && (
          <h3 className="jw-display" style={{ fontSize: 16, marginBottom: 6 }}>
            {post.judul}
          </h3>
        )}
        <p
          style={{
            fontSize: 14,
            color: 'var(--text-main)',
            lineHeight: 1.6,
            display: '-webkit-box',
            WebkitLineClamp: 4,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            whiteSpace: 'pre-line',
          }}
        >
          {post.isi}
        </p>
      </div>

      {/* Category pill */}
      {post.kategori && (
        <div>
          <span className="jw-badge clay">{post.kategori.nama_kategori}</span>
        </div>
      )}

      {/* Pinned top reply preview */}
      {post.balasan_teratas && (
        <div
          style={{
            background: 'var(--bg-page)',
            borderRadius: 14,
            padding: '10px 14px',
            fontSize: 12.5,
            color: 'var(--text-muted)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: 'var(--primary)' }}>
            {post.balasan_teratas.oleh_psikolog && <Stethoscope size={12} />}
            <span>{post.balasan_teratas.persona?.nama_persona || 'Anonim'}</span>
            <span>·</span>
            <span>{post.balasan_teratas.oleh_psikolog ? 'Psikolog' : 'Balasan teratas'}</span>
          </div>
          <p style={{ lineHeight: 1.45, color: 'var(--text-main)' }}>
            “{post.balasan_teratas.isi}”
          </p>
        </div>
      )}

      {error && (
        <div className="jw-alert error" onClick={(e) => e.stopPropagation()}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={14} /> {error}
          </span>
        </div>
      )}

      {/* Footer actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={handleHug}
            aria-pressed={post.sudah_dipeluk}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              minHeight: 36,
              padding: '4px 10px',
              borderRadius: 9999,
              background: post.sudah_dipeluk ? 'var(--accent-soft)' : 'transparent',
              color: post.sudah_dipeluk ? 'var(--accent)' : 'var(--text-muted)',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            <Heart
              size={16}
              color="#C4704F"
              fill={post.sudah_dipeluk ? '#C4704F' : 'none'}
            />
            <span>{post.jumlah_peluk}</span>
          </button>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              fontWeight: 700,
              color: 'var(--text-muted)',
            }}
          >
            <MessageCircle size={16} color="#8A968E" />
            <span>{post.jumlah_balasan}</span>
          </span>
        </div>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}>
          <span>Baca</span>
          <ArrowRight size={14} />
        </span>
      </div>
    </article>
  );
}
