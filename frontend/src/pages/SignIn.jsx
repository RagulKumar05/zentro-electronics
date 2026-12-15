
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
} from 'lucide-react'
import logo from '../assets/images/zentro_logo.png'
import { supabase } from '../supabaseClient'

function SignIn() {
    const navigate = useNavigate()

    const [showPassword, setShowPassword] = useState(false)
    const [message, setMessage] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isError, setIsError] = useState(false)

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        rememberMe: false,
    })

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target

        setFormData({
            ...formData,
            [name]: type === 'checkbox' ? checked : value,
        })

        setMessage('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        setMessage('')
        setIsError(false)
        setIsLoading(true)

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: formData.email.trim(),
                password: formData.password,
            })

            if (error) {
                throw error
            }

            if (data.user) {
                setMessage('Login successful! Welcome to ZENTRO.')
                setIsError(false)

                setTimeout(() => {
                    navigate('/')
                }, 1000)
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
        setMessage('Password reset functionality will be added next.')
        setIsError(false)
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
                        Welcome Back!
                    </h1>

                    <p className="text-gray-500 text-sm mt-2">
                        Sign in to continue shopping with ZENTRO.
                    </p>
                </div>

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

                        <label className="flex items-center gap-2 text-gray-600">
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
                        <p className={`text-sm p-3 rounded-lg ${isError
                                ? 'text-red-600 bg-red-50'
                                : 'text-blue-600 bg-blue-50'
                            }`}>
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

                <p className="text-center text-sm text-gray-600 mt-7">
                    Don't have an account?{' '}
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
