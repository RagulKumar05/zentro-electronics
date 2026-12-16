import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react'
import logo from '../assets/images/zentro_logo.png'
import {
  REMEMBERED_EMAIL_KEY,
  REMEMBER_ME_KEY,
  supabase,
} from '../supabaseClient'
import { getAuthRedirectUrl } from '../constants/store'

function SignIn() {
  const navigate = useNavigate()
  const redirectTimerRef = useRef(null)

  const [showPassword, setShowPassword] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isError, setIsError] = useState(false)

  const [formData, setFormData] = useState(() => {
    try {
      const rememberedEmail =
        window.localStorage.getItem(REMEMBERED_EMAIL_KEY) || ''
      const rememberFlag =
        window.localStorage.getItem(REMEMBER_ME_KEY) !== 'false'
      return {
        email: rememberedEmail,
        password: '',
        rememberMe: rememberFlag,
      }
    } catch {
      return {
        email: '',
        password: '',
        rememberMe: true,
      }
    }
  })

  useEffect(() => {
    let mounted = true

    const redirectForUser = async (user) => {
      if (!user || !mounted) return

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle()

      if (!mounted) return

      const isAdmin = roleData?.role === 'admin'

      try {
        if (!isAdmin && user.email) {
          window.localStorage.setItem(REMEMBER_ME_KEY, 'true')
          window.localStorage.setItem(REMEMBERED_EMAIL_KEY, user.email)
        }
      } catch {
        // Ignore storage errors
      }

      navigate(isAdmin ? '/admin' : '/', { replace: true })
    }

    const checkExistingSession = async () => {
      const { data } = await supabase.auth.getSession()
      if (data?.session?.user) {
        await redirectForUser(data.session.user)
      }
    }

    checkExistingSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user && mounted) {
        redirectForUser(session.user)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
      }
    }
  }, [navigate])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))

    setMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const trimmedEmail = formData.email.trim()
    if (!trimmedEmail || !formData.password) {
      setIsError(true)
      setMessage('Please enter both your email address and password.')
      return
    }

    setMessage('')
    setIsError(false)
    setIsLoading(true)

    try {
      window.localStorage.setItem(
        REMEMBER_ME_KEY,
        formData.rememberMe ? 'true' : 'false'
      )

      if (formData.rememberMe) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail)
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY)
      }
    } catch {
      // Ignore storage access errors
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: formData.password,
      })

      if (error) {
        throw error
      }

      if (data.user) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', data.user.id)
          .maybeSingle()

        const isAdmin = roleData?.role === 'admin'

        setMessage(
          isAdmin
            ? 'Admin login successful! Switching to Admin Panel...'
            : 'Login successful! Welcome to ZENTRO.'
        )
        setIsError(false)

        redirectTimerRef.current = setTimeout(() => {
          navigate(isAdmin ? '/admin' : '/', { replace: true })
        }, 600)
      }
    } catch (error) {
      setIsError(true)

      if (error.message === 'Invalid login credentials') {
        setMessage('Invalid email or password. Please try again.')
      } else if (error.message === 'Email not confirmed') {
        setMessage('Please verify your email before signing in.')
      } else {
        setMessage(error.message || 'Something went wrong. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleForgotPassword = () => {
    setResetEmail(formData.email.trim())
    setMessage('')
    setIsError(false)
    setForgotMode(true)
  }

  const handleSendResetLink = async (e) => {
    e.preventDefault()

    const trimmedEmail = resetEmail.trim()
    if (!trimmedEmail) {
      setIsError(true)
      setMessage('Please enter your registered email address.')
      return
    }

    setIsLoading(true)
    setMessage('')
    setIsError(false)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: getAuthRedirectUrl('/reset-password'),
      })

      if (error) throw error

      setIsError(false)
      setMessage(
        'Password reset link sent! Please check your email inbox and spam folder.'
      )
    } catch (error) {
      setIsError(true)
      setMessage(error.message || 'Unable to send password reset email.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F1F3F6] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6 sm:p-8">
        <Link
          to="/"
          className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-7"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="text-center mb-8">
          <img
            src={logo}
            alt="ZENTRO Logo"
            className="h-16 mx-auto object-contain"
          />

          <h1 className="text-2xl font-bold text-[#172337] mt-5">
            {forgotMode ? 'Forgot Password?' : 'Welcome Back!'}
          </h1>

          <p className="text-gray-500 text-sm mt-2">
            {forgotMode
              ? 'Enter your email and we will send you a reset link.'
              : 'Sign in to continue shopping with ZENTRO.'}
          </p>
        </div>

        {forgotMode ? (
          <form onSubmit={handleSendResetLink} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>

              <div className="flex items-center border border-gray-300 rounded-lg px-3 focus-within:border-blue-600">
                <Mail size={19} className="text-gray-400" />

                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value)
                    setMessage('')
                  }}
                  placeholder="Enter your email"
                  required
                  className="w-full p-3 outline-none text-sm"
                />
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
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition"
            >
              {isLoading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => {
                setForgotMode(false)
                setMessage('')
                setIsError(false)
              }}
              className="w-full text-sm text-blue-600 font-semibold hover:underline"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>

              <div className="flex items-center border border-gray-300 rounded-lg px-3 focus-within:border-blue-600">
                <Mail size={19} className="text-gray-400" />

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  required
                  className="w-full p-3 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>

              <div className="flex items-center border border-gray-300 rounded-lg px-3 focus-within:border-blue-600">
                <Lock size={19} className="text-gray-400" />

                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  className="w-full p-3 outline-none text-sm"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-blue-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="accent-blue-600"
                />
                Remember Me
              </label>

              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-blue-600 hover:underline"
              >
                Forgot Password?
              </button>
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
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition"
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-gray-600 mt-7">
          Don&apos;t have an account?{' '}
          <Link
            to="/signup"
            className="text-blue-600 font-semibold hover:underline"
          >
            Create Account
          </Link>
        </p>
      </div>
    </div>
  )
}

export default SignIn
