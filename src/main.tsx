import Updates from './app/Updates'
import { StrictMode, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './app/App'
import { ErrorState } from './shared/ErrorState'
import { classifyError, sanitizeErrorForLog } from './shared/errorClassification'
import './index.css'
class Boundary extends Component<{ children: ReactNode }, { error: unknown; hasError: boolean }> {
  state = { error: null, hasError: false }
  static getDerivedStateFromError(error: unknown) {
    return { error, hasError: true }
  }
  componentDidCatch(error: unknown) {
    console.error('Root boundary caught error:', sanitizeErrorForLog(error))
  }
  render() {
    return this.state.hasError ? (
      <main className="error-state-shell">
        <ErrorState
          kind={classifyError(this.state.error)}
          onPrimaryAction={() => location.reload()}
        />
      </main>
    ) : (
      this.props.children
    )
  }
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boundary>
      <BrowserRouter>
        <Updates />
        <App />
      </BrowserRouter>
    </Boundary>
  </StrictMode>,
)
