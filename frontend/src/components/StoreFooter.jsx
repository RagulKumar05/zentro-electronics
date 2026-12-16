import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import logo from '../assets/images/zentro_logo.png'
import { CATEGORIES } from '../constants/store'

function StoreFooter() {
  return (
    <footer className="bg-[#172337] text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <img src={logo} alt="ZENTRO" className="h-12 w-auto object-contain mb-4" />
          <p className="text-sm text-gray-300">Your World. Your Technology.</p>
          <p className="text-xs text-gray-400 mt-3">
            Discover quality electronics and accessories at ZENTRO.
          </p>
        </div>

        <div>
          <h3 className="font-bold mb-4">Quick Links</h3>
          <div className="space-y-2 text-sm text-gray-300 flex flex-col">
            <Link to="/" className="hover:text-blue-400">Home</Link>
            <Link to="/dashboard" className="hover:text-blue-400">My Account</Link>
            <Link to="/my-orders" className="hover:text-blue-400">My Orders</Link>
            <Link to="/signin" className="hover:text-blue-400">Login</Link>
          </div>
        </div>

        <div>
          <h3 className="font-bold mb-4">Departments</h3>
          <div className="space-y-2 text-sm text-gray-300 flex flex-col items-start">
            {CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/department/${encodeURIComponent(category)}`}
                className="hover:text-blue-400 text-left"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-bold mb-4">Contact Us</h3>
          <div className="space-y-3 text-sm text-gray-300">
            <p className="flex items-start gap-2">
              <Mail size={16} className="shrink-0 mt-0.5 text-blue-400" />
              <span>
                <span className="text-gray-400">Email: </span>
                <a
                  href="mailto:support@zentro-demo.com"
                  className="text-gray-200 hover:text-blue-400 break-all"
                >
                  support@zentro-demo.com
                </a>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Mail size={16} className="shrink-0 mt-0.5 text-blue-400" />
              <span>
                <span className="text-gray-400">Sales email: </span>
                <a
                  href="mailto:sales@zentro-demo.com"
                  className="text-gray-200 hover:text-blue-400 break-all"
                >
                  sales@zentro-demo.com
                </a>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Phone size={16} className="shrink-0 mt-0.5 text-blue-400" />
              <span>
                <span className="text-gray-400">Phone: </span>
                <a
                  href="tel:+919876543210"
                  className="text-gray-200 hover:text-blue-400"
                >
                  +91 9876543210
                </a>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin size={16} className="shrink-0 mt-0.5 text-blue-400" />
              <span>
                <span className="text-gray-400">Location: </span>
                Coimbatore, Tamil Nadu, India
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-700 py-5 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} ZENTRO Electronics. All rights reserved.
      </div>
    </footer>
  )
}

export default StoreFooter
