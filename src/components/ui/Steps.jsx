import { Smile, Search, Sparkles } from 'lucide-react';

export default function Steps() {
  const steps = [
    {
      number: '01',
      icon: <Smile size={22} className="step-icon" />,
      title: 'Kenali Diri',
      description:
        'Gunakan fitur pemantau suasana hati mingguan untuk memahami pola emosi serta pemicu tekanan secara mandiri.',
    },
    {
      number: '02',
      icon: <Search size={22} className="step-icon" />,
      title: 'Temukan Pendamping',
      description:
        'Pilih psikolog atau konselor yang paling sesuai dengan kebutuhan, preferensi gaya komunikasi, serta jadwal Anda.',
    },
    {
      number: '03',
      icon: <Sparkles size={22} className="step-icon" />,
      title: 'Bertumbuh Bersama',
      description:
        'Ikuti sesi konseling berkala, terapkan latihan relaksasi harian, dan rasakan perubahan positif secara bertahap.',
    },
  ];

  return (
    <section id="cara-kerja" className="steps-section">
      <div className="section-container">
        {/* Editorial Left-Right Header */}
        <div className="steps-header-bar">
          <div>
            <span className="section-subtag">LANGKAH SEDERHANA</span>
            <h2 className="section-title">3 Langkah Mengawali Ketenangan Batin</h2>
          </div>
          <p className="section-lead steps-lead-right">
            Proses cepat dan intuitif yang dirancang agar Anda bisa langsung merasakan manfaatnya tanpa hambatan.
          </p>
        </div>

        {/* Connected Staggered Timeline Journey */}
        <div className="steps-journey-track">
          <div className="steps-connector-line" aria-hidden="true"></div>
          {steps.map((step, idx) => (
            <div className={`step-milestone-row step-offset-${idx}`} key={idx}>
              <div className="step-milestone-badge">
                <span className="step-number">{step.number}</span>
              </div>
              <div className="step-milestone-card">
                <div className="step-icon-badge">{step.icon}</div>
                <div className="step-milestone-body">
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-desc">{step.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
