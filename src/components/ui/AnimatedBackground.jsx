import { useMemo } from 'react';

const seeded = (index, salt) => {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export default function AnimatedBackground() {
  // Generate 60 floating organic particles with deterministic positions, sizes, speeds, and delays
  const particles = useMemo(() => {
    const palette = ['#4F7259', '#6F9279', '#C4704F', '#3E5B47', '#9BB8A3'];
    return Array.from({ length: 60 }).map((_, i) => {
      const size = Math.floor(seeded(i, 1) * 9) + 4; // 4px to 13px
      const left = (seeded(i, 2) * 98 + 1).toFixed(2);
      const top = (seeded(i, 3) * 98 + 1).toFixed(2);
      const duration = (seeded(i, 4) * 16 + 12).toFixed(1); // 12s to 28s
      const delay = (seeded(i, 5) * -20).toFixed(1);
      const opacity = (seeded(i, 6) * 0.35 + 0.35).toFixed(2);
      const color = palette[i % palette.length];

      return {
        id: i,
        style: {
          width: `${size}px`,
          height: `${size}px`,
          left: `${left}%`,
          top: `${top}%`,
          backgroundColor: color,
          opacity,
          boxShadow: `0 0 ${size * 2}px ${color}66, 0 0 ${size}px rgba(250, 246, 239, 0.7)`,
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
        },
      };
    });
  }, []);

  return (
    <div className="global-animated-bg" aria-hidden="true">
      {/* Floating Ambient Glow Orbs */}
      <div className="global-bg-orb global-orb-1"></div>
      <div className="global-bg-orb global-orb-2"></div>
      <div className="global-bg-orb global-orb-3"></div>
      <div className="global-bg-orb global-orb-4"></div>
      <div className="global-bg-orb global-orb-5"></div>

      {/* Subtle Dot Mesh Grid */}
      <div className="global-mesh-grid"></div>

      {/* Floating Particles Layer */}
      <div className="particles-container">
        {particles.map((p) => (
          <div key={p.id} className="floating-particle" style={p.style} />
        ))}
      </div>
    </div>
  );
}

