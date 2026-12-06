import { useState } from 'react';
import { PhoneCall, Heart, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import BottomSheetModal from '../components/common/BottomSheetModal';

const HOTLINES = [
  {
    name: 'Kemenkes RI',
    number: '119',
    desc: 'Layanan krisis kesehatan jiwa · 24 jam bebas pulsa.',
    tel: 'tel:119',
    warm: false,
  },
  {
    name: 'Into The Light / Pulih',
    number: '021-7884-2582',
    desc: 'Pendampingan psikologis, trauma & dukungan krisis.',
    tel: 'tel:02178842582',
    warm: true,
  },
  {
    name: 'Halo Kemenkes',
    number: '1500-567',
    desc: 'Konsultasi informasi kesehatan jiwa resmi.',
    tel: 'tel:1500567',
    warm: false,
  },
];

const GROUNDING_STEPS = [
  { num: '5', title: '5 benda terlihat', prompt: 'Lihat sekelilingmu dan sebutkan 5 benda yang bisa kamu lihat saat ini.' },
  { num: '4', title: '4 benda tersentuh', prompt: 'Sentuh 4 benda di dekatmu (kain baju, meja, lantai) dan rasakan teksturnya.' },
  { num: '3', title: '3 suara terdengar', prompt: 'Dengarkan 3 suara lembut di sekitar ruangan atau dari luar.' },
  { num: '2', title: '2 aroma tercium', prompt: 'Tarik napas pelan dan kenali 2 aroma yang ada di sekitarmu.' },
  { num: '1', title: '1 napas hangat', prompt: 'Tarik napas 4 detik, tahan 4 detik, embuskan perlahan 6 detik.' },
];

export default function BantuanKrisisPage({ standalone = false }) {
  const [groundingOpen, setGroundingOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  const currentStep = GROUNDING_STEPS[stepIdx];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: standalone ? '100vh' : undefined, background: 'var(--bg-page)' }}>
      <DashboardHeader
        title="Bantuan & Krisis"
        subtitle="Kamu tidak sendirian. Minta bantuan itu bentuk keberanian."
        backTo={standalone ? '/login' : '/dashboard'}
      />

      <main className="jw-content no-bottom-nav">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Terracotta Soft Hero */}
          <section
            className="jw-card-clay"
            style={{
              borderRadius: 24,
              padding: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ flex: '1 1 320px' }}>
              <Heart size={28} color="#C4704F" />
              <h2 className="jw-display" style={{ fontSize: 22, marginTop: 12, lineHeight: 1.3 }}>
                Minta bantuan itu bentuk keberanian.
              </h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55, maxWidth: 620 }}>
                Jika kamu merasa tidak aman, layanan gratis dan rahasia tersedia 24 jam. Kamu tidak harus menjelaskan semuanya sekaligus.
              </p>
            </div>

            <a
              href="tel:119"
              className="jw-btn-crisis"
              style={{ minWidth: 220, borderRadius: 16 }}
            >
              <PhoneCall size={19} />
              <span>Telepon 119</span>
            </a>
          </section>

          {/* 3-Column Hotline Cards */}
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {HOTLINES.map((h) => (
              <article
                key={h.name}
                className="jw-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 9999,
                      background: h.warm ? 'var(--accent-soft)' : 'var(--primary-light)',
                      color: h.warm ? 'var(--accent)' : 'var(--primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <PhoneCall size={19} />
                  </span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{h.name}</div>
                    <div
                      style={{
                        fontSize: 17,
                        fontWeight: 800,
                        color: h.warm ? 'var(--accent)' : 'var(--primary)',
                      }}
                    >
                      {h.number}
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{h.desc}</p>

                <a href={h.tel} className="jw-btn-secondary jw-btn-sm" style={{ alignSelf: 'flex-start' }}>
                  <PhoneCall size={14} />
                  <span>Telepon</span>
                </a>
              </article>
            ))}
          </section>

          {/* Grounding + Safety Plan */}
          <div className="jw-two-col">
            <section className="jw-card">
              <h2 className="jw-section-title">Latihan menenangkan · 1 menit</h2>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                Letakkan kedua kaki di lantai. Sebutkan 5 benda yang bisa kamu lihat, 4 yang bisa disentuh, 3 suara yang terdengar.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 16 }}>
                {GROUNDING_STEPS.slice(0, 3).map((s) => (
                  <div
                    key={s.num}
                    style={{
                      background: 'var(--bg-page)',
                      borderRadius: 12,
                      padding: '12px 10px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>{s.num}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{s.title}</div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setStepIdx(0);
                  setGroundingOpen(true);
                }}
                style={{
                  marginTop: 16,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'var(--primary)',
                }}
              >
                <span>Mulai latihan terpandu</span>
                <ArrowRight size={15} />
              </button>
            </section>

            <aside className="jw-card">
              <h2 className="jw-section-title">Rencana keselamatanmu</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.5 }}>
                Ingat tiga pegangan sederhana saat gelombang emosi terasa terlalu berat:
              </p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
                {[
                  'Nomor kontak orang terpercaya atau keluarga',
                  'Hubungi layanan 119 atau psikolog pendamping',
                  'Berpindah ke tempat yang terasa aman & tenang',
                ].map((txt) => (
                  <li key={txt} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
                    <CheckCircle2 size={15} color="#4F7259" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>

          {/* Privacy & Emergency Notice */}
          <div className="jw-card" style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <ShieldCheck size={22} color="#4F7259" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Privasi dan keselamatanmu diutamakan.</div>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.55 }}>
                Percakapan dengan layanan krisis bersifat rahasia. Jika nyawamu dalam bahaya langsung, hubungi 119 atau 112 atau datangi UGD terdekat sekarang.
              </p>
            </div>
          </div>
        </div>
      </main>

      <BottomSheetModal
        isOpen={groundingOpen}
        onClose={() => setGroundingOpen(false)}
        title="Latihan grounding 5-4-3-2-1"
        subtitle={`Langkah ${stepIdx + 1} dari ${GROUNDING_STEPS.length}`}
        maxWidth={480}
      >
        <div style={{ textAlign: 'center', padding: '12px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '9999px',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              fontSize: 32,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {currentStep.num}
          </div>
          <h3 className="jw-display" style={{ fontSize: 20 }}>{currentStep.title}</h3>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: 360 }}>
            {currentStep.prompt}
          </p>

          <div style={{ display: 'flex', gap: 10, width: '100%', marginTop: 8 }}>
            {stepIdx > 0 && (
              <button type="button" className="jw-btn-secondary" style={{ flex: 1 }} onClick={() => setStepIdx((i) => i - 1)}>
                Sebelumnya
              </button>
            )}
            {stepIdx < GROUNDING_STEPS.length - 1 ? (
              <button type="button" className="jw-btn-primary" style={{ flex: 1 }} onClick={() => setStepIdx((i) => i + 1)}>
                Langkah berikutnya
              </button>
            ) : (
              <button type="button" className="jw-btn-primary" style={{ flex: 1 }} onClick={() => setGroundingOpen(false)}>
                Selesai · Tarik napas lega
              </button>
            )}
          </div>
        </div>
      </BottomSheetModal>
    </div>
  );
}
