import { Link } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';

export default function EventsSection() {
  const events = [
    {
      image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&auto=format&fit=crop&q=80',
      dateTime: 'Senin, 15 Sept • 19:00 WIB',
      category: 'Webinar & Workshop',
      title: 'Mengatasi Stress dan Burnout Kerja',
      description: 'Sesi edukasi praktis mengenai manajemen beban kerja dan teknik pelepasan penat harian.',
      price: 'Daftar Gratis Terbatas',
      isFree: true,
    },
    {
      image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600&auto=format&fit=crop&q=80',
      dateTime: 'Kamis, 18 Sept • 15:00 WIB',
      category: 'Sesi Terpandu',
      title: 'Mindfulness & Self-Compassion 101',
      description: 'Latihan kesadaran penuh untuk menerima dan mengasihi diri di tengah situasi sulit.',
      price: 'Rp 50.000',
      isFree: false,
    },
    {
      image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=600&auto=format&fit=crop&q=80',
      dateTime: 'Sabtu, 20 Sept • 10:00 WIB',
      category: 'Komunitas',
      title: 'Mengatasi Kecemasan Sosial',
      description: 'Diskusi kelompok terarah bersama profesional untuk meningkatkan rasa percaya diri.',
      price: 'Rp 75.000',
      isFree: false,
    },
    {
      image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=600&auto=format&fit=crop&q=80',
      dateTime: 'Minggu, 21 Sept • 16:00 WIB',
      category: 'Jurnal & Refleksi',
      title: 'Seni Menulis Jurnal untuk Meredakan Overthinking',
      description: 'Panduan menulis reflektif sore hari untuk mengurai pikiran berlebih dan menenangkan batin.',
      price: 'Daftar Gratis Terbatas',
      isFree: true,
    },
  ];

  const [featured, ...secondaryEvents] = events;

  return (
    <section id="event" className="events-section">
      <div className="section-container">
        {/* Header */}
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

        {/* Asymmetric Spotlight + Horizontal List */}
        <div className="events-editorial-layout">
          {/* Featured Spotlight Event */}
          <article className="event-card event-card-spotlight">
            <div className="event-img-wrap event-img-spotlight">
              <img src={featured.image} alt={featured.title} className="event-img" />
              <div className="event-date-badge">
                <Calendar size={13} />
                <span>{featured.dateTime}</span>
              </div>
              <span className="event-spotlight-pill">Program Pilihan</span>
            </div>

            <div className="event-card-body event-body-spotlight">
              <span className="event-category-tag">{featured.category}</span>
              <h3 className="event-title event-title-lg">{featured.title}</h3>
              <p className="event-desc">{featured.description}</p>

              <div className="event-card-footer">
                <span className={`event-price ${featured.isFree ? 'free' : ''}`}>{featured.price}</span>
                <Link to="/events" className="btn-event-detail" style={{ textDecoration: 'none' }}>
                  Detail Event
                </Link>
              </div>
            </div>
          </article>

          {/* Right Stacked Compact Horizontal Cards */}
          <div className="events-secondary-stack">
            {secondaryEvents.map((event, idx) => (
              <article className="event-card event-card-horizontal" key={idx}>
                <div className="event-img-wrap event-img-side">
                  <img src={event.image} alt={event.title} className="event-img" />
                </div>

                <div className="event-card-body event-body-side">
                  <div className="event-side-meta">
                    <span className="event-category-tag">{event.category}</span>
                    <span className="event-date-inline">
                      <Calendar size={12} /> {event.dateTime}
                    </span>
                  </div>
                  <h3 className="event-title">{event.title}</h3>
                  <p className="event-desc event-desc-compact">{event.description}</p>

                  <div className="event-card-footer">
                    <span className={`event-price ${event.isFree ? 'free' : ''}`}>{event.price}</span>
                    <Link to="/events" className="btn-event-detail" style={{ textDecoration: 'none' }}>
                      Detail Event
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
