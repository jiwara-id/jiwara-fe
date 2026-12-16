import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';
import {
  formatEventDay,
  formatEventTime,
  formatPrice,
  isFree,
  listPublicEvents,
  normalizeImageUrl,
} from '../../service/eventService';

const MAX_CARDS = 3;
const FALLBACK_DESCRIPTION = 'Detail lengkap tersedia di halaman event.';

function toCard(event) {
  const sisa = event.sisa_kursi;
  let note = '';
  if (!event.pendaftaran_dibuka) {
    note = 'Pendaftaran ditutup';
  } else if (typeof sisa === 'number' && sisa > 0 && sisa <= 10) {
    note = `Sisa ${sisa} kursi`;
  }
  return {
    id: event.id_event,
    image: normalizeImageUrl(event.gambar_url),
    day: formatEventDay(event.tanggal_mulai),
    time: formatEventTime(event.tanggal_mulai, event.tanggal_selesai),
    category: event.type === 'OFFLINE' ? 'Tatap Muka' : 'Online',
    lokasi: event.lokasi || '',
    title: event.judul,
    description: (event.deskripsi || '').trim() || FALLBACK_DESCRIPTION,
    price: formatPrice(event.harga),
    isFree: isFree(event),
    note,
  };
}

function EventImage({ card, className, badge, pill }) {
  const wrapClass = `event-img-wrap ${className}`;
  if (!card.image) {
    return (
      <div
        className={wrapClass}
        aria-hidden="true"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, var(--primary-light), var(--cream, #f3ede1))',
          color: 'var(--primary)',
          minHeight: 160,
        }}
      >
        <Calendar size={28} />
      </div>
    );
  }
  return (
    <div className={wrapClass}>
      <img src={card.image} alt={`Poster ${card.title}`} className="event-img" loading="lazy" />
      {badge && (
        <div className="event-date-badge">
          <Calendar size={13} />
          <span>{badge}</span>
        </div>
      )}
      {pill && <span className="event-spotlight-pill">{pill}</span>}
    </div>
  );
}

function PriceNote({ card }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <span className={`event-price ${card.isFree ? 'free' : ''}`}>{card.price}</span>
      {card.note && <span className="event-date-inline">{card.note}</span>}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="events-editorial-layout">
      <article className="event-card event-card-spotlight" aria-hidden="true">
        <div className="jw-skeleton" style={{ height: 220, borderRadius: 16 }} />
        <div className="event-card-body event-body-spotlight">
          <div className="jw-skeleton" style={{ height: 12, width: '32%', marginBottom: 10 }} />
          <div className="jw-skeleton" style={{ height: 22, width: '78%', marginBottom: 10 }} />
          <div className="jw-skeleton" style={{ height: 12, width: '92%' }} />
        </div>
      </article>
      <div className="events-secondary-stack">
        {[0, 1].map((i) => (
          <article className="event-card event-card-horizontal" key={i} aria-hidden="true">
            <div className="jw-skeleton" style={{ height: 96, width: 130, borderRadius: 14 }} />
            <div className="event-card-body event-body-side">
              <div className="jw-skeleton" style={{ height: 12, width: '40%', marginBottom: 10 }} />
              <div className="jw-skeleton" style={{ height: 18, width: '80%', marginBottom: 8 }} />
              <div className="jw-skeleton" style={{ height: 12, width: '60%' }} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function EventsSection() {
  const [cards, setCards] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listPublicEvents({ limit: MAX_CARDS })
      .then((events) => {
        if (!cancelled) setCards(events.map(toCard));
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        setCards([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [featured, ...secondaryCards] = cards || [];
  const isEmpty = cards !== null && cards.length === 0;

  return (
    <section id="event" className="events-section">
      <div className="section-container">
        <div className="events-header">
          <div>
            <span className="section-subtag">RUANG INTERAKSI DAN BELAJAR</span>
            <h2 className="section-title">Events &amp; Workshop</h2>
          </div>
          <Link to="/events" className="header-view-all" style={{ textDecoration: 'none' }}>
            <span>Lihat Seluruh Jadwal Program</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {cards === null && <LoadingState />}

        {isEmpty && (
          <div className="jw-card" style={{ padding: '28px 24px', textAlign: 'center' }}>
            <p style={{ fontWeight: 600, marginBottom: 6 }}>
              {failed ? 'Jadwal event belum bisa dimuat.' : 'Belum ada jadwal event mendatang.'}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
              {failed
                ? 'Coba muat ulang halaman ini beberapa saat lagi.'
                : 'Jadwal baru akan tampil di sini setelah dipublikasikan.'}
            </p>
          </div>
        )}

        {featured && (
          <div className={`events-editorial-layout ${secondaryCards.length === 0 ? 'is-spotlight-only' : ''}`}>
            <article className="event-card event-card-spotlight">
              <EventImage card={featured} className="event-img-spotlight" badge={featured.day} />
              <div className="event-card-body event-body-spotlight">
                <span className="event-category-tag">{featured.category}</span>
                <h3 className="event-title event-title-lg">{featured.title}</h3>
                <p className="event-desc">{featured.description}</p>
                <p className="event-date-inline" style={{ marginTop: 6 }}>
                  {featured.time}
                  {featured.lokasi ? ` · ${featured.lokasi}` : ''}
                </p>
                <div className="event-card-footer">
                  <PriceNote card={featured} />
                  <Link to="/events" className="btn-event-detail" style={{ textDecoration: 'none' }}>
                    Detail Event
                  </Link>
                </div>
              </div>
            </article>

            {secondaryCards.length > 0 && (
              <div className="events-secondary-stack">
                {secondaryCards.map((card) => (
                  <article className="event-card event-card-horizontal" key={card.id}>
                    <EventImage card={card} className="event-img-side" />
                    <div className="event-card-body event-body-side">
                      <div className="event-side-meta">
                        <span className="event-category-tag">{card.category}</span>
                        <span className="event-date-inline">
                          <Calendar size={12} /> {card.day}
                        </span>
                      </div>
                      <h3 className="event-title">{card.title}</h3>
                      <p className="event-desc event-desc-compact">{card.description}</p>
                      <div className="event-card-footer">
                        <PriceNote card={card} />
                        <Link to="/events" className="btn-event-detail" style={{ textDecoration: 'none' }}>
                          Detail Event
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
