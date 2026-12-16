
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    UserRound,
    Mail,
    Phone,
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
} from 'lucide-react'
import logo from '../assets/images/zentro_logo.png'
import { REMEMBERED_EMAIL_KEY, REMEMBER_ME_KEY, supabase } from '../supabaseClient'
import { getAuthRedirectUrl } from '../constants/store'

function SignUp() {
    const navigate = useNavigate()
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
    })

    const [message, setMessage] = useState('')
    const [messageType, setMessageType] = useState('info')
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    useEffect(() => {
        let mounted = true

        const redirectIfSignedIn = async () => {
            const { data } = await supabase.auth.getSession()
            const user = data?.session?.user
            if (!user || !mounted) return

            const { data: roleData } = await supabase
                .from('user_roles')
                .select('role')
                .eq('user_id', user.id)
                .maybeSingle()

            if (mounted) {
                navigate(roleData?.role === 'admin' ? '/admin' : '/', { replace: true })
            }
        }

        redirectIfSignedIn()

        return () => {
            mounted = false
        }
    }, [navigate])

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        })

        setMessage('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
            setMessage('Please enter your full name.')
            setMessageType('error')
            return
        }

        if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
            setMessage('Please enter a valid 10-digit mobile number.')
            setMessageType('error')
            return
        }

        if (formData.password.length < 8) {
            setMessage('Password must contain at least 8 characters.')
            setMessageType('error')
            return
        }

        if (formData.password !== formData.confirmPassword) {
            setMessage('Passwords do not match.')
            setMessageType('error')
            return
        }

        setLoading(true)
        setMessage('')

        try {
            const trimmedEmail = formData.email.trim()
            try {
                window.localStorage.setItem(REMEMBER_ME_KEY, 'true')
                window.localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail)
            } catch {
                // Ignore storage errors
            }

            const { data, error } = await supabase.auth.signUp({
                email: trimmedEmail,
                password: formData.password,
                options: {
                    emailRedirectTo: getAuthRedirectUrl('/signin'),
                    data: {
                        full_name: formData.fullName.trim(),
                        phone: formData.phone.trim(),
                    },
                },
            })

            if (error) {
                throw error
            }

            if (data.user && data.session) {
                setMessage(
                    'Your ZENTRO account has been created! Signing you in...'
                )
                setMessageType('success')
                navigate('/', { replace: true })
                return
            } else {
                setMessage(
                    'Registration successful! Open the verification link sent to your email once — after verifying, you will stay signed in automatically.'
                )
            }

            setMessageType('success')

            setFormData({
                fullName: '',
                email: '',
                phone: '',
                password: '',
                confirmPassword: '',
            })

        } catch (error) {
            setMessage(error.message || 'Registration failed. Please try again.')
            setMessageType('error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-[#F1F3F6] flex items-center justify-center p-4">

            <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6 sm:p-8">

                <Link
                    to="/"
                    className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-6"
                >
                    <ArrowLeft size={18} />
                    Back to Home
                </Link>

                <div className="text-center mb-7">
                    <img
                        src={logo}
                        alt="ZENTRO Logo"
                        className="h-16 mx-auto object-contain"
                    />

                    <h1 className="text-2xl font-bold text-[#172337] mt-4">
                        Create Your Account
                    </h1>

                    <p className="text-gray-500 text-sm mt-2">
                        Join ZENTRO and explore your world of technology.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Full Name
                        </label>

                        <div className="relative">
                            <UserRound
                                className="absolute left-3 top-3 text-gray-400"
                                size={19}
                            />

                            <input
                                type="text"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                placeholder="Enter your full name"
                                required
                                className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email Address
                        </label>

                        <div className="relative">
                            <Mail
                                className="absolute left-3 top-3 text-gray-400"
                                size={19}
                            />

                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter your email"
                                required
                                className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Mobile Number
                        </label>

                        <div className="relative">
                            <Phone
                                className="absolute left-3 top-3 text-gray-400"
                                size={19}
                            />

                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="Enter your mobile number"
                                pattern="[0-9]{10}"
                                maxLength={10}
                                required
                                className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Password
                        </label>

                        <div className="relative">
                            <Lock
                                className="absolute left-3 top-3 text-gray-400"
                                size={19}
                            />

                            <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Create a password (min. 8 characters)"
                                minLength={8}
                                required
                                className="w-full border border-gray-300 rounded-lg pl-10 pr-10 py-3 outline-none focus:border-blue-600"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute right-3 top-3 text-gray-400 hover:text-blue-600"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Confirm Password
                        </label>

                        <div className="relative">
                            <Lock
                                className="absolute left-3 top-3 text-gray-400"
                                size={19}
                            />

                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm your password"
                                required
                                className="w-full border border-gray-300 rounded-lg pl-10 pr-10 py-3 outline-none focus:border-blue-600"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                className="absolute right-3 top-3 text-gray-400 hover:text-blue-600"
                                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            >
                                {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                            </button>
                        </div>
                    </div>

                    <label className="flex items-start gap-2 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            required
                            className="mt-1 accent-blue-600"
                        />

                        <span>
                            I agree to the Terms & Conditions and Privacy Policy.
                        </span>
                    </label>

                    {message && (
                        <p
                            role="status"
                            className={`text-sm rounded-lg p-3 ${messageType === 'success'
                                    ? 'text-green-700 bg-green-50'
                                    : messageType === 'error'
                                        ? 'text-red-700 bg-red-50'
                                        : 'text-blue-700 bg-blue-50'
                                }`}
                        >
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition"
                    >
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </button>

                </form>

                <p className="text-center text-sm text-gray-600 mt-6">
                    Already have an account?{' '}
                    <Link
                        to="/signin"
                        className="text-blue-600 font-semibold hover:underline"
                    >
                        Sign In
                    </Link>
                </p>

            </div>
        </div>
    )
}

export default SignUp
