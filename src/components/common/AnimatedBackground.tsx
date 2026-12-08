/**
 * Fixed, static dark background used behind public pages.
 */
export default function AnimatedBackground({ className = '' }: { className?: string }) {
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
    </div>
  )
}
