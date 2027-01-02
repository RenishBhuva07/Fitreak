import Updates from './app/Updates'
import { StrictMode, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './app/App'
import {
  attemptSafeReload,
  getReloadBlockedMessage,
  type ReloadBlockReason,
} from './app/recovery'
import { ErrorState } from './shared/ErrorState'
import { classifyError, sanitizeErrorForLog } from './shared/errorClassification'
import './index.css'

interface BoundaryState {
  error: unknown
  hasError: boolean
  retryCount: number
  blockedReason: ReloadBlockReason | null
}

export class Boundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null, hasError: false, retryCount: 0, blockedReason: null }

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { error, hasError: true, blockedReason: null }
  }

  componentDidCatch(error: unknown) {
    console.error('Root boundary caught error:', sanitizeErrorForLog(error))
  }

  handleRetry = () => {
    const kind = classifyError(this.state.error)
    if (kind === 'offline') {
      window.dispatchEvent(new Event('fitreak:check-network'))
      if (typeof navigator === 'undefined' || navigator.onLine) {
        this.setState((prev) => ({
          hasError: false,
          error: null,
          retryCount: prev.retryCount + 1,
          blockedReason: null,
        }))
      }
      return
    }

    const exhaustRetries = kind === 'unexpected' && this.state.retryCount >= 2
    if (kind === 'chunk-load' || exhaustRetries) {
      const pathname = typeof window !== 'undefined' ? window.location.pathname : '/'
      const result = attemptSafeReload({
        pathname,
        error: this.state.error,
      })
      if (!result.reloaded) {
        this.setState({ blockedReason: result.reason })
      }
      return
    }

    this.setState((prev) => ({
      hasError: false,
      error: null,
      retryCount: prev.retryCount + 1,
      blockedReason: null,
    }))
  }

  render() {
    if (this.state.hasError) {
      const kind = classifyError(this.state.error)
      const exhaustRetries = kind === 'unexpected' && this.state.retryCount >= 2
      return (
        <main className="error-state-shell">
          <ErrorState
            kind={kind}
            primaryLabel={exhaustRetries ? 'Reload Fitreak' : undefined}
            onPrimaryAction={this.handleRetry}
            statusMessage={getReloadBlockedMessage(this.state.blockedReason)}
          />
        </main>
      )
    }
    return this.props.children
  }
}

const rootElement = typeof document !== 'undefined' ? document.getElementById('root') : null
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <Boundary>
        <BrowserRouter>
          <Updates />
          <App />
        </BrowserRouter>
      </Boundary>
    </StrictMode>,
  )
}
