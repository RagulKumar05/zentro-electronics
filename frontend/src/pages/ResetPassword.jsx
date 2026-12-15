import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react'
import logo from '../assets/images/zentro_logo.png'
import { supabase } from '../supabaseClient'

function ResetPassword() {
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [checkingSession, setCheckingSession] = useState(true)
  const [hasRecoverySession, setHasRecoverySession] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let mounted = true

    const initRecovery = async () => {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      const queryParams = new URLSearchParams(window.location.search)
      const urlError =
        hashParams.get('error_description') || queryParams.get('error_description')

      if (urlError) {
        if (mounted) {
          setIsError(true)
          setMessage(urlError)
          setHasRecoverySession(false)
          setCheckingSession(false)
        }
        return
      }

      const { data, error } = await supabase.auth.getSession()

      if (mounted) {
        if (error || !data?.session) {
          setHasRecoverySession(false)
        } else {
          setHasRecoverySession(true)
        }
        setCheckingSession(false)
      }
    }

    initRecovery()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasRecoverySession(true)
        setCheckingSession(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setIsError(false)

    if (password.length < 8) {
      setIsError(true)
      setMessage('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setIsError(true)
      setMessage('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase.auth.updateUser({ password })

      if (error) throw error

      setDone(true)
      setIsError(false)
      setMessage('Your password has been reset successfully! Redirecting to Sign In...')

      setTimeout(() => {
        navigate('/signin', { replace: true })
      }, 1500)
    } catch (error) {
      setIsError(true)
      setMessage(error.message || 'Unable to reset password. Please request a new link.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F1F3F6] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6 sm:p-8">
        <Link
          to="/signin"
          className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-7"
        >
          <ArrowLeft size={18} />
          Back to Sign In
        </Link>

        <div className="text-center mb-8">
          <img
            src={logo}
            alt="ZENTRO Logo"
            className="h-16 mx-auto object-contain"
          />

          <h1 className="text-2xl font-bold text-[#172337] mt-5">
            Reset Password
          </h1>

          <p className="text-gray-500 text-sm mt-2">
            Choose a strong new password for your ZENTRO account.
          </p>
        </div>

        {checkingSession ? (
          <p className="text-center text-sm text-gray-500 py-6">
            Verifying reset link...
          </p>
        ) : !hasRecoverySession ? (
          <div className="text-center space-y-4">
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {message || 'This password reset link is invalid or has expired. Please request a new one from Sign In.'}
            </p>
            <Link
              to="/signin"
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg text-sm"
            >
              Go to Sign In
            </Link>
          </div>
        ) : done ? (
          <div className="text-center space-y-4 py-4">
            <CheckCircle size={44} className="mx-auto text-green-600" />
            <p className="text-sm text-green-700 bg-green-50 p-3 rounded-lg">
              {message}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Password
              </label>
              <div className="flex items-center border border-gray-300 rounded-lg px-3 focus-within:border-blue-600">
                <Lock size={19} className="text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setMessage('')
                  }}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                  className="w-full p-3 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-gray-400 hover:text-blue-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirm New Password
              </label>
              <div className="flex items-center border border-gray-300 rounded-lg px-3 focus-within:border-blue-600">
                <Lock size={19} className="text-gray-400" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    setMessage('')
                  }}
                  placeholder="Re-enter new password"
                  minLength={8}
                  required
                  className="w-full p-3 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="text-gray-400 hover:text-blue-600"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {message && (
              <p
                className={`text-sm p-3 rounded-lg ${
                  isError
                    ? 'text-red-600 bg-red-50'
                    : 'text-green-700 bg-green-50'
                }`}
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition"
            >
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default ResetPassword
