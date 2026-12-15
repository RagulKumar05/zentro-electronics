
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    LayoutDashboard, UserRound, Package, MapPin, Heart, Star,
    Settings, LogOut, Menu, X, Pencil, Save, XCircle, Plus,
    Trash2, Home, CheckCircle, ShoppingBag,
} from 'lucide-react'
import { supabase } from '../supabaseClient'

function CustomerDashboard({ user }) {
    const navigate = useNavigate()

    const [activePage, setActivePage] = useState('Dashboard')
    const [menuOpen, setMenuOpen] = useState(false)
    const [isLoggingOut, setIsLoggingOut] = useState(false)

    // Profile states
    const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '')
    const [phone, setPhone] = useState(user?.user_metadata?.phone || '')
    const [isEditing, setIsEditing] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState('')
    const [messageType, setMessageType] = useState('')

    // Address states
    const emptyAddress = {
        full_name: fullName,
        phone,
        address_line: '',
        city: '',
        state: '',
        pincode: '',
        landmark: '',
        is_default: false,
    }

    const [addresses, setAddresses] = useState([])
    const [addressForm, setAddressForm] = useState(emptyAddress)
    const [showAddressForm, setShowAddressForm] = useState(false)
    const [editingAddressId, setEditingAddressId] = useState(null)
    const [isLoadingAddresses, setIsLoadingAddresses] = useState(false)
    const [isSavingAddress, setIsSavingAddress] = useState(false)
    const [addressMessage, setAddressMessage] = useState('')
    const [addressMessageType, setAddressMessageType] = useState('')

    // Wishlist states
    const [wishlist, setWishlist] = useState([])
    const [isLoadingWishlist, setIsLoadingWishlist] = useState(false)
    const [wishlistMessage, setWishlistMessage] = useState('')
    const [wishlistMessageType, setWishlistMessageType] = useState('')

    const menuItems = [
        { name: 'Dashboard', icon: LayoutDashboard },
        { name: 'My Profile', icon: UserRound },
        { name: 'My Orders', icon: Package },
        { name: 'My Addresses', icon: MapPin },
        { name: 'My Wishlist', icon: Heart },
        { name: 'My Reviews', icon: Star },
        { name: 'Settings', icon: Settings },
    ]

    const displayName = fullName || user?.email?.split('@')[0] || 'Customer'

    // Logout
    const handleLogout = async () => {
        setIsLoggingOut(true)

        const { error } = await supabase.auth.signOut()

        if (error) {
            alert(error.message)
            setIsLoggingOut(false)
            return
        }

        navigate('/signin', { replace: true })
    }

    // Save Profile
    const handleSaveProfile = async (event) => {
        event.preventDefault()

        if (!fullName.trim()) {
            setMessage('Please enter your full name.')
            setMessageType('error')
            return
        }

        if (phone.trim() && !/^[0-9]{10}$/.test(phone.trim())) {
            setMessage('Please enter a valid 10-digit phone number.')
            setMessageType('error')
            return
        }

        setIsSaving(true)
        setMessage('')

        const { error } = await supabase.auth.updateUser({
            data: {
                ...user.user_metadata,
                full_name: fullName.trim(),
                phone: phone.trim(),
            },
        })

        setIsSaving(false)

        if (error) {
            setMessage(error.message)
            setMessageType('error')
            return
        }

        setMessage('Your profile has been updated successfully!')
        setMessageType('success')
        setIsEditing(false)
    }

    const handleCancelEdit = () => {
        setFullName(user?.user_metadata?.full_name || '')
        setPhone(user?.user_metadata?.phone || '')
        setIsEditing(false)
        setMessage('')
    }

    // Fetch Addresses
    const fetchAddresses = async () => {
        if (!user?.id) return

        setIsLoadingAddresses(true)

        const { data, error } = await supabase
            .from('addresses')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        setIsLoadingAddresses(false)

        if (error) {
            setAddressMessage(error.message)
            setAddressMessageType('error')
            return
        }

        setAddresses(data || [])
    }

    useEffect(() => {
        if (activePage === 'My Addresses') fetchAddresses()
    }, [activePage, user?.id])

    // Add Address
    const handleAddAddress = () => {
        setEditingAddressId(null)
        setAddressForm({
            ...emptyAddress,
            full_name: fullName,
            phone,
        })
        setAddressMessage('')
        setShowAddressForm(true)
    }

    // Edit Address
    const handleEditAddress = (address) => {
        setEditingAddressId(address.id)
        setAddressForm({
            full_name: address.full_name,
            phone: address.phone,
            address_line: address.address_line,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            landmark: address.landmark || '',
            is_default: address.is_default,
        })
        setAddressMessage('')
        setShowAddressForm(true)
    }

    const handleAddressChange = (event) => {
        const { name, value, type, checked } = event.target

        setAddressForm((previous) => ({
            ...previous,
            [name]: type === 'checkbox' ? checked : value,
        }))
    }

    // Save Address
    const handleSaveAddress = async (event) => {
        event.preventDefault()

        if (!user?.id) {
            setAddressMessage('Please sign in again.')
            setAddressMessageType('error')
            return
        }

        if (!/^[0-9]{10}$/.test(addressForm.phone.trim())) {
            setAddressMessage('Enter a valid 10-digit phone number.')
            setAddressMessageType('error')
            return
        }

        if (!/^[0-9]{6}$/.test(addressForm.pincode.trim())) {
            setAddressMessage('Enter a valid 6-digit PIN code.')
            setAddressMessageType('error')
            return
        }

        setIsSavingAddress(true)
        setAddressMessage('')

        const addressData = {
            full_name: addressForm.full_name.trim(),
            phone: addressForm.phone.trim(),
            address_line: addressForm.address_line.trim(),
            city: addressForm.city.trim(),
            state: addressForm.state.trim(),
            pincode: addressForm.pincode.trim(),
            landmark: addressForm.landmark.trim(),
            is_default: addressForm.is_default,
            user_id: user.id,
        }

        try {
            if (addressForm.is_default) {
                const { error } = await supabase
                    .from('addresses')
                    .update({ is_default: false })
                    .eq('user_id', user.id)

                if (error) throw error
            }

            let error

            if (editingAddressId) {
                const result = await supabase
                    .from('addresses')
                    .update(addressData)
                    .eq('id', editingAddressId)
                    .eq('user_id', user.id)

                error = result.error
            } else {
                const result = await supabase
                    .from('addresses')
                    .insert([addressData])

                error = result.error
            }

            if (error) throw error

            setAddressMessage(
                editingAddressId
                    ? 'Address updated successfully!'
                    : 'Address added successfully!'
            )
            setAddressMessageType('success')
            setShowAddressForm(false)
            setEditingAddressId(null)

            await fetchAddresses()
        } catch (error) {
            setAddressMessage(error.message || 'Unable to save address.')
            setAddressMessageType('error')
        } finally {
            setIsSavingAddress(false)
        }
    }

    // Delete Address
    const handleDeleteAddress = async (addressId) => {
        if (!window.confirm('Are you sure you want to delete this address?')) return

        const { error } = await supabase
            .from('addresses')
            .delete()
            .eq('id', addressId)
            .eq('user_id', user.id)

        if (error) {
            setAddressMessage(error.message)
            setAddressMessageType('error')
            return
        }

        setAddressMessage('Address deleted successfully!')
        setAddressMessageType('success')
        await fetchAddresses()
    }

    // Set Default Address
    const handleSetDefault = async (addressId) => {
        try {
            const { error: resetError } = await supabase
                .from('addresses')
                .update({ is_default: false })
                .eq('user_id', user.id)

            if (resetError) throw resetError

            const { error: updateError } = await supabase
                .from('addresses')
                .update({ is_default: true })
                .eq('id', addressId)
                .eq('user_id', user.id)

            if (updateError) throw updateError

            setAddressMessage('Default address updated successfully!')
            setAddressMessageType('success')
            await fetchAddresses()
        } catch (error) {
            setAddressMessage(error.message)
            setAddressMessageType('error')
        }
    }

    // Fetch Wishlist
    const fetchWishlist = async () => {
        if (!user?.id) return

        setIsLoadingWishlist(true)
        setWishlistMessage('')

        const { data, error } = await supabase
            .from('wishlist')
            .select(`
                id,
                product_id,
                created_at,
                products (
                    id,
                    name,
                    brand,
                    description,
                    category,
                    image_url,
                    mrp,
                    offer_price,
                    stock
                )
            `)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        setIsLoadingWishlist(false)

        if (error) {
            setWishlistMessage(error.message)
            setWishlistMessageType('error')
            return
        }

        setWishlist(data || [])
    }

    useEffect(() => {
        if (activePage === 'My Wishlist') fetchWishlist()
    }, [activePage, user?.id])

    // Remove Wishlist Item
    const handleRemoveWishlist = async (wishlistId) => {
        const { error } = await supabase
            .from('wishlist')
            .delete()
            .eq('id', wishlistId)
            .eq('user_id', user.id)

        if (error) {
            setWishlistMessage(error.message)
            setWishlistMessageType('error')
            return
        }

        setWishlist((previous) =>
            previous.filter((item) => item.id !== wishlistId)
        )

        setWishlistMessage('Product removed from your wishlist.')
        setWishlistMessageType('success')
    }

    return (
        <div className="min-h-screen bg-[#F1F3F6]">

            {/* Header */}
            <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <button
                        onClick={() => navigate('/')}
                        className="text-2xl font-bold text-blue-600"
                    >
                        ZENTRO
                    </button>

                    <div className="flex items-center gap-3">
                        <span className="hidden sm:block text-sm text-gray-600">
                            Welcome, {displayName}
                        </span>

                        <button
                            onClick={() => setMenuOpen(!menuOpen)}
                            className="md:hidden text-gray-600"
                        >
                            {menuOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

                    {/* Sidebar */}
                    <aside className={`bg-white rounded-xl shadow-sm p-5 md:block ${menuOpen ? 'block' : 'hidden'
                        }`}>
                        <div className="border-b pb-5 mb-4">
                            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                                <UserRound size={28} className="text-blue-600" />
                            </div>

                            <h2 className="font-bold text-[#172337] mt-3">
                                {displayName}
                            </h2>

                            <p className="text-xs text-gray-500 mt-1 break-all">
                                {user?.email}
                            </p>
                        </div>

                        <nav className="space-y-2">
                            {menuItems.map((item) => {
                                const Icon = item.icon

                                return (
                                    <button
                                        key={item.name}
                                        onClick={() => {
                                            setActivePage(item.name)
                                            setMenuOpen(false)
                                            setMessage('')
                                            setAddressMessage('')
                                            setWishlistMessage('')
                                        }}
                                        className={`w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition ${activePage === item.name
                                                ? 'bg-blue-50 text-blue-600'
                                                : 'text-gray-600 hover:bg-gray-50'
                                            }`}
                                    >
                                        <Icon size={19} />
                                        {item.name}
                                    </button>
                                )
                            })}

                            <button
                                onClick={handleLogout}
                                disabled={isLoggingOut}
                                className="w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                                <LogOut size={19} />
                                {isLoggingOut ? 'Logging out...' : 'Logout'}
                            </button>
                        </nav>
                    </aside>

                    {/* Main Content */}
                    <main className="md:col-span-3">

                        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                            <h1 className="text-2xl font-bold text-[#172337]">
                                {activePage === 'Dashboard' ? 'My Dashboard' : activePage}
                            </h1>
                            <p className="text-gray-500 text-sm mt-2">
                                Welcome to your ZENTRO customer account.
                            </p>
                        </div>

                        {/* Dashboard */}
                        {activePage === 'Dashboard' && (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    <div className="bg-white rounded-xl shadow-sm p-6">
                                        <Package size={28} className="text-blue-600" />
                                        <h3 className="font-semibold text-gray-700 mt-4">My Orders</h3>
                                        <p className="text-sm text-gray-500 mt-1">View and track your orders.</p>
                                    </div>

                                    <div className="bg-white rounded-xl shadow-sm p-6">
                                        <Heart size={28} className="text-pink-500" />
                                        <h3 className="font-semibold text-gray-700 mt-4">My Wishlist</h3>
                                        <p className="text-sm text-gray-500 mt-1">View your saved products.</p>
                                    </div>

                                    <div className="bg-white rounded-xl shadow-sm p-6">
                                        <MapPin size={28} className="text-green-600" />
                                        <h3 className="font-semibold text-gray-700 mt-4">My Addresses</h3>
                                        <p className="text-sm text-gray-500 mt-1">
                                            {addresses.length} saved addresses.
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                                    <h2 className="font-bold text-[#172337]">Account Information</h2>
                                    <div className="mt-4 space-y-3 text-sm">
                                        <p><span className="text-gray-500">Name: </span>{displayName}</p>
                                        <p className="break-all"><span className="text-gray-500">Email: </span>{user?.email}</p>
                                        <p><span className="text-gray-500">Phone: </span>{phone || 'Not provided'}</p>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* My Profile */}
                        {activePage === 'My Profile' && (
                            <div className="bg-white rounded-xl shadow-sm p-6 md:p-8">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h2 className="text-xl font-bold text-[#172337]">Personal Information</h2>
                                        <p className="text-sm text-gray-500 mt-1">Manage your personal account details.</p>
                                    </div>

                                    {!isEditing && (
                                        <button
                                            onClick={() => {
                                                setIsEditing(true)
                                                setMessage('')
                                            }}
                                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                                        >
                                            <Pencil size={16} /> Edit
                                        </button>
                                    )}
                                </div>

                                {message && (
                                    <div className={`p-3 rounded-lg text-sm mb-5 ${messageType === 'success'
                                            ? 'bg-green-50 text-green-700'
                                            : 'bg-red-50 text-red-700'
                                        }`}>
                                        {message}
                                    </div>
                                )}

                                {isEditing ? (
                                    <form onSubmit={handleSaveProfile} className="space-y-5">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                                            <input
                                                type="text"
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                placeholder="Enter your full name"
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-600"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                                            <input
                                                type="email"
                                                value={user?.email || ''}
                                                disabled
                                                className="w-full border border-gray-200 bg-gray-100 rounded-lg px-4 py-3 text-gray-500"
                                            />
                                            <p className="text-xs text-gray-400 mt-1">Email address cannot be changed here.</p>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                                            <input
                                                type="tel"
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="Enter 10-digit phone number"
                                                maxLength={10}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-600"
                                            />
                                        </div>

                                        <div className="flex flex-wrap gap-3 pt-2">
                                            <button
                                                type="submit"
                                                disabled={isSaving}
                                                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
                                            >
                                                <Save size={18} />
                                                {isSaving ? 'Saving...' : 'Save Changes'}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={handleCancelEdit}
                                                disabled={isSaving}
                                                className="flex items-center gap-2 border border-gray-300 text-gray-600 px-6 py-3 rounded-lg hover:bg-gray-50"
                                            >
                                                <XCircle size={18} /> Cancel
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="space-y-5">
                                        <div className="flex items-center gap-4 pb-5 border-b">
                                            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                                                <UserRound size={32} className="text-blue-600" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg text-[#172337]">{displayName}</h3>
                                                <p className="text-sm text-gray-500">ZENTRO Customer</p>
                                            </div>
                                        </div>

                                        <div>
                                            <p className="text-sm text-gray-500">Full Name</p>
                                            <p className="font-medium text-[#172337] mt-1">{displayName}</p>
                                        </div>

                                        <div>
                                            <p className="text-sm text-gray-500">Email Address</p>
                                            <p className="font-medium text-[#172337] mt-1 break-all">{user?.email}</p>
                                        </div>

                                        <div>
                                            <p className="text-sm text-gray-500">Phone Number</p>
                                            <p className="font-medium text-[#172337] mt-1">{phone || 'Not provided'}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* My Addresses */}
                        {activePage === 'My Addresses' && (
                            <div className="bg-white rounded-xl shadow-sm p-6 md:p-8">
                                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                                    <div>
                                        <h2 className="text-xl font-bold text-[#172337]">Saved Addresses</h2>
                                        <p className="text-sm text-gray-500 mt-1">Manage your delivery addresses.</p>
                                    </div>

                                    {!showAddressForm && (
                                        <button
                                            onClick={handleAddAddress}
                                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                                        >
                                            <Plus size={18} /> Add Address
                                        </button>
                                    )}
                                </div>

                                {addressMessage && (
                                    <div className={`p-3 rounded-lg text-sm mb-5 ${addressMessageType === 'success'
                                            ? 'bg-green-50 text-green-700'
                                            : 'bg-red-50 text-red-700'
                                        }`}>
                                        {addressMessage}
                                    </div>
                                )}

                                {showAddressForm && (
                                    <form onSubmit={handleSaveAddress} className="border border-gray-200 rounded-xl p-5 mb-6 space-y-4">
                                        <h3 className="font-bold text-lg text-[#172337]">
                                            {editingAddressId ? 'Edit Address' : 'Add New Address'}
                                        </h3>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                                            <input
                                                type="text"
                                                name="full_name"
                                                value={addressForm.full_name}
                                                onChange={handleAddressChange}
                                                placeholder="Enter full name"
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={addressForm.phone}
                                                onChange={handleAddressChange}
                                                placeholder="10-digit mobile number"
                                                maxLength={10}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">House No. / Street Address</label>
                                            <textarea
                                                name="address_line"
                                                value={addressForm.address_line}
                                                onChange={handleAddressChange}
                                                placeholder="Enter house number, street and area"
                                                rows="3"
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Landmark (Optional)</label>
                                            <input
                                                type="text"
                                                name="landmark"
                                                value={addressForm.landmark}
                                                onChange={handleAddressChange}
                                                placeholder="Nearby landmark"
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                                                <input
                                                    type="text"
                                                    name="city"
                                                    value={addressForm.city}
                                                    onChange={handleAddressChange}
                                                    placeholder="City"
                                                    className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                                                <input
                                                    type="text"
                                                    name="state"
                                                    value={addressForm.state}
                                                    onChange={handleAddressChange}
                                                    placeholder="State"
                                                    className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">PIN Code</label>
                                            <input
                                                type="text"
                                                name="pincode"
                                                value={addressForm.pincode}
                                                onChange={handleAddressChange}
                                                placeholder="6-digit PIN code"
                                                maxLength={6}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-3"
                                                required
                                            />
                                        </div>

                                        <label className="flex items-center gap-3 text-sm text-gray-700">
                                            <input
                                                type="checkbox"
                                                name="is_default"
                                                checked={addressForm.is_default}
                                                onChange={handleAddressChange}
                                                className="w-4 h-4 accent-blue-600"
                                            />
                                            Set as default delivery address
                                        </label>

                                        <div className="flex flex-wrap gap-3 pt-2">
                                            <button
                                                type="submit"
                                                disabled={isSavingAddress}
                                                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
                                            >
                                                <Save size={18} />
                                                {isSavingAddress ? 'Saving...' : 'Save Address'}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowAddressForm(false)
                                                    setEditingAddressId(null)
                                                    setAddressMessage('')
                                                }}
                                                disabled={isSavingAddress}
                                                className="flex items-center gap-2 border border-gray-300 text-gray-600 px-6 py-3 rounded-lg"
                                            >
                                                <XCircle size={18} /> Cancel
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {isLoadingAddresses && (
                                    <p className="text-center text-gray-500 py-8">Loading your addresses...</p>
                                )}

                                {!isLoadingAddresses && addresses.length === 0 && !showAddressForm && (
                                    <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl">
                                        <MapPin size={42} className="mx-auto text-gray-400" />
                                        <h3 className="font-semibold text-gray-700 mt-4">No addresses saved yet</h3>
                                        <p className="text-sm text-gray-500 mt-2">Add an address for your future orders.</p>
                                        <button
                                            onClick={handleAddAddress}
                                            className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
                                        >
                                            Add Your First Address
                                        </button>
                                    </div>
                                )}

                                {!isLoadingAddresses && addresses.length > 0 && (
                                    <div className="space-y-4">
                                        {addresses.map((address) => (
                                            <div key={address.id} className="border border-gray-200 rounded-xl p-5">
                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                    <div className="flex items-center gap-2">
                                                        <Home size={20} className="text-blue-600" />
                                                        <h3 className="font-bold text-[#172337]">{address.full_name}</h3>
                                                    </div>

                                                    {address.is_default && (
                                                        <span className="flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
                                                            <CheckCircle size={14} /> Default Address
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="text-sm text-gray-600 mt-4 space-y-2">
                                                    <p>{address.address_line}</p>
                                                    {address.landmark && <p>Landmark: {address.landmark}</p>}
                                                    <p>{address.city}, {address.state} - {address.pincode}</p>
                                                    <p>Phone: {address.phone}</p>
                                                </div>

                                                <div className="flex flex-wrap gap-3 mt-5 pt-4 border-t">
                                                    <button
                                                        onClick={() => handleEditAddress(address)}
                                                        className="flex items-center gap-2 text-blue-600 text-sm font-medium"
                                                    >
                                                        <Pencil size={16} /> Edit
                                                    </button>

                                                    <button
                                                        onClick={() => handleDeleteAddress(address.id)}
                                                        className="flex items-center gap-2 text-red-600 text-sm font-medium"
                                                    >
                                                        <Trash2 size={16} /> Delete
                                                    </button>

                                                    {!address.is_default && (
                                                        <button
                                                            onClick={() => handleSetDefault(address.id)}
                                                            className="text-sm font-medium text-green-700"
                                                        >
                                                            Set as Default
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* My Wishlist */}
                        {activePage === 'My Wishlist' && (
                            <div className="bg-white rounded-xl shadow-sm p-6 md:p-8">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h2 className="text-xl font-bold text-[#172337]">My Wishlist</h2>
                                        <p className="text-sm text-gray-500 mt-1">
                                            Products you have saved for later.
                                        </p>
                                    </div>
                                    <Heart size={26} className="text-pink-500" />
                                </div>

                                {wishlistMessage && (
                                    <div className={`p-3 rounded-lg text-sm mb-5 ${wishlistMessageType === 'success'
                                            ? 'bg-green-50 text-green-700'
                                            : 'bg-red-50 text-red-700'
                                        }`}>
                                        {wishlistMessage}
                                    </div>
                                )}

                                {isLoadingWishlist && (
                                    <p className="text-center text-gray-500 py-8">Loading your wishlist...</p>
                                )}

                                {!isLoadingWishlist && wishlist.length === 0 && (
                                    <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl">
                                        <Heart size={42} className="mx-auto text-gray-400" />
                                        <h3 className="font-semibold text-gray-700 mt-4">Your wishlist is empty</h3>
                                        <p className="text-sm text-gray-500 mt-2">
                                            Explore products and save your favourites here.
                                        </p>
                                        <button
                                            onClick={() => navigate('/')}
                                            className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
                                        >
                                            Explore Products
                                        </button>
                                    </div>
                                )}

                                {!isLoadingWishlist && wishlist.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        {wishlist.map((item) => {
                                            const product = item.products

                                            if (!product) return null

                                            return (
                                                <div key={item.id} className="border border-gray-200 rounded-xl overflow-hidden">
                                                    <div className="h-48 bg-gray-50 flex items-center justify-center">
                                                        {product.image_url ? (
                                                            <img
                                                                src={product.image_url}
                                                                alt={product.name}
                                                                className="w-full h-full object-contain p-4"
                                                            />
                                                        ) : (
                                                            <ShoppingBag size={48} className="text-gray-300" />
                                                        )}
                                                    </div>

                                                    <div className="p-4">
                                                        <p className="text-xs text-blue-600 font-semibold">{product.brand}</p>
                                                        <h3 className="font-semibold text-[#172337] mt-1">{product.name}</h3>
                                                        <p className="text-xs text-gray-500 mt-1">{product.category}</p>

                                                        <div className="flex items-center gap-2 mt-3">
                                                            <span className="font-bold text-lg text-[#172337]">
                                                                ₹{Number(product.offer_price).toLocaleString('en-IN')}
                                                            </span>
                                                            <span className="text-sm text-gray-400 line-through">
                                                                ₹{Number(product.mrp).toLocaleString('en-IN')}
                                                            </span>
                                                        </div>

                                                        <p className={`text-xs mt-2 ${product.stock > 0 ? 'text-green-600' : 'text-red-600'
                                                            }`}>
                                                            {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                                                        </p>

                                                        <button
                                                            onClick={() => handleRemoveWishlist(item.id)}
                                                            className="w-full mt-4 flex items-center justify-center gap-2 border border-red-200 text-red-600 hover:bg-red-50 py-2 rounded-lg text-sm font-medium"
                                                        >
                                                            <Trash2 size={16} /> Remove from Wishlist
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Other Sections */}
                        {activePage !== 'Dashboard' &&
                            activePage !== 'My Profile' &&
                            activePage !== 'My Addresses' &&
                            activePage !== 'My Wishlist' && (
                                <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                                    <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto">
                                        {(() => {
                                            const selectedItem = menuItems.find(
                                                (item) => item.name === activePage
                                            )
                                            const Icon = selectedItem?.icon || Settings
                                            return <Icon size={30} className="text-blue-600" />
                                        })()}
                                    </div>

                                    <h2 className="font-bold text-xl text-[#172337] mt-4">{activePage}</h2>
                                    <p className="text-gray-500 text-sm mt-2">
                                        This section will be developed in the next stage.
                                    </p>
                                </div>
                            )}
                    </main>
                </div>
            </div>

            <footer className="text-center text-sm text-gray-500 py-6">
                © {new Date().getFullYear()} ZENTRO Electronics. All rights reserved.
            </footer>
        </div>
    )
}

export default CustomerDashboard
