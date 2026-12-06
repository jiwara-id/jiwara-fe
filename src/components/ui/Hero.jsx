import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles, Star, HeartHandshake, Shield } from 'lucide-react';

export default function Hero() {
  return (
    <section className="hero-section hero-editorial">
      {/* Dynamic Animated Background Container (Warm Sage & Cream Ambient Glow) */}
      <div className="hero-bg-animated" aria-hidden="true">
        <div className="bg-orb bg-orb-1"></div>
        <div className="bg-orb bg-orb-2"></div>
        <div className="bg-orb bg-orb-3"></div>
        <div className="bg-orb bg-orb-4"></div>
        <div className="bg-mesh-grid"></div>
        <div className="bg-light-beam"></div>
      </div>

      <div className="hero-editorial-container">
        {/* Top Centered Editorial Masthead */}
        <div className="hero-masthead">
          <div className="hero-badge">
            <Sparkles size={14} className="badge-icon" />
            <span>Program Kesehatan Mental Terintegrasi</span>
          </div>

          <h1 className="hero-title hero-title-centered">
            Ruang Aman untuk <span className="highlight-text animated-glow">Tumbuh,</span>{' '}
            <span className="highlight-text animated-glow delay-1">Pulih,</span> dan Menemukan Ketenangan Jiwa
          </h1>

          <p className="hero-description hero-desc-centered">
            Mari berpindah ke tempat yang lebih aman dan tenang. Konseling psikologi, pelacakan suasana hati harian, serta relaksasi terpandu, semua dalam satu aplikasi.
          </p>

          <div className="hero-cta-group hero-cta-centered">
            <Link
              to="/register"
              className="btn-hero-primary"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
            >
              Mulai Konsultasi <ArrowUpRight size={18} />
            </Link>
            <a
              href="#fitur"
              className="btn-hero-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
            >
              Pelajari Fitur <ArrowUpRight size={18} />
            </a>
          </div>
        </div>

        {/* Bottom Asymmetric Bento Showcase */}
        <div className="hero-bento-stage">
          {/* Left Portrait Arch Card */}
          <div className="hero-graphic-wrap hero-bento-photo">
            <div className="hero-card-glow-ring"></div>

            <div className="consultation-card consultation-card-arch">
              <div className="consultation-img-container consultation-img-tall">
                <img
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&auto=format&fit=crop&q=80"
                  alt="Sesi Konsultasi Psikologi Online"
                  className="consultation-img"
                />
                <div className="consultation-img-overlay"></div>
              </div>

              {/* Floating Live Badge 1 */}
              <div className="hero-floating-badge badge-top-left">
                <div className="pulse-indicator">
                  <span className="pulse-dot"></span>
                  <span className="pulse-ring"></span>
                </div>
                <div className="badge-text-group">
                  <span className="badge-title">250+ Psikolog Online</span>
                  <span className="badge-sub">Siap mendampingi 24/7</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Bento Column: Warm Trust Card + Metric Trio */}
          <div className="hero-bento-right">
            <div className="hero-bento-highlight">
              <div className="hero-bento-highlight-top">
                <div className="hero-floating-badge hero-badge-inline">
                  <div className="star-rating">
                    <Star size={16} className="star-icon" fill="#C4704F" color="#C4704F" />
                    <span className="rating-num">4.9 / 5</span>
                  </div>
                  <span className="badge-sub">Tingkat Kepuasan Pasien</span>
                </div>
                <span className="hero-pill-soft">
                  <Shield size={14} /> Anonim &amp; Terenkripsi
                </span>
              </div>

              <div className="hero-sanctuary-note">
                <div className="hero-sanctuary-icon">
                  <HeartHandshake size={22} />
                </div>
                <div>
                  <h2 className="hero-sanctuary-title">Pendampingan yang manusiawi, bukan terburu-buru</h2>
                  <p className="hero-sanctuary-sub">
                    Dari check-in emosi 1 menit hingga sesi tatap muka atau online bersama psikolog terverifikasi.
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Independent Stat Tiles */}
            <div className="hero-stats-trio">
              <div className="hero-stat-tile">
                <span className="stat-number">15.000+</span>
                <span className="stat-label">Akses Terbuka</span>
              </div>
              <div className="hero-stat-tile hero-stat-tile-accent">
                <span className="stat-number">250+</span>
                <span className="stat-label">Psikolog/Ahli</span>
              </div>
              <div className="hero-stat-tile">
                <span className="stat-number">100%</span>
                <span className="stat-label">Privasi Terjamin</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
