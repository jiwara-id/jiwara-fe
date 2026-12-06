import { Link } from 'react-router-dom';
import { HeartPulse, Clock, ShieldCheck, UserCheck, ArrowRight, Leaf } from 'lucide-react';

export default function Features() {
  const featureList = [
    {
      icon: <HeartPulse size={24} className="feature-icon" />,
      tag: 'Deteksi Dini',
      title: 'Respon Cepat Mengkhawatirkan',
      description:
        'Sistem deteksi dini membantu merespons lonjakan kecemasan atau krisis emosional dengan tindakan yang terukur.',
      linkText: 'Pelajari Deteksi Dini',
      to: '/krisis',
      tone: 'sage',
    },
    {
      icon: <Clock size={24} className="feature-icon" />,
      tag: 'Fleksibel',
      title: 'Akomodasi dan Masa Saji',
      description:
        'Akses materi relaksasi dan modul pendamping kapan saja, disesuaikan dengan ritme dan waktu luang Anda.',
      linkText: 'Jelajahi Ruang Dengar',
      href: '#spesialisasi',
      tone: 'cream',
    },
    {
      icon: <ShieldCheck size={24} className="feature-icon" />,
      tag: 'Terlindungi',
      title: 'Privasi & Teman Tak Terbatas',
      description:
        'Enkripsi tingkat tinggi memastikan privasi cerita Anda terjaga penuh, tanpa rasa takut dihakimi.',
      linkText: 'Pendekatan 100% Aman',
      href: '#faq',
      tone: 'terracotta',
    },
    {
      icon: <UserCheck size={24} className="feature-icon" />,
      tag: 'Profesional',
      title: 'Tersambung Ahli 24/7',
      description:
        'Terhubung langsung dengan tim psikolog terverifikasi yang siap mendampingi setiap tahap proses pemulihan.',
      linkText: 'Daftar Ahli Terverifikasi',
      to: '/psikolog',
      tone: 'sage',
    },
  ];

  return (
    <section id="fitur" className="features-section">
      <div className="section-container">
        <div className="features-editorial-split">
          {/* Left Sticky Editorial Column */}
          <div className="features-sticky-col">
            <span className="section-subtag">BEBERAPA KEUNGGULAN</span>
            <h2 className="section-title">Pondasi Rasa Teduh di Jiwara</h2>
            <p className="section-lead features-lead-spaced">
              Kami merancang setiap fitur dengan penuh empati dan perhatian detail untuk mendukung perjalanan kesehatan mental Anda.
            </p>
            <div className="features-editorial-callout">
              <Leaf size={18} />
              <span>Setiap ruang dirancang tenang, hangat, dan bebas penghakiman.</span>
            </div>
          </div>

          {/* Right Staggered Bento 2x2 Matrix */}
          <div className="features-bento-grid">
            {featureList.map((item, idx) => (
              <div className={`feature-card feature-card-bento tone-${item.tone}`} key={idx}>
                <div className="feature-bento-top">
                  <div className="feature-icon-box">{item.icon}</div>
                  <span className="feature-bento-tag">{item.tag}</span>
                </div>
                <h3 className="feature-title">{item.title}</h3>
                <p className="feature-desc">{item.description}</p>
                {item.to ? (
                  <Link to={item.to} className="feature-link">
                    <span>{item.linkText}</span>
                    <ArrowRight size={16} />
                  </Link>
                ) : (
                  <a href={item.href} className="feature-link">
                    <span>{item.linkText}</span>
                    <ArrowRight size={16} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
