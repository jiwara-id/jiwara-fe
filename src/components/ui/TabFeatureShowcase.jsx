import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, MessageSquareHeart } from 'lucide-react';

export default function TabFeatureShowcase() {
  const [activeTab, setActiveTab] = useState('mood-tracker');

  const tabsData = {
    'mood-tracker': {
      navLabel: 'Jurnal & Mood Tracker',
      tag: 'Bina Emosi',
      title: 'Pahami Pola Emosi Harianmu Tanpa Rumit',
      description:
        'Tuliskan perasaanmu, lacak perkembangan tingkat stres, dan dapatkan ringkasan wawasan harian dari asisten pintar.',
      checklist: [
        'Pendataan emosi harian hanya 1 menit',
        'Evaluasi pemicu kecemasan bulanan',
        'Laporan perkembangan yang mudah dipahami',
      ],
      widgetTitle: 'Frekuensi Emosi Minggu Ini',
      daysData: [
        { day: 'Sen', emoji: '😊', label: 'Tenang', val: 80, color: '#4F7259' },
        { day: 'Sel', emoji: '😔', label: 'Cemas', val: 45, color: '#C4704F' },
        { day: 'Rab', emoji: '😐', label: 'Netral', val: 65, color: '#8A968E' },
        { day: 'Kam', emoji: '😄', label: 'Bahagia', val: 90, color: '#3E7A52' },
        { day: 'Jum', emoji: '😊', label: 'Tenang', val: 85, color: '#4F7259' },
        { day: 'Sab', emoji: '😄', label: 'Bahagia', val: 95, color: '#3E7A52' },
        { day: 'Min', emoji: '😊', label: 'Rileks', val: 88, color: '#6F9279' },
      ],
      insightText:
        'Minggu ini kamu menunjukkan stabilitas emosi yang baik. Tetap pertahankan pola tidur 7-8 jam per hari.',
    },
    exercise: {
      navLabel: 'Self-Guided Exercise',
      tag: 'Relaksasi Mandiri',
      title: 'Latihan Pernapasan & Audio Meditasi Terpandu',
      description:
        'Nikmati koleksi audio relaksasi, musik penurunan stres, dan panduan pernapasan yang disusun oleh profesional.',
      checklist: [
        'Lebih dari 50+ audio meditasi pilihan',
        'Sesi pernapasan kilat 3-5 menit',
        'Panduan tidur nyenyak & suara alam',
      ],
      widgetTitle: 'Modul Populer Minggu Ini',
      daysData: [
        { day: 'Tidur', emoji: '🌙', label: 'Deep Sleep', val: 92, color: '#3E5B47' },
        { day: 'Fokus', emoji: '🎧', label: 'Deep Work', val: 78, color: '#4F7259' },
        { day: 'Cemas', emoji: '🍃', label: 'Calm Mind', val: 88, color: '#3E7A52' },
        { day: 'Stres', emoji: '🧘', label: 'Release', val: 82, color: '#C4704F' },
      ],
      insightText:
        'Mendengarkan relaksasi 10 menit sebelum tidur terbukti meningkatkan kualitas tidur sebesar 35%.',
    },
    prevention: {
      navLabel: 'Pencegahan Risiko Emosi',
      tag: 'Proteksi Emosional',
      title: 'Deteksi Dini Stres & Bantuan Respon Kapan Saja',
      description:
        'Sistem cerdas Jiwara memberikan peringatan dini ketika mendeteksi pemicu stres berlebih dan menghubungkan Anda dengan saluran bantuan.',
      checklist: [
        'Notifikasi perawatan diri otomatis',
        'Saluran bantuan darurat 24/7',
        'Pemberitahuan privasi berlapis',
      ],
      widgetTitle: 'Indikator Kesehatan Mental',
      daysData: [
        { day: 'Minggu 1', emoji: '🛡️', label: 'Aman', val: 85, color: '#3E7A52' },
        { day: 'Minggu 2', emoji: '🛡️', label: 'Stabil', val: 88, color: '#4F7259' },
        { day: 'Minggu 3', emoji: '🛡️', label: 'Prima', val: 92, color: '#3E7A52' },
        { day: 'Minggu 4', emoji: '🛡️', label: 'Sangat Baik', val: 94, color: '#4F7259' },
      ],
      insightText:
        'Sistem proteksi aktif memastikan Anda selalu memiliki ruang aman kapan pun membutuhkan dukungan.',
    },
  };

  const tabOrder = ['mood-tracker', 'exercise', 'prevention'];
  const current = tabsData[activeTab];

  return (
    <section id="spesialisasi" className="tab-showcase-section">
      <div className="section-container">
        {/* Header */}
        <div className="showcase-header-row">
          <div>
            <span className="section-subtag">FITUR UTAMA TERINTEGRASI</span>
            <h2 className="section-title">Didesain untuk Menemani Setiap Tahap Pikiranmu</h2>
          </div>
          <Link to="/mood" className="widget-link showcase-top-link" style={{ textDecoration: 'none' }}>
            Lihat Selengkapnya <ArrowRight size={15} />
          </Link>
        </div>

        {/* Vertical Rail + Stage Layout */}
        <div className="showcase-vertical-shell">
          {/* Left Vertical Tab Selector Rail */}
          <div className="showcase-rail" role="tablist" aria-label="Fitur Terintegrasi">
            {tabOrder.map((key, idx) => {
              const item = tabsData[key];
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`showcase-rail-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveTab(key)}
                >
                  <span className="showcase-rail-index">0{idx + 1}</span>
                  <div className="showcase-rail-text">
                    <span className="showcase-rail-tag">{item.tag}</span>
                    <span className="showcase-rail-title">{item.navLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Interactive Preview Stage */}
          <div className="showcase-stage-card" key={activeTab}>
            <div className="showcase-stage-head">
              <div>
                <span className="info-tag">{current.tag}</span>
                <h3 className="showcase-title">{current.title}</h3>
                <p className="showcase-desc showcase-desc-tight">{current.description}</p>
              </div>

              <ul className="showcase-checklist showcase-checklist-grid">
                {current.checklist.map((item, idx) => (
                  <li key={idx}>
                    <CheckCircle2 size={17} className="check-icon" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bottom Split Visual Stage: Horizontal Gauges + Insight Card */}
            <div className="showcase-stage-visual">
              <div className="widget-box widget-box-horizontal">
                <div className="widget-header">
                  <h4>{current.widgetTitle}</h4>
                  <span className="widget-badge-pill">{current.daysData.length} indikator</span>
                </div>

                <div className="chart-rows-list">
                  {current.daysData.map((d, i) => (
                    <div className="chart-row-item" key={i}>
                      <div className="chart-row-label">
                        <span className="bar-emoji">{d.emoji}</span>
                        <span>{d.day}</span>
                      </div>
                      <div className="chart-row-track">
                        <div
                          className="chart-row-fill"
                          style={{ width: `${d.val}%`, backgroundColor: d.color }}
                        ></div>
                      </div>
                      <span className="chart-row-value">{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="insight-box insight-box-featured">
                <div className="insight-icon-wrap">
                  <MessageSquareHeart size={22} className="insight-icon" />
                </div>
                <div className="insight-content">
                  <span className="insight-author">Pesan dari Psikolog Jiwara:</span>
                  <p className="insight-quote">&ldquo;{current.insightText}&rdquo;</p>
                  <Link to="/mood" className="widget-link insight-cta-link" style={{ textDecoration: 'none' }}>
                    Buka Refleksi Hari Ini <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
