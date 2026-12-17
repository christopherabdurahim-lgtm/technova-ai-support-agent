import { forwardRef } from 'react'

/**
 * NOIR wordmark: monoline geometric letters with a crimson slash through
 * the O. Every path uses pathLength=1 so it can be drawn with dashoffset.
 */
export const Logo = forwardRef<SVGSVGElement, { className?: string; strokeWidth?: number; title?: string }>(
  function Logo({ className = '', strokeWidth = 2.6, title = 'NOIR' }, ref) {
    return (
      <svg ref={ref} viewBox="-4 -6 150 52" className={className} role="img" aria-label={title} fill="none">
        <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="miter" strokeLinecap="square" data-letters>
          <path pathLength={1} d="M1 40V1l28 38V0" />
          <path pathLength={1} d="M52 1h20l8 8v22l-8 8H52l-8-8V9z" />
          <path pathLength={1} d="M95 0v40" />
          <path pathLength={1} d="M110 40V1h22l8 8v6l-8 8h-22m14 0 16 17" />
        </g>
        <path pathLength={1} d="M57 46 67-6" stroke="#e0102a" strokeWidth={strokeWidth * 1.15} data-slash />
      </svg>
    )
  },
)
