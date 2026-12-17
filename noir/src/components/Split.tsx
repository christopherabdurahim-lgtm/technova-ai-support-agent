import { Fragment, type CSSProperties } from 'react'

interface Props {
  text: string
  by?: 'chars' | 'words'
  /** Wrap each unit in an overflow mask so it can rise out of a slot. */
  mask?: boolean
  className?: string
  unitClassName?: string
  style?: CSSProperties
}

/**
 * Splits a string into animatable spans while keeping the real text
 * available to screen readers via aria-label.
 */
export function Split({ text, by = 'chars', mask = true, className = '', unitClassName = '', style }: Props) {
  const words = text.split(' ')
  const unit = (content: string, key: string | number, kind: 'char' | 'word') => {
    const inner = (
      <span className={`split-unit ${unitClassName}`} data-unit={kind}>
        {content}
      </span>
    )
    return mask ? (
      <span key={key} className="split-mask">
        {inner}
      </span>
    ) : (
      <Fragment key={key}>{inner}</Fragment>
    )
  }
  return (
    <span aria-label={text} role="text" className={className} style={style}>
      {words.map((w, wi) => (
        <span key={wi} aria-hidden className="inline-block whitespace-nowrap" data-word style={{ marginRight: wi < words.length - 1 ? '0.22em' : 0 }}>
          {by === 'words' ? unit(w, wi, 'word') : [...w].map((c, ci) => unit(c, ci, 'char'))}
        </span>
      ))}
    </span>
  )
}
