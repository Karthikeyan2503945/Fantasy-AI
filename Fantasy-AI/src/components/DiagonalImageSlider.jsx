import React from 'react'

// Import all local images from src/assets
import img1 from '../assets/img-1.jpg'
import img2 from '../assets/img-2.jpg'
import img3 from '../assets/img-3.jpg'
import img4 from '../assets/img-4.jpg'
import img5 from '../assets/img-5.jpg'
import img6 from '../assets/img-6.jpg'
import img7 from '../assets/img-7.jpg'
import img8 from '../assets/img-8.jpg'
import img9 from '../assets/img-9.jpg'

/**
 * DEFAULT_SLIDER_IMAGES
 * Uses strictly local assets from src/assets representing social media content themes.
 */
export const DEFAULT_SLIDER_IMAGES = [
  { id: 'asset-1', title: 'Spicy Pizza Craft', category: 'Food & Culinary', src: img1 },
  { id: 'asset-2', title: 'Artisan Burger', category: 'Food & Drink', src: img2 },
  { id: 'asset-3', title: 'Skyline Metropolis', category: 'Architecture', src: img3 },
  { id: 'asset-4', title: 'Custom Cafe Racer', category: 'Automotive', src: img4 },
  { id: 'asset-5', title: 'Cyber Neon Portrait', category: 'Fashion & Style', src: img5 },
  { id: 'asset-6', title: 'Viral Reels & Story', category: 'Social Media', src: img6 },
  { id: 'asset-7', title: 'Creative Lifestyle', category: 'Lifestyle', src: img7 },
  { id: 'asset-8', title: 'Visual Motion', category: 'Digital Art', src: img8 },
  { id: 'asset-9', title: 'Everyday Moments', category: 'Culture & Vibe', src: img9 },
]

/**
 * Distribute the images across columns for natural rhythm and flow
 */
const distributeToColumns = (images, numColumns = 4) => {
  const columns = Array.from({ length: numColumns }, () => [])
  images.forEach((img, idx) => {
    columns[idx % numColumns].push(img)
  })
  return columns
}

/**
 * DiagonalImageSlider
 *
 * An animated, high-performance background slider built with React and Tailwind CSS.
 * Continuous diagonal movement from top-right to bottom-left with zero external URLs.
 *
 * @param {Array} images - Custom array of image objects [{ id, src, title, category }]
 * @param {number} speed - Base animation duration in seconds (default: 42s for steady, smooth flow)
 * @param {number} tiltAngle - Tilt angle in degrees (default: -22deg)
 * @param {number} columnsCount - Number of visual columns (default: 4)
 * @param {string} overlayOpacity - Overlay backdrop styling for optimal contrast
 * @param {React.ReactNode} children - Foreground content
 */
export default function DiagonalImageSlider({
  images = DEFAULT_SLIDER_IMAGES,
  speed = 42,
  tiltAngle = -22,
  columnsCount = 4,
  overlayOpacity = 'bg-slate-950/45',
  children,
  className = '',
}) {
  const columnData = distributeToColumns(images, columnsCount)

  // Staggered column speeds for multi-depth rhythm while ensuring each track loops seamlessly
  const columnSpeeds = [
    speed * 1.0,
    speed * 1.08,
    speed * 0.94,
    speed * 1.04,
    speed * 0.98,
  ]

  return (
    <div className={`relative min-h-screen w-full overflow-hidden bg-slate-950 ${className}`}>
      {/* 
        ========================================================================
        ANIMATION KEYFRAMES (Pure CSS)
        Seamless loop math:
        - Downward translateY translation within a -22deg rotated container
        - Produces continuous diagonal slide from top-right to bottom-left
        - Duplicated array ensures 100% seamless continuity with no jumps/glitches
        ========================================================================
      */}
      <style>{`
        @keyframes diagonalSlideDown {
          0% {
            transform: translate3d(0, -50%, 0);
          }
          100% {
            transform: translate3d(0, 0%, 0);
          }
        }

        .diagonal-track {
          will-change: transform;
          animation-name: diagonalSlideDown;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .diagonal-track {
            animation-duration: 180s !important;
          }
        }
      `}</style>

      {/* 
        ========================================================================
        SLIDER BACKGROUND VIEWPORT
        Oversized & rotated container for full edge-to-edge coverage
        ========================================================================
      */}
      <div
        className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute flex gap-6 sm:gap-8 md:gap-10"
          style={{
            width: '180vw',
            height: '260vh',
            left: '-40vw',
            top: '-70vh',
            transform: `rotate(${tiltAngle}deg)`,
            transformOrigin: 'center center',
          }}
        >
          {columnData.map((colImages, colIndex) => {
            // Duplicate images to create continuous infinite loop
            const duplicatedImages = [...colImages, ...colImages, ...colImages]
            const colDuration = columnSpeeds[colIndex % columnSpeeds.length]

            return (
              <div
                key={`col-${colIndex}`}
                className="flex-1 flex flex-col min-w-[220px] sm:min-w-[280px] md:min-w-[340px] lg:min-w-[380px]"
              >
                <div
                  className="diagonal-track flex flex-col gap-6 sm:gap-8 md:gap-10"
                  style={{
                    animationDuration: `${colDuration}s`,
                  }}
                >
                  {duplicatedImages.map((img, imgIndex) => (
                    <div
                      key={`img-${colIndex}-${imgIndex}-${img.id}`}
                      className="group relative overflow-hidden rounded-3xl bg-slate-900/80 shadow-2xl shadow-black/80 ring-1 ring-white/20 transition-all duration-300"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden">
                        <img
                          src={img.src}
                          alt={img.title || 'Social media project asset'}
                          loading={imgIndex < 4 ? 'eager' : 'lazy'}
                          className="h-full w-full object-cover object-center transform transition-transform duration-700"
                        />

                        {/* Subtle inner card vignette and gradient */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/15" />

                        {/* Social category pill badge */}
                        {img.category && (
                          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                            <span className="inline-block rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold tracking-wide text-slate-200 backdrop-blur-md border border-white/20 shadow-md">
                              {img.category}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* 
          ========================================================================
          CONTRAST & READABILITY OVERLAYS
          Balanced to make the animated background clearly prominent & vibrant
          while keeping foreground text & CTAs crystal clear
          ========================================================================
        */}
        {/* Semi-transparent dark overlay */}
        <div className={`absolute inset-0 ${overlayOpacity} backdrop-blur-[1px]`} />

        {/* Soft radial contrast enhancer for center content */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(2, 6, 23, 0.70) 0%, rgba(2, 6, 23, 0.45) 50%, rgba(2, 6, 23, 0.92) 100%)',
          }}
        />

        {/* Smooth top and bottom viewport edge fades */}
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-slate-950 via-slate-950/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
      </div>

      {/* 
        ========================================================================
        FOREGROUND CONTENT
        ========================================================================
      */}
      {children && (
        <div className="relative z-10 flex min-h-screen w-full flex-col justify-between">
          {children}
        </div>
      )}
    </div>
  )
}
