import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LifeBuoy, ArrowRight } from 'lucide-react';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      question: 'Apakah kerahasiaan cerita saya benar-benar terjamin?',
      answer:
        'Ya, Jiwara menerapkan enkripsi data tingkat tinggi end-to-end serta standar etika kerahasiaan psikologi medis yang ketat. Semua sesi dan catatan pribadi Anda tersimpan secara anonim dan aman.',
    },
    {
      question: 'Bagaimana cara memilih psikolog yang tepat untuk saya?',
      answer:
        'Aplikasi kami memiliki fitur pencocokan pintar berdasarkan spesialisasi masalah (seperti kecemasan, depresi, karir, atau hubungan), gaya komunikasi yang Anda sukai, serta ketersediaan jadwal.',
    },
    {
      question: 'Apakah layanan konseling di Jiwara menerima asuransi BPJS?',
      answer:
        'Saat ini Jiwara menyediakan layanan konseling mandiri terjangkau dan kerjasama dengan beberapa asuransi swasta mitra. Kami juga terus berupaya memperluas integrasi dengan jaminan kesehatan nasional.',
    },
  ];

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="faq-section">
      <div className="section-container">
        <div className="faq-split-layout">
          {/* Left Sticky Guide Column */}
          <div className="faq-guide-col">
            <span className="section-subtag">PERTANYAAN POPULER</span>
            <h2 className="section-title">Jawaban untuk Keraguanmu</h2>
            <p className="section-lead faq-guide-desc">
              Masih ragu sebelum memulai? Berikut hal-hal yang paling sering ditanyakan sebelum melangkah bersama Jiwara.
            </p>

            <div className="faq-support-card">
              <div className="faq-support-icon">
                <LifeBuoy size={20} />
              </div>
              <div>
                <h3 className="faq-support-title">Butuh bantuan darurat?</h3>
                <p className="faq-support-sub">Akses layanan krisis 24/7 kapan saja tanpa perlu masuk akun.</p>
                <Link to="/krisis" className="feature-link" style={{ textDecoration: 'none', marginTop: 8 }}>
                  <span>Buka Pusat Bantuan Krisis</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Numbered Accordion Container */}
          <div className="faq-accordion faq-accordion-wide">
            {faqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={idx}
                  className={`faq-item ${isOpen ? 'open' : ''}`}
                  onClick={() => toggleFaq(idx)}
                >
                  <div className="faq-question-row">
                    <div className="faq-question-lead">
                      <span className="faq-num-badge">0{idx + 1}</span>
                      <h3 className="faq-question">{faq.question}</h3>
                    </div>
                    <div className={`faq-chevron ${isOpen ? 'rotate' : ''}`}>
                      <ChevronDown size={20} />
                    </div>
                  </div>
                  {isOpen && (
                    <div className="faq-answer">
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
