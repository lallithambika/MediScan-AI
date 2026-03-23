/**
 * Login Page Component
 */

import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Mail, Lock, ChevronRight } from 'lucide-react'
import { Card } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { useAuth } from '../../hooks/useAuth'

export function LoginPage() {
  const navigate = useNavigate()
  const { login, error, isLoading, clearError } = useAuth()
  const [formData, setFormData] = useState({ email: '', password: '' })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()

    if (!formData.email || !formData.password) {
      return
    }

    try {
      await login(formData.email, formData.password)
      navigate('/dashboard')
    } catch (err) {
      // Error is handled by hook
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 rounded-2xl bg-white shadow-sm items-center justify-center mb-4 p-1.5 hover:shadow-md transition-shadow">
            <img src="/app-logo.png" alt="MediScan AI" className="h-full w-full object-contain" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">MediScan AI</h1>
          <p className="text-sm text-slate-600 mt-1">Smart Healthcare Assistant</p>
        </div>

        {/* Login Card */}
        <Card className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Welcome Back</h2>
            <p className="text-xs text-slate-600 mt-1">Sign in to your account</p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <Input
                type="email"
                name="email"
                placeholder="Email address"
                value={formData.email}
                onChange={handleChange}
                disabled={isLoading}
                className="pl-10"
                required
              />
            </div>

            {/* Password */}
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <Input
                type="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                disabled={isLoading}
                className="pl-10"
                required
              />
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full gap-2 justify-center"
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
              {!isLoading && <ChevronRight className="h-4 w-4" />}
            </Button>
          </form>

          {/* Signup Link */}
          <p className="text-xs text-center text-slate-600">
            No account yet?{' '}
            <Link to="/signup" className="text-blue-600 hover:underline font-medium">
              Create one
            </Link>
          </p>
        </Card>

        {/* Footer */}
        <p className="text-xs text-center text-slate-600 mt-6">
          Your data is secure and encrypted. We comply with HIPAA regulations.
        </p>
      </div>
    </div>
  )
}
