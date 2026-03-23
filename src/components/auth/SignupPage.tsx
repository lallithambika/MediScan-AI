/**
 * Signup Page Component
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Lock, User, ChevronRight, Check } from 'lucide-react'
import { Card } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { useAuth } from '../../hooks/useAuth'

export function SignupPage() {
  const { register, error, isLoading, clearError } = useAuth()
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()

    if (!formData.fullName || !formData.email || !formData.password || !formData.confirmPassword) {
      return
    }

    if (formData.password !== formData.confirmPassword) {
      return
    }

    if (!agreeTerms) {
      return
    }

    try {
      await register(formData.email, formData.password, formData.fullName)
      setSubmitted(true)
    } catch (err) {
      // Error is handled by hook
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="text-center space-y-6">
            <div className="inline-flex h-12 w-12 rounded-full bg-green-100 items-center justify-center mx-auto">
              <Check className="h-6 w-6 text-green-600" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">Check Your Email</h2>
              <p className="text-sm text-slate-600 mt-2">
                We've sent a verification link to <strong>{formData.email}</strong>
              </p>
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-700">
                Click the link in the email to verify your account and login.
              </p>
            </div>

            <Link to="/login">
              <Button className="w-full gap-2 justify-center">
                Back to Login
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    )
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

        {/* Signup Card */}
        <Card className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Create Account</h2>
            <p className="text-xs text-slate-600 mt-1">Sign up to get started</p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div className="relative">
              <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <Input
                type="text"
                name="fullName"
                placeholder="Full name"
                value={formData.fullName}
                onChange={handleChange}
                disabled={isLoading}
                className="pl-10"
                required
              />
            </div>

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
                placeholder="Password (min 8 characters)"
                value={formData.password}
                onChange={handleChange}
                disabled={isLoading}
                className="pl-10"
                minLength={8}
                required
              />
            </div>

            {/* Confirm Password */}
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <Input
                type="password"
                name="confirmPassword"
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={handleChange}
                disabled={isLoading}
                className="pl-10"
                required
              />
            </div>

            {formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <p className="text-xs text-red-600">Passwords do not match</p>
            )}

            {/* Terms Checkbox */}
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                disabled={isLoading}
                className="mt-1 h-4 w-4 rounded border-slate-300"
                required
              />
              <span className="text-xs text-slate-600">
                I agree to the Terms of Service and Privacy Policy
              </span>
            </label>

            {/* Signup Button */}
            <Button
              type="submit"
              disabled={isLoading || !agreeTerms}
              className="w-full gap-2 justify-center"
            >
              {isLoading ? 'Creating Account...' : 'Sign Up'}
              {!isLoading && <ChevronRight className="h-4 w-4" />}
            </Button>
          </form>

          {/* Login Link */}
          <p className="text-xs text-center text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-medium">
              Sign in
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
