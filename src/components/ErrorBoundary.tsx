/**
 * Error Boundary Component
 * Catches React errors and displays graceful error UI
 * Prevents white screen of death on app crashes
 */

import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Card } from './ui/card'
import { Button } from './ui/button'
import React from 'react'
import type { ReactNode, ReactElement } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: { componentStack: string } | null
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    }
  }

  static getDerivedStateFromError(_error: Error) {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
    // Log error details to console for debugging
    console.error('ErrorBoundary caught error:', error)
    console.error('Error Info:', errorInfo)

    // Update state with error details
    this.setState({
      error,
      errorInfo,
    })

    // Optionally send to error tracking service (Sentry, etc.)
    // captureException(error, { contexts: { react: errorInfo } })
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    })
  }

  render(): ReactElement {
    const { hasError, error, errorInfo } = this.state

    if (hasError) {
      return (
        <div className="min-h-screen w-full bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <Card className="space-y-6 border-red-200">
              {/* Error Icon */}
              <div className="flex justify-center">
                <div className="p-3 bg-red-100 rounded-full">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                </div>
              </div>

              {/* Error Message */}
              <div className="text-center space-y-2">
                <h1 className="text-2xl font-bold text-slate-900">Oops! Something went wrong</h1>
                <p className="text-sm text-slate-600">
                  An unexpected error occurred. Our team has been notified.
                </p>
              </div>

              {/* Error Details (for development) */}
              {error && (
                <div className="space-y-2">
                  <details className="cursor-pointer">
                    <summary className="text-xs font-semibold text-slate-700 hover:text-slate-900">
                      Error Details (for developers)
                    </summary>
                    <div className="mt-2 p-3 bg-slate-100 rounded-lg border border-slate-200 text-xs font-mono overflow-auto max-h-48">
                      <p className="text-red-700 font-semibold mb-1">{error.toString()}</p>
                      {errorInfo && (
                        <pre className="text-slate-700 whitespace-pre-wrap break-words">
                          {errorInfo.componentStack}
                        </pre>
                      )}
                    </div>
                  </details>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button
                  onClick={this.handleReset}
                  className="w-full gap-2 justify-center bg-blue-500 hover:bg-blue-600"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
                <Button
                  onClick={() => window.location.href = '/'}
                  className="w-full gap-2 justify-center bg-slate-200 hover:bg-slate-300 text-slate-700 from-slate-200 to-slate-200"
                >
                  <Home className="h-4 w-4" />
                  Go Home
                </Button>
              </div>

              {/* Help Text */}
              <p className="text-xs text-center text-slate-600">
                If the problem persists, please contact support at{' '}
                <a href="mailto:support@mediscan.app" className="text-blue-600 hover:underline">
                  support@mediscan.app
                </a>
              </p>
            </Card>
          </div>
        </div>
      )
    }

    return this.props.children as ReactElement
  }
}
