import { toastStore } from '../toast'
import { useStore } from '../storage'
import { createPortal } from 'react-dom'
import { fullscreenElement, usePortalTarget } from '../viewport'

export default function ToastHost() {
  const toasts = useStore(toastStore)
  const target = usePortalTarget()
  const host = (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} className="toast">
          <span className="toast-icon" aria-hidden="true">{t.icon}</span>
          <div><b>{t.title}</b><div>{t.body}</div></div>
        </div>
      ))}
    </div>
  )
  // While a game is full screen, everything outside it is hidden, so the toasts move inside it.
  return target && target === fullscreenElement() ? createPortal(host, target) : host
}
