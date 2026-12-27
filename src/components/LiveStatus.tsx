import type { ReactNode } from 'react'
import styles from './LiveStatus.module.css'

// A slot whose text a screen reader announces when it changes. It stays mounted
// while its content comes and goes: a region that arrives together with its text
// is often not announced.
export default function LiveStatus({ children }: { children: ReactNode }) {
  return (
    <div role="status" className={styles.slot}>
      {children}
    </div>
  )
}
