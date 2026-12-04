import React, { useEffect } from 'react'

const CUBE_FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'] as const

interface CubeProps {
  size: number
  top: string
  left: string
  variant?: string
  speed?: string
  delay?: string
}

function Cube({ size, top, left, variant = '', speed = '', delay = '0s' }: CubeProps) {
  return (
    <div
      className="shape-3d"
      style={{ top, left, ['--s' as string]: `${size}px` } as React.CSSProperties}
    >
      <div className={`cube ${variant} ${speed}`} style={{ animationDelay: delay }}>
        {CUBE_FACES.map((face) => (
          <div key={face} className={`cube-face cube-face--${face}`} />
        ))}
      </div>
    </div>
  )
}

/**
 * Fixed, animated dark scene with floating 3D cubes, orbs, aurora glows and a drifting grid.
 * Layers move at different speeds on scroll (parallax) via the --scroll-y CSS variable,
 * so content scrolling over it creates a depth effect.
 */
export default function AnimatedBackground({ className = '' }: { className?: string }) {
  // Track scroll position into a CSS variable (rAF-throttled, no re-renders).
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      document.documentElement.style.setProperty('--scroll-y', String(window.scrollY))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div
      className={`pointer-events-none fixed inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Base fallback gradient (shows if no photo is set) */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-950 via-primary-800 to-primary-950" />
      {/* Background photo — drop your image at /public/background.jpg */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/background.jpg')" }}
      />
      {/* Dark overlay to keep content readable over the photo */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-950/80 via-primary-950/60 to-primary-950/85" />

      {/* Aurora glows — slowest parallax layer */}
      <div className="parallax absolute inset-0" style={{ '--p': 0.1 } as React.CSSProperties}>
        <div className="aurora h-96 w-96 bg-primary-500/40" style={{ top: '-6%', left: '-4%' }} />
        <div
          className="aurora h-[28rem] w-[28rem] bg-secondary-400/30"
          style={{ top: '40%', left: '68%', animationDelay: '-6s' }}
        />
      </div>

      {/* Drifting grid */}
      <div className="bg-grid absolute inset-0 opacity-60" />

      {/* Orbs + rings — mid parallax layer */}
      <div className="parallax absolute inset-0" style={{ '--p': 0.16 } as React.CSSProperties}>
        <div className="orb h-64 w-64 bg-primary-500/50" style={{ top: '8%', left: '6%' }} />
        <div
          className="orb h-72 w-72 bg-secondary-400/40"
          style={{ top: '55%', left: '72%', animationDelay: '-4s' }}
        />
        <div
          className="orb h-52 w-52 bg-accent-500/30"
          style={{ top: '70%', left: '10%', animationDelay: '-8s' }}
        />
        <div className="ring-3d h-72 w-72" style={{ top: '18%', left: '62%', animationDelay: '-6s' }} />
        <div className="ring-3d h-40 w-40" style={{ top: '62%', left: '30%', animationDelay: '-14s' }} />
      </div>

      {/* 3D cubes — fastest parallax layer */}
      <div className="scene parallax absolute inset-0" style={{ '--p': 0.28 } as React.CSSProperties}>
        <Cube size={140} top="16%" left="12%" speed="cube--slow" />
        <Cube size={90} top="62%" left="78%" variant="cube--gold" speed="cube--reverse" delay="-5s" />
        <Cube size={70} top="72%" left="20%" variant="cube--gold" delay="-9s" />
        <Cube size={60} top="30%" left="82%" speed="cube--slow" delay="-2s" />
      </div>
    </div>
  )
}
