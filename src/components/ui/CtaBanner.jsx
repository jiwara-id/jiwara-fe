import { Link } from 'react-router-dom';
import { Heart, ArrowUpRight, ShieldCheck } from 'lucide-react';

export default function CtaBanner() {
  return (
    <section className="cta-section">
      <div className="section-container">
        <div className="cta-card cta-split-card">
          {/* Subtle background heart decoration */}
          <div className="cta-bg-heart">
            <Heart size={280} fill="rgba(255, 255, 255, 0.06)" color="transparent" />
          </div>

          <div className="cta-content cta-split-left">
            <span className="cta-subtag">TRANSFORMASI KESEHATAN MENTAL</span>
            <h2 className="cta-title">Mulailah Merawat Dirimu Hari Ini.</h2>
            <p className="cta-desc">
              Jiwara hadir mendampingi langkahmu. Temukan kedamaian, tingkatkan ketahanan mental, dan mulailah berdialog dengan nyaman.
            </p>
            <div className="cta-trust-note">
              <ShieldCheck size={16} />
              <span>Gratis untuk memulai · Privasi terjaga penuh</span>
            </div>
          </div>

          <div className="cta-alcove-card">
            <p className="cta-alcove-label">Siap melangkah pelan hari ini?</p>
            <div className="cta-actions cta-actions-stacked">
              <Link
                to="/register"
                className="btn-cta-primary"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none' }}
              >
                <span>Coba Sekarang, Gratis!</span>
                <ArrowUpRight size={17} />
              </Link>
              <Link
                to="/login"
                className="btn-cta-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
              >
                Konsultasi Sekarang
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
