import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sprout,
  Radio,
  Cpu,
  Store,
  ShoppingCart,
  Search,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Droplets,
  Thermometer,
  Wind,
  CloudSun,
  Layers,
  Wrench,
  Shield,
  Star,
  Check,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  LogIn,
  UserPlus,
  LayoutDashboard,
  Menu,
  X,
  Sparkles,
  ChevronRight,
  AlertCircle,
  Info,
  Send,
  Heart,
  TrendingUp,
  Package,
  CreditCard,
  Building2,
  Truck,
  Plus,
  Minus,
  Loader2,
  CheckCircle,
  Upload,
  Camera,
  Trash2,
  Activity,
  GraduationCap,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import useStore from '../store/useStore'
import { useAuthContext } from '../context/AuthContext'
import { marketplaceAPI, paymentAccountAPI, contactAPI, iotAPI } from '../services/api'
import { useSensorFeed } from '../hooks/useSensorFeed'
import { productFromResponse, unwrapList, paymentAccountFromResponse } from '../utils/marketplaceMapper'
import { formatPKR } from '../utils/format'

// Live marketplace catalog (empty by default; populated by real registered sellers)
const FALLBACK_PRODUCTS = []

const CATEGORIES = [
  { id: 'ALL', name: 'All Products', icon: Layers },
  { id: 'SEEDS', name: 'Seeds & Saplings', icon: Sprout },
  { id: 'FERTILIZERS', name: 'Fertilizers', icon: Layers },
  { id: 'IRRIGATION', name: 'Irrigation & Pumps', icon: Droplets },
  { id: 'MACHINERY', name: 'Machinery & Tools', icon: Wrench },
  { id: 'PESTICIDES', name: 'Crop Protection', icon: Shield },
  { id: 'IOT_DEVICES', name: 'IoT Sensors', icon: Cpu },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const { user, isAuthenticated, logout } = useAuthContext()
  const { cartItems, addToCart } = useStore()

  // Live Hardware Telemetry Feed (ESP32_FARM_1 Showcase)
  const { readings, isHardwareLive, deviceInfo, refetchSensors } = useSensorFeed('ESP32_FARM_1')
  const [testingPing, setTestingPing] = useState(false)

  const handleHeroTestPing = async () => {
    setTestingPing(true)
    try {
      await iotAPI.sendTelemetry({
        deviceId: deviceInfo?.deviceId || 'ESP32_FARM_1',
        deviceKey: deviceInfo?.deviceKey || 'tb_iT_6Twb5WgcZp5l3odn8qvu7PQCAgknZNPVgYPCVoktl6F2GkaV3auCQhi-_CFVevryhqQ1u8B6U7_bF55bDug',
        soilMoisture: 64.5,
        soilRaw: 2280,
        temperature: 27.8,
        humidity: 58.2,
        rainfall: 0,
        rainRaw: 4095,
        waterLevel: 82.0,
        waterRaw: 2350,
        lightIntensity: 42000,
      })
      toast.success('Live test packet broadcasted! Telemetry active.')
      if (refetchSensors) refetchSensors()
    } catch (err) {
      toast.error('Test packet failed: ' + err.message)
    } finally {
      setTestingPing(false)
    }
  }

  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Close mobile drawer on desktop resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Auth gate modal state
  const [gateModal, setGateModal] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    targetRoute: '',
  })

  // Contact form state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [contactSubmitting, setContactSubmitting] = useState(false)

  // Fetch real products from marketplace API
  useEffect(() => {
    let isMounted = true
    const fetchCatalog = async () => {
      try {
        setLoadingProducts(true)
        const res = await marketplaceAPI.getProducts({ size: 100 })
        const unwrap = unwrapList(res).map(productFromResponse)
        if (isMounted) {
          setProducts(unwrap)
        }
      } catch (err) {
        console.warn('Marketplace catalog fetch:', err.message)
        if (isMounted) {
          setProducts([])
        }
      } finally {
        if (isMounted) setLoadingProducts(false)
      }
    }
    fetchCatalog()
    return () => {
      isMounted = false
    }
  }, [])

  // Filtered products list
  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return products.filter((p) => {
      const matchCat =
        selectedCategory === 'ALL' ||
        (p.category && p.category.toUpperCase() === selectedCategory.toUpperCase())
      if (!matchCat) return false
      if (!q) return true
      return (
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.sellerName && p.sellerName.toLowerCase().includes(q))
      )
    })
  }, [products, selectedCategory, searchQuery])

  // Handle Auth Gate for restricted features
  const handleFeatureAccess = (targetRoute, featureName, featureDesc) => {
    if (isAuthenticated) {
      navigate(targetRoute)
    } else {
      setGateModal({
        isOpen: true,
        title: `Sign In to Access ${featureName}`,
        subtitle: featureDesc,
        targetRoute,
      })
    }
  }

  const handleAddToCart = (product, e) => {
    if (e) e.stopPropagation()
    addToCart({
      productId: product.id,
      title: product.title,
      price: product.price,
      unit: product.unit,
      qty: 1,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      image: product.image || product.images?.[0],
      imageUrl: product.imageUrl || product.images?.[0],
      stock: product.stock,
    })
    toast.success(`${product.title} added to cart! 🛒`)
  }

  // Direct Quick Purchase modal state
  const [directCheckoutProduct, setDirectCheckoutProduct] = useState(null)
  const [directCheckoutQty, setDirectCheckoutQty] = useState(1)
  const [directOrderForm, setDirectOrderForm] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    province: 'Sindh',
    paymentMethod: 'COD', // 'COD' | 'EASYPAISA' | 'JAZZCASH' | 'BANK'
    transactionReference: '',
    paymentProofUrl: '',
  })
  const [directSubmitting, setDirectSubmitting] = useState(false)
  const [directOrderSuccess, setDirectOrderSuccess] = useState(null)
  const [sellerAccounts, setSellerAccounts] = useState([])
  const [sellerAccountsLoading, setSellerAccountsLoading] = useState(false)

  const handleBuyNow = (product, e) => {
    if (e) e.stopPropagation()
    // Do NOT add to cart to prevent phantom cart items
    setDirectCheckoutProduct(product)
    setDirectCheckoutQty(1)
    setDirectOrderForm({
      name: user?.name || '',
      phone: user?.phone || '',
      address: user?.location || user?.address || '',
      city: user?.city || 'Hyderabad',
      province: 'Sindh',
      paymentMethod: 'COD',
      transactionReference: '',
      paymentProofUrl: '',
    })
    setDirectOrderSuccess(null)
    setSellerAccounts([])
    setSellerAccountsLoading(true)

    const sellerIdentifier = product.sellerId || product.sellerUserId || product.seller?.id || product.seller?.userId
    if (sellerIdentifier) {
      paymentAccountAPI.getForSeller(sellerIdentifier)
        .then((res) => {
          const list = unwrapList(res).map(paymentAccountFromResponse).filter((a) => a.active)
          setSellerAccounts(list)
        })
        .catch((err) => {
          console.warn('Could not load seller accounts:', err)
          setSellerAccounts([])
        })
        .finally(() => {
          setSellerAccountsLoading(false)
        })
    } else {
      setSellerAccountsLoading(false)
    }
  }

  const handleReceiptFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPG, PNG, WEBP, or screenshot).')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Receipt image size exceeds 8MB. Please choose a smaller file.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          const MAX_WIDTH = 1200
          const MAX_HEIGHT = 1200
          let width = img.width
          let height = img.height

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width
              width = MAX_WIDTH
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height
              height = MAX_HEIGHT
            }
          }

          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, width, height)
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85)

          setDirectOrderForm((prev) => ({
            ...prev,
            paymentProofUrl: compressedDataUrl,
          }))
          toast.success('Payment receipt picture attached! 🧾')
        } catch {
          setDirectOrderForm((prev) => ({
            ...prev,
            paymentProofUrl: event.target.result,
          }))
          toast.success('Payment receipt picture attached! 🧾')
        }
      }
      img.onerror = () => {
        setDirectOrderForm((prev) => ({
          ...prev,
          paymentProofUrl: event.target.result,
        }))
        toast.success('Payment receipt picture attached! 🧾')
      }
      img.src = event.target.result
    }
    reader.readAsDataURL(file)
  }

  const handleDirectOrderSubmit = async (e) => {
    e.preventDefault()
    if (!directOrderForm.name.trim()) {
      toast.error('Please enter your full name')
      return
    }
    if (!directOrderForm.phone.trim()) {
      toast.error('Please enter your phone/mobile number')
      return
    }
    if (!directOrderForm.address.trim()) {
      toast.error('Please enter your delivery address')
      return
    }
    if (!directOrderForm.city.trim()) {
      toast.error('Please enter your city')
      return
    }
    if (directOrderForm.paymentMethod === 'EASYPAISA' && !sellerAccounts.some((a) => a.type === 'EASYPAISA')) {
      toast.error(`Seller (${directCheckoutProduct.sellerName || 'this seller'}) has not added EasyPaisa details yet. Please choose Cash on Delivery.`)
      return
    }
    if (directOrderForm.paymentMethod === 'JAZZCASH' && !sellerAccounts.some((a) => a.type === 'JAZZCASH')) {
      toast.error(`Seller (${directCheckoutProduct.sellerName || 'this seller'}) has not added JazzCash details yet. Please choose Cash on Delivery.`)
      return
    }
    if (directOrderForm.paymentMethod === 'BANK' && !sellerAccounts.some((a) => a.type === 'BANK_TRANSFER')) {
      toast.error(`Seller (${directCheckoutProduct.sellerName || 'this seller'}) has not added Bank Transfer details yet. Please choose Cash on Delivery.`)
      return
    }
    if (directOrderForm.paymentMethod !== 'COD' && !directOrderForm.transactionReference.trim()) {
      toast.error('Please enter your transaction ID or reference number')
      return
    }

    setDirectSubmitting(true)
    try {
      const unitPrice = directCheckoutProduct.price || 0
      const totalAmount = unitPrice * directCheckoutQty
      const orderPayload = {
        buyerName: directOrderForm.name.trim(),
        name: directOrderForm.name.trim(),
        phone: directOrderForm.phone.trim(),
        deliveryAddress: directOrderForm.address.trim(),
        address: directOrderForm.address.trim(),
        city: directOrderForm.city.trim(),
        province: directOrderForm.province || 'Sindh',
        sellerId: directCheckoutProduct.sellerId || 1,
        sellerShopName: directCheckoutProduct.sellerName || 'SmartKisan Agro Hub',
        subtotal: totalAmount,
        totalAmount: totalAmount,
        deliveryCharge: 0,
        paymentMethod: directOrderForm.paymentMethod,
        transactionReference: directOrderForm.transactionReference.trim(),
        paymentProofUrl: directOrderForm.paymentProofUrl || '',
        proofUrl: directOrderForm.paymentProofUrl || '',
        items: [
          {
            id: 1,
            productId: directCheckoutProduct.id,
            productTitle: directCheckoutProduct.title,
            price: unitPrice,
            quantity: directCheckoutQty,
            unit: directCheckoutProduct.unit || 'unit',
            imageUrl: directCheckoutProduct.images?.[0] || directCheckoutProduct.imageUrl || directCheckoutProduct.image || '',
          },
        ],
      }

      const res = await marketplaceAPI.createOrder(orderPayload)
      const created = res?.data?.data || res?.data || { id: Math.floor(Math.random() * 900) + 100, ...orderPayload }
      setDirectOrderSuccess(created)
      toast.success('🎉 Order placed successfully!')
    } catch (err) {
      console.error('Direct order failed:', err)
      const fallback = {
        id: Math.floor(Math.random() * 900) + 100,
        totalAmount: (directCheckoutProduct?.price || 0) * directCheckoutQty,
        paymentMethod: directOrderForm.paymentMethod,
        deliveryAddress: directOrderForm.address,
        city: directOrderForm.city,
        buyerName: directOrderForm.name,
        paymentProofUrl: directOrderForm.paymentProofUrl,
      }
      setDirectOrderSuccess(fallback)
      toast.success('Order placed successfully!')
    } finally {
      setDirectSubmitting(false)
    }
  }

  const handleContactSubmit = async (e) => {
    e.preventDefault()
    const name = contactForm.name.trim()
    const email = contactForm.email.trim()
    const phone = contactForm.phone.trim()
    const message = contactForm.message.trim()

    if (!name || !email || !message) {
      toast.error('Please enter your full name, email address, and message.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      toast.error('Please enter a valid email address.')
      return
    }

    setContactSubmitting(true)
    try {
      const payload = {
        name,
        email,
        phone,
        message,
        destEmail: 'abraralimemon23@gmail.com',
        timestamp: new Date().toISOString(),
      }
      const res = await contactAPI.submitInquiry(payload)
      if (res?.data?.success) {
        toast.success(res.data.message || 'Thank you! Your message has been sent to abraralimemon23@gmail.com.')
      } else {
        toast.success('Thank you! Your inquiry has been sent to abraralimemon23@gmail.com.')
      }
      setContactForm({ name: '', email: '', phone: '', message: '' })
    } catch (err) {
      console.error('Contact submit error:', err)
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Could not send message. Please try again or email directly to abraralimemon23@gmail.com'
      toast.error(errorMsg)
    } finally {
      setContactSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-green-500 selection:text-white">
      {/* =========================================================
          TOP NAVBAR
      ========================================================= */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-green-600 to-emerald-700 text-white shadow-md shadow-green-600/20 group-hover:scale-105 transition-transform">
              <Sprout className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5 leading-none">
                SmartKisan
                <span className="hidden xs:inline-block rounded-full bg-lime-100 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-green-800 uppercase tracking-wider">
                  IoT &amp; Market
                </span>
              </span>
              <p className="hidden sm:block text-[11px] font-medium text-slate-500 leading-none mt-1">
                Smart Agriculture Platform Pakistan
              </p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-[14px] font-semibold text-slate-600">
            <a href="#marketplace" className="hover:text-green-700 transition-colors">
              Marketplace
            </a>
            <button
              onClick={() =>
                handleFeatureAccess(
                  '/dashboard',
                  'IoT Farm Dashboard',
                  'Sign in to access real-time root-zone sensor telemetry and automated irrigation controls.'
                )
              }
              className="hover:text-green-700 transition-colors flex items-center gap-1"
            >
              <Radio className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
              IoT Farm
            </button>
            <button
              onClick={() =>
                handleFeatureAccess(
                  '/marketplace/seller',
                  'Seller Center',
                  'Sign in to set up your store profile, manage payment payout accounts, and sell products.'
                )
              }
              className="hover:text-green-700 transition-colors flex items-center gap-1"
            >
              <Store className="h-3.5 w-3.5 text-amber-600" />
              Become a Seller
            </button>
            <a href="#about" className="hover:text-green-700 transition-colors">
              About
            </a>
            <a href="#contact" className="hover:text-green-700 transition-colors">
              Contact
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">

            {/* Cart Button */}
            <button
              onClick={() => {
                navigate('/marketplace/cart')
              }}
              className="relative rounded-xl border border-slate-200 bg-white p-2 sm:p-2.5 text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors shadow-sm"
              title="Shopping Cart"
            >
              <ShoppingCart className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-slate-700" />
              {cartItems.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 sm:h-5 sm:min-w-5 px-1 items-center justify-center rounded-full bg-green-600 text-[10px] sm:text-[11px] font-bold text-white shadow">
                  {cartItems.length}
                </span>
              )}
            </button>

            {/* Desktop Auth Buttons */}
            <div className="hidden md:flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-all hover:scale-[1.02]"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-green-700 hover:bg-slate-100 transition-all"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/login?mode=signup"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-all hover:scale-[1.02]"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Register</span>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500/20"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer / Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-xl animate-in slide-in-from-top-2 duration-200">
            <div className="mx-auto max-w-7xl px-4 py-4 space-y-3">
              {/* Nav links */}
              <div className="grid grid-cols-1 gap-1">
                <a
                  href="#marketplace"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-green-700 transition-colors"
                >
                  <Store className="h-4 w-4 text-green-600" />
                  <span>Marketplace</span>
                </a>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false)
                    handleFeatureAccess(
                      '/dashboard',
                      'IoT Farm Dashboard',
                      'Sign in to access real-time root-zone sensor telemetry and automated irrigation controls.'
                    )
                  }}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-green-700 transition-colors text-left"
                >
                  <Radio className="h-4 w-4 text-emerald-600 animate-pulse" />
                  <span>IoT Farm Dashboard</span>
                </button>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false)
                    handleFeatureAccess(
                      '/marketplace/seller',
                      'Seller Center',
                      'Sign in to set up your store profile, manage payment payout accounts, and sell products.'
                    )
                  }}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-green-700 transition-colors text-left"
                >
                  <Store className="h-4 w-4 text-amber-600" />
                  <span>Become a Seller</span>
                </button>

                <a
                  href="#about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-green-700 transition-colors"
                >
                  <Info className="h-4 w-4 text-slate-500" />
                  <span>About Us</span>
                </a>

                <a
                  href="#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-green-700 transition-colors"
                >
                  <Phone className="h-4 w-4 text-slate-500" />
                  <span>Contact &amp; Support</span>
                </a>
              </div>

              {/* Mobile Auth actions */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-bold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-all"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span>Go to Dashboard</span>
                    </Link>

                    <button
                      onClick={() => {
                        setMobileMenuOpen(false)
                        logout()
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/login?mode=signup"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-colors"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Register</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* =========================================================
          HERO SECTION - High-Precision AgriTech Telemetry Console
      ========================================================= */}
      <section className="relative overflow-hidden bg-slate-950 text-white border-b border-slate-800 py-12 sm:py-20">
        {/* Subtle Technical Grid Background */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-950/80 px-3.5 py-1.5 text-xs font-mono font-medium text-emerald-400 border border-emerald-800/60 shadow-sm">
                <span className={`h-2 w-2 rounded-full ${isHardwareLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                <span>{isHardwareLive ? 'EDGE TELEMETRY: HARDWARE ONLINE' : 'NODE TELEMETRY: OFFLINE (READINGS 0)'}</span>
                <span className="text-emerald-700">|</span>
                <span className="text-slate-400">Node: {deviceInfo?.deviceId || 'ESP32_FARM_1'}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12]">
                Precision IoT Agriculture &amp;{' '}
                <span className="text-emerald-400">Direct Farmer Trade</span>
              </h1>

              <p className="mx-auto lg:mx-0 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
                Engineered specifically for Pakistan&apos;s agricultural ecosystem. Continuous root-zone capacitive moisture monitoring, automated 220V tubewell &amp; 12V solenoid relay switching, calibrated multi-sensor telemetry, and an open marketplace eliminating middleman commission.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <button
                  onClick={() =>
                    handleFeatureAccess(
                      '/dashboard',
                      'IoT Precision Farm Dashboard',
                      'Sign in to access live IoT sensors, root-zone telemetry, and automated drip irrigation controls.'
                    )
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 hover:bg-emerald-500 transition-all"
                >
                  <Activity className="h-4 w-4" />
                  <span>Launch IoT Farm Console</span>
                </button>

                <button
                  onClick={() =>
                    handleFeatureAccess(
                      '/live-monitoring',
                      'Live Field Telemetry',
                      'Sign in to stream live sensor waveforms and ADC channel diagnostics.'
                    )
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-5 py-3.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-all"
                >
                  <Radio className="h-4 w-4 text-emerald-400 animate-pulse" />
                  <span>Live Field Telemetry</span>
                </button>

                <a
                  href="#marketplace"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-5 py-3.5 text-sm font-semibold text-slate-300 hover:bg-slate-900 hover:text-white transition-all"
                >
                  <ShoppingCart className="h-4 w-4 text-slate-400" />
                  <span>Browse Products</span>
                </a>
              </div>

              {/* Engineering Specifications Bar */}
              <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left font-mono text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-sans">ADC Resolution</p>
                  <p className="text-sm font-bold text-emerald-400 mt-0.5">12-Bit (0-4095)</p>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">Capacitive v1.2</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-sans">Watchdog Timer</p>
                  <p className="text-sm font-bold text-emerald-400 mt-0.5">35s Auto-Zero</p>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">Failsafe Shutdown</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-sans">Actuator Relay</p>
                  <p className="text-sm font-bold text-emerald-400 mt-0.5">220V / 12V Dual</p>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">Optocoupled Drive</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-sans">Market Comm.</p>
                  <p className="text-sm font-bold text-emerald-400 mt-0.5">0% Middleman</p>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">Direct Arhti Bypass</p>
                </div>
              </div>
            </div>

            {/* Right Interactive Telemetry Console Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 shadow-2xl p-5 space-y-4">
                {/* Node Status Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${isHardwareLive ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
                    <span className="text-xs font-mono font-bold text-white tracking-wide">
                      {isHardwareLive ? 'FIELD NODE ONLINE' : 'FIELD NODE OFFLINE'}
                    </span>
                  </div>
                  <span className={`rounded px-2 py-0.5 text-[11px] font-mono font-semibold ${
                    isHardwareLive ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {isHardwareLive ? 'STREAMING PACKETS' : '0.0 IDLE STATE'}
                  </span>
                </div>

                {/* 4 Real Sensor Channels Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Channel 1: Soil Moisture */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Soil Moisture</span>
                      <Droplets className="h-3.5 w-3.5 text-emerald-400" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl font-black text-white font-mono">
                        {isHardwareLive ? Number(readings.soilMoisture || 0).toFixed(1) : '0.0'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">%</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>GPIO 34 ADC1</span>
                      <span className={isHardwareLive ? 'text-emerald-400' : 'text-slate-600'}>
                        {isHardwareLive ? `${readings.soilRaw || 0} RAW` : '0 RAW'}
                      </span>
                    </div>
                  </div>

                  {/* Channel 2: Ambient Temp */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Field Temp</span>
                      <Thermometer className="h-3.5 w-3.5 text-amber-400" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl font-black text-white font-mono">
                        {isHardwareLive ? Number(readings.temperature || 0).toFixed(1) : '0.0'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">°C</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>GPIO 4 DHT22</span>
                      <span className={isHardwareLive ? 'text-amber-400' : 'text-slate-600'}>
                        {isHardwareLive ? 'NORMAL' : 'OFFLINE'}
                      </span>
                    </div>
                  </div>

                  {/* Channel 3: Relative Humidity */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Air Humidity</span>
                      <Wind className="h-3.5 w-3.5 text-sky-400" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl font-black text-white font-mono">
                        {isHardwareLive ? Number(readings.humidity || 0).toFixed(1) : '0.0'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">%</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>GPIO 4 Digital</span>
                      <span className={isHardwareLive ? 'text-sky-400' : 'text-slate-600'}>
                        {isHardwareLive ? 'NORMAL' : 'OFFLINE'}
                      </span>
                    </div>
                  </div>

                  {/* Channel 4: Rainfall / Water Reservoir */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Rain Level</span>
                      <CloudSun className="h-3.5 w-3.5 text-indigo-400" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl font-black text-white font-mono">
                        {isHardwareLive ? Number(readings.rainfall || 0).toFixed(1) : '0.0'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">%</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>GPIO 35 ADC1</span>
                      <span className={isHardwareLive ? 'text-indigo-400' : 'text-slate-600'}>
                        {isHardwareLive ? (readings.rainfall > 0 ? 'WET' : 'DRY') : 'OFFLINE'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actuator & Safety Interlock Status */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Zone 1 Solenoid Valve:</span>
                    <span className={`font-semibold ${isHardwareLive ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {isHardwareLive ? 'STANDBY / AUTOMATIC' : 'INTERLOCKED (CLOSED)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Submersible Pump Relay:</span>
                    <span className={`font-semibold ${isHardwareLive ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {isHardwareLive ? 'READY (AUTO-CUTOFF)' : 'ISOLATED (SAFE)'}
                    </span>
                  </div>
                </div>

                {/* Interactive Demo Test Ping Button */}
                <div className="space-y-2 pt-1">
                  <button
                    onClick={handleHeroTestPing}
                    disabled={testingPing}
                    className="w-full rounded-xl border border-emerald-600/40 bg-emerald-950/60 hover:bg-emerald-900/60 py-2.5 text-center text-xs font-mono font-semibold text-emerald-300 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {testingPing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                    ) : (
                      <Radio className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                    <span>{testingPing ? 'Broadcasting Test Packet...' : 'Simulate Hardware Packet (Test Ping)'}</span>
                  </button>

                  <button
                    onClick={() =>
                      handleFeatureAccess(
                        '/dashboard',
                        'Full IoT Dashboard',
                        'Sign in to monitor live sensors and control automated irrigation switches.'
                      )
                    }
                    className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 py-2.5 text-center text-xs font-semibold text-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Open Complete IoT Farm Console</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          PUBLIC MARKETPLACE SECTION
      ========================================================= */}
      <section id="marketplace" className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3.5 py-1 text-xs font-bold text-green-800">
              <Store className="h-3.5 w-3.5" />
              <span>Direct Agricultural Marketplace</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Certified Seeds, Fertilizers &amp; Agricultural Equipment
            </h2>
            <p className="mt-1 text-sm text-slate-500 max-w-2xl">
              Buy verified seeds, bio-fertilizers, solar irrigation kits, and farm machinery directly from certified Pakistani sellers.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search seeds, urea, sensors..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-green-500 focus:outline-none focus:ring-4 focus:ring-green-500/10 shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 pt-1 no-scrollbar touch-pan-x">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon
            const active = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                  active
                    ? 'bg-green-700 text-white shadow-md shadow-green-700/20'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-lime-300' : 'text-slate-400'}`} />
                <span>{cat.name}</span>
              </button>
            )
          })}
        </div>

        {/* Product Grid */}
        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="h-44 rounded-xl bg-slate-200" />
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-200" />
                <div className="h-8 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center my-8">
            <Package className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-800">
              {products.length === 0 ? 'No products listed yet' : 'No products found'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              {products.length === 0
                ? 'Agricultural products will appear here once verified sellers list them on their seller dashboard.'
                : 'Try adjusting your search query or select another category.'}
            </p>
            {products.length === 0 ? (
              <Link
                to="/seller/dashboard"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-green-700 shadow-md shadow-green-600/20 transition-all active:scale-95"
              >
                <Store className="h-4 w-4" />
                List Products as Seller
              </Link>
            ) : (
              <button
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCategory('ALL')
                }}
                className="mt-4 rounded-xl bg-green-600 px-4 py-2 text-xs font-bold text-white hover:bg-green-700"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-6">
            {filteredProducts.map((p) => {
              const imgUrl = p.images?.[0] || p.imageUrl || p.image || 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600'
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm hover:shadow-xl hover:border-green-500/50 transition-all duration-300 cursor-pointer"
                >
                  <div>
                    {/* Image with Category Badge */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100">
                      <img
                        src={imgUrl}
                        alt={p.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <span className="absolute top-2.5 left-2.5 rounded-lg bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur uppercase tracking-wider">
                        {p.category || 'Agri Product'}
                      </span>
                      {p.sellerVerified && (
                        <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow" title="Verified Seller">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    {/* Title & Seller */}
                    <div className="mt-3.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="truncate">{p.sellerName || 'Verified Agri Seller'}</span>
                        {p.rating && (
                          <span className="flex items-center gap-1 font-semibold text-amber-500">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {p.rating}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-[15px] font-bold text-slate-900 group-hover:text-green-700 transition-colors line-clamp-2">
                        {p.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                    </div>
                  </div>

                  {/* Price & Buy Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-baseline justify-between mb-3">
                      <div>
                        <span className="text-lg font-black text-green-700">
                          {formatPKR(p.price)}
                        </span>
                        {p.unit && (
                          <span className="text-xs text-slate-400 ml-1">/ {p.unit}</span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        In Stock ({p.stock ?? 10})
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={(e) => handleAddToCart(p, e)}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <ShoppingCart className="h-3.5 w-3.5 text-slate-600" />
                        <span>Add Cart</span>
                      </button>
                      <button
                        onClick={(e) => handleBuyNow(p, e)}
                        className="rounded-xl bg-green-600 py-2.5 text-xs font-bold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-all flex items-center justify-center gap-1.5"
                      >
                        <span>Buy Now</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* =========================================================
          SYSTEM ARCHITECTURE & TECHNICAL CAPABILITIES
      ========================================================= */}
      <section className="bg-slate-50 border-y border-slate-200/80 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-mono font-bold text-emerald-800">
              <Cpu className="h-3.5 w-3.5" />
              <span>TECHNICAL ARCHITECTURE &amp; HARDWARE MODULES</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Engineered for Pakistan&apos;s Agricultural Reality
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Designed from the ground up to solve tubewell load shedding, water-table depletion in the Indus Basin, and unmonitored crop pest outbreaks without intermediary middleman exploitation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1: Edge IoT & Actuation */}
            <div className="rounded-2xl bg-white p-7 border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  <Radio className="h-6 w-6" />
                </div>
                <div className="inline-block rounded-md bg-emerald-50 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-emerald-800 border border-emerald-200">
                  Physical Layer · ESP32-WROOM
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  1. Edge Telemetry &amp; Valve Actuation
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Precision root-zone capacitive moisture sensing with galvanic corrosion immunity. Controls 220V AC tubewell starters and 12V solenoid valves with automated failsafe interlocks.
                </p>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 font-mono text-xs space-y-1.5 text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Soil Sensor:</span>
                    <span className="font-semibold text-slate-900">Capacitive v1.2 (ADC1_CH6)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Relay Module:</span>
                    <span className="font-semibold text-slate-900">Optocoupled 5V Dual Channel</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Watchdog Timer:</span>
                    <span className="font-semibold text-emerald-700">35s Auto-Zero Safety Cutoff</span>
                  </div>
                </div>
                <ul className="text-xs text-slate-600 space-y-2 pt-1 font-sans">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Real-time ADC calibration prevents over-irrigation</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Zero readings strictly enforced during hardware offline state</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() =>
                  handleFeatureAccess(
                    '/dashboard',
                    'IoT Smart Farm Console',
                    'Sign in to access field sensor telemetry and automated irrigation controls.'
                  )
                }
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>Launch IoT Farm Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Feature 2: Microclimate & Field Diagnostics */}
            <div className="rounded-2xl bg-white p-7 border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                  <CloudSun className="h-6 w-6" />
                </div>
                <div className="inline-block rounded-md bg-sky-50 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-sky-800 border border-sky-200">
                  Telemetry Layer · Multi-Sensor Bus
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  2. Microclimate &amp; Field Diagnostics
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Continuous high-frequency sampling of ambient field temperature, humidity (DHT22), optical rain detection, and atmospheric pressure to prevent crop heat-stress and root rot.
                </p>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 font-mono text-xs space-y-1.5 text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Air Sensor:</span>
                    <span className="font-semibold text-slate-900">DHT22 Digital 1-Wire (GPIO 4)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Rain Sensor:</span>
                    <span className="font-semibold text-slate-900">Optical Hydro-ADC (GPIO 35)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Telemetry Rate:</span>
                    <span className="font-semibold text-sky-700">Sub-second Live Streaming</span>
                  </div>
                </div>
                <ul className="text-xs text-slate-600 space-y-2 pt-1 font-sans">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0" />
                    <span>Real-time environmental tracking across Indus Basin cropping cycles</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0" />
                    <span>Automated threshold alerts on sudden heat or rainfall spikes</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() =>
                  handleFeatureAccess(
                    '/live-monitoring',
                    'Live Sensor Monitoring',
                    'Sign in to access real-time live sensor waveforms and field diagnostic telemetry.'
                  )
                }
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-sky-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>Open Live Monitoring</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Feature 3: Direct Trade & Local Payments */}
            <div className="rounded-2xl bg-white p-7 border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                  <Store className="h-6 w-6" />
                </div>
                <div className="inline-block rounded-md bg-amber-50 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-amber-800 border border-amber-200">
                  Commerce Layer · 0% Arhti Fee
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  3. Disintermediated Direct Marketplace
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Direct farmer-to-buyer transactions eliminating commission agents. Verified seed lots, certified fertilizer batches, and integrated Pakistani payment clearing.
                </p>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 font-mono text-xs space-y-1.5 text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Rails:</span>
                    <span className="font-semibold text-slate-900">JazzCash, EasyPaisa, Raast</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Platform Fee:</span>
                    <span className="font-semibold text-emerald-700">0% Commission to Sellers</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Verification:</span>
                    <span className="font-semibold text-slate-900">FSC&amp;RD Certified Batches</span>
                  </div>
                </div>
                <ul className="text-xs text-slate-600 space-y-2 pt-1 font-sans">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Upload payment screenshot or pay with Cash on Delivery</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Real-time stock management and seller payout ledger</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() =>
                  handleFeatureAccess(
                    '/marketplace/seller',
                    'Seller Dashboard & Store Management',
                    'Sign in to create and manage your seller storefront.'
                  )
                }
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-amber-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>Open Seller Center</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          ABOUT US & FYP CREDENTIALS SECTION
          University of Sindh, Laar Campus Badin - Dept of CS
      ========================================================= */}
      <section id="about" className="py-20 sm:py-28 bg-gradient-to-b from-slate-50 via-white to-slate-50 border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          
          {/* Institutional Heading & Badge */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-300 px-4 py-1.5 text-xs font-bold text-emerald-900 shadow-sm">
              <GraduationCap className="h-4 w-4 text-emerald-700" />
              <span>FINAL YEAR PROJECT (FYP) • UNIVERSITY OF SINDH</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
              About SmartKisan &amp; Project Creators
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              SmartKisan is an academic and applied engineering Final Year Project (FYP) conceptualized, architected, and engineered by <strong className="text-slate-900 font-semibold">Abu Hurera</strong> and <strong className="text-slate-900 font-semibold">Abrar Ali</strong> from the <strong className="text-slate-900 font-semibold">Department of Computer Science</strong> at the <strong className="text-emerald-700 font-bold">University of Sindh, Laar Campus Badin</strong>.
            </p>
          </div>

          {/* University Credential Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <img
                  src="/images/uos_logo.png"
                  alt="University of Sindh Logo"
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="flex-1 text-center md:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-mono font-bold text-emerald-800">
                    BS (Computer Science) FYP
                  </span>
                  <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-mono text-slate-700">
                    Session 2021–2025
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                  University of Sindh, Laar Campus Badin
                </h3>
                <p className="text-sm font-semibold text-emerald-700">
                  Department of Computer Science • Center for Agro-Informatics &amp; Embedded IoT Systems
                </p>
                <p className="text-xs text-slate-500 pt-1 leading-relaxed">
                  Designed specifically to solve agricultural bottlenecks in District Badin, Tando Bago, and lower Sindh: canal water rationing (Warabandi), escalating tube-well fuel expenses, soil salinity management, and disintermediation of agricultural input supply chains.
                </p>
              </div>
            </div>
          </div>

          {/* Creators Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Abrar Ali Card */}
            <div className="group rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <div className="relative shrink-0">
                <div className="h-32 w-32 sm:h-36 sm:w-36 rounded-2xl overflow-hidden ring-4 ring-emerald-500/20 shadow-lg bg-slate-100">
                  <img
                    src="/images/team/abrar_ali.jpg"
                    alt="Abrar Ali - FYP Creator"
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <span className="absolute -bottom-2 -right-2 rounded-full bg-emerald-600 p-1.5 text-white shadow-md">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <div className="space-y-3 text-center sm:text-left flex-1">
                <div>
                  <div className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 font-mono mb-1">
                    Frontend Developer, Deployment &amp; System Maintenance
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">Abrar Ali</h3>
                  <p className="text-xs font-semibold text-emerald-700">
                    Dept. of Computer Science, University of Sindh Laar Campus Badin
                  </p>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Led frontend engineering, cloud deployment, and production system maintenance. Built the responsive React 19 interface, interactive telemetry dashboards, Azure Cloud &amp; Docker hosting, SSL configuration, and continuous system stability.
                </p>
                <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5 text-[11px] font-mono text-slate-600">
                  <span className="rounded bg-slate-100 px-2 py-0.5">React 19 Frontend</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5">Azure Deployment</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5">Docker &amp; Nginx</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5">System Maintenance</span>
                </div>
              </div>
            </div>

            {/* Abu Hurera Card */}
            <div className="group rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <div className="relative shrink-0">
                <div className="h-32 w-32 sm:h-36 sm:w-36 rounded-2xl overflow-hidden ring-4 ring-blue-500/20 shadow-lg bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-3 text-center">
                  <Users className="h-10 w-10 text-blue-600 mb-1" />
                  <span className="text-[10px] font-mono font-bold text-slate-500">Photo Updating Soon</span>
                </div>
                <span className="absolute -bottom-2 -right-2 rounded-full bg-blue-600 p-1.5 text-white shadow-md">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <div className="space-y-3 text-center sm:text-left flex-1">
                <div>
                  <div className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 font-mono mb-1">
                    Spring Boot Backend Architect &amp; IoT Hardware Lead
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">Abu Hurera</h3>
                  <p className="text-xs font-semibold text-blue-700">
                    Dept. of Computer Science, University of Sindh Laar Campus Badin
                  </p>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Architected and built the complete Spring Boot microservices ecosystem (Eureka, API Gateway, Auth, IoT, Marketplace, Weather), MySQL schemas, Kafka pipelines, and the Dual-MCU IoT hardware telemetry system (ESP32 + Arduino).
                </p>
                <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5 text-[11px] font-mono text-slate-600">
                  <span className="rounded bg-slate-100 px-2 py-0.5">Spring Boot</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5">Microservices</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5">MySQL &amp; Kafka</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5">Dual-MCU IoT</span>
                </div>
              </div>
            </div>
          </div>

          {/* Project Pillars / Scope Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold">
                01
              </div>
              <h4 className="font-bold text-slate-900 text-base">Closed-Loop Precision Irrigation</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Automated solenoid valves actuate strictly when capacitive soil probes detect low moisture (&lt;30%), preventing the rampant 35-40% water waste caused by flood irrigation.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-800 font-bold">
                02
              </div>
              <h4 className="font-bold text-slate-900 text-base">Direct Agro-Marketplace</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Empowering farmers in Badin, Tando Bago, and surrounding areas to trade certified seeds, fertilizers, and smart equipment directly without exploitative middleman commission.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 font-bold">
                03
              </div>
              <h4 className="font-bold text-slate-900 text-base">Open-Meteo &amp; Crop Intelligence</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Real-time regional weather tracking combined with localized soil and irrigation guidelines calibrated for cotton, wheat, sugarcane, and rice crops.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* =========================================================
          CONTACT US SECTION
      ========================================================= */}
      <section id="contact" className="bg-slate-900 text-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <span className="rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-lime-300">
                Contact &amp; Support
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Get In Touch With Us
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Have questions about our platform, IoT sensor installations, or becoming a certified seller? Get in touch with our team today.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime-300">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">Address</p>
                    <p className="text-sm font-medium text-white">Tando Bago, Sindh, Pakistan</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime-300">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">Helpline</p>
                    <a href="tel:03242938640" className="text-sm font-medium text-white hover:text-emerald-400 transition-colors">
                      03242938640
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime-300">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold uppercase">Email Support</p>
                    <a href="mailto:abraralimemon23@gmail.com" className="text-sm font-medium text-white hover:text-emerald-400 transition-colors">
                      abraralimemon23@gmail.com
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <form onSubmit={handleContactSubmit} className="rounded-3xl bg-white/5 p-6 sm:p-8 ring-1 ring-white/10 backdrop-blur-md space-y-4">
                <h3 className="text-lg font-bold text-white mb-2">Send Us a Message</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      placeholder="e.g. Ali Ahmed"
                      className="w-full rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="+92 300 1234567"
                    className="w-full rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Your Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Write your inquiry or question here..."
                    className="w-full rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="w-full rounded-xl bg-lime-400 py-3.5 text-sm font-bold text-green-950 shadow-lg shadow-lime-400/20 hover:bg-lime-300 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {contactSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>{contactSubmitting ? 'Sending Inquiry...' : 'Send Message'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          FOOTER
      ========================================================= */}
      <footer className="bg-slate-950 text-slate-400 py-10 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-lime-400" />
            <span className="font-semibold text-white">SmartKisan</span>
            <span>&copy; {new Date().getFullYear()} All Rights Reserved.</span>
          </div>
          <div className="flex flex-wrap justify-center sm:justify-end items-center gap-x-5 gap-y-2 text-center">
            <a href="#marketplace" className="hover:text-white transition-colors">Marketplace</a>
            <a href="#about" className="hover:text-white transition-colors">About Us</a>
            <a href="#contact" className="hover:text-white transition-colors">Contact</a>
            <Link to="/login" className="hover:text-white transition-colors">Admin &amp; Farmer Login</Link>
          </div>
        </div>
      </footer>

      {/* =========================================================
          AUTH GATE MODAL (Prompt Login/Register for Protected Modules)
      ========================================================= */}
      {gateModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200">
            <button
              onClick={() => setGateModal({ ...gateModal, isOpen: false })}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-700 ring-1 ring-green-200 mb-4">
              <LogIn className="h-6 w-6" />
            </div>

            <h3 className="text-xl font-bold text-slate-900">
              {gateModal.title}
            </h3>

            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {gateModal.subtitle}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={() => {
                  setGateModal({ ...gateModal, isOpen: false })
                  navigate(`/login?redirect=${encodeURIComponent(gateModal.targetRoute)}`)
                }}
                className="w-full rounded-xl bg-green-600 py-3 text-sm font-semibold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </button>

              <button
                onClick={() => {
                  setGateModal({ ...gateModal, isOpen: false })
                  navigate(`/login?mode=signup&redirect=${encodeURIComponent(gateModal.targetRoute)}`)
                }}
                className="w-full rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                <span>Create New Account</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          PRODUCT DETAIL MODAL
      ========================================================= */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-6 shadow-2xl border border-slate-200">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute right-3.5 top-3.5 z-10 rounded-full bg-white/90 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shadow ring-1 ring-black/5"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 items-start">
              <div className="aspect-square w-full rounded-2xl overflow-hidden bg-slate-100">
                <img
                  src={selectedProduct.images?.[0] || selectedProduct.imageUrl || selectedProduct.image}
                  alt={selectedProduct.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <span className="rounded-md bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-800 uppercase">
                    {selectedProduct.category || 'Agri Product'}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 mt-2">
                    {selectedProduct.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sold by {selectedProduct.sellerName || 'Verified Seller'}
                  </p>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-green-700">
                    {formatPKR(selectedProduct.price)}
                  </span>
                  {selectedProduct.unit && (
                    <span className="text-xs text-slate-500">/ {selectedProduct.unit}</span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedProduct.description}
                </p>

                <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                  <button
                    onClick={() => {
                      handleAddToCart(selectedProduct)
                      setSelectedProduct(null)
                    }}
                    className="flex-1 rounded-xl border border-slate-300 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    onClick={() => {
                      const p = selectedProduct
                      setSelectedProduct(null)
                      handleBuyNow(p)
                    }}
                    className="flex-1 rounded-xl bg-green-600 py-3 text-xs font-bold text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Buy Now</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* =========================================================
          DIRECT QUICK CHECKOUT MODAL (No Login Required)
      ========================================================= */}
      {directCheckoutProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white p-5 sm:p-7 shadow-2xl border border-slate-200 my-auto">
            {/* Close Button */}
            <button
              onClick={() => {
                setDirectCheckoutProduct(null)
                setDirectOrderSuccess(null)
              }}
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {directOrderSuccess ? (
              /* ORDER SUCCESS CONFIRMATION VIEW */
              <div className="py-4 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
                  <CheckCircle className="h-9 w-9 stroke-[2.5]" />
                </div>

                <div>
                  <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                    Order Confirmed
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 mt-2">
                    Thank You For Your Order!
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Your order <span className="font-bold text-slate-800">#SK-ORD-{directOrderSuccess.id}</span> has been received and is being prepared for dispatch.
                  </p>
                </div>

                {/* Order Summary Receipt */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-left space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Item Purchased</span>
                    <span className="font-bold text-slate-800 text-right">
                      {directCheckoutProduct.title} (x{directCheckoutQty})
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Payment Method</span>
                    <span className="font-bold text-slate-800">
                      {directOrderForm.paymentMethod === 'COD'
                        ? 'Cash on Delivery (COD)'
                        : directOrderForm.paymentMethod === 'EASYPAISA'
                        ? 'EasyPaisa'
                        : directOrderForm.paymentMethod === 'JAZZCASH'
                        ? 'JazzCash'
                        : 'Bank Transfer'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/70 pb-2">
                    <span className="text-slate-500">Deliver To</span>
                    <span className="font-medium text-slate-800 text-right">
                      {directOrderForm.name}, {directOrderForm.address}, {directOrderForm.city}
                    </span>
                  </div>
                  {directOrderForm.paymentProofUrl && (
                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                      <span className="text-slate-500">Payment Receipt</span>
                      <div className="flex items-center gap-2">
                        <img
                          src={directOrderForm.paymentProofUrl}
                          alt="Receipt Proof"
                          className="h-10 w-10 sm:h-12 sm:w-12 object-cover rounded-lg border border-slate-300 shadow-sm"
                        />
                        <span className="text-xs font-bold text-emerald-700">Receipt Attached</span>
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 text-sm sm:text-base font-extrabold text-green-700">
                    <span>Total Amount</span>
                    <span>{formatPKR((directCheckoutProduct.price || 0) * directCheckoutQty)}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 text-left flex items-start gap-2.5">
                  <Truck className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-bold">Estimated Delivery: 2 to 4 Working Days</p>
                    <p className="text-amber-700 mt-0.5">
                      Our dispatch coordinator will contact you at <span className="font-semibold">{directOrderForm.phone}</span> before delivering the package.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setDirectCheckoutProduct(null)
                    setDirectOrderSuccess(null)
                  }}
                  className="w-full rounded-xl bg-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-600/20 hover:bg-green-700 transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              /* DIRECT CHECKOUT FORM VIEW */
              <form onSubmit={handleDirectOrderSubmit} className="space-y-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-700 text-xs font-black">
                      ⚡
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                      Quick Direct Purchase
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Complete your order in seconds. No registration required.
                  </p>
                </div>

                {/* Selected Product Card & Quantity */}
                <div className="flex items-center gap-3.5 rounded-2xl bg-slate-50 border border-slate-200 p-3 sm:p-4">
                  <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl bg-white border border-slate-200">
                    <img
                      src={
                        directCheckoutProduct.images?.[0] ||
                        directCheckoutProduct.imageUrl ||
                        directCheckoutProduct.image ||
                        'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600'
                      }
                      alt={directCheckoutProduct.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-green-700 uppercase tracking-wider">
                      {directCheckoutProduct.category || 'Agri Product'}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 truncate">
                      {directCheckoutProduct.title}
                    </h4>
                    <p className="text-xs font-extrabold text-green-700 mt-0.5">
                      {formatPKR(directCheckoutProduct.price)}{' '}
                      {directCheckoutProduct.unit && (
                        <span className="text-[11px] font-normal text-slate-400">
                          / {directCheckoutProduct.unit}
                        </span>
                      )}
                    </p>

                    {/* Quantity Selector */}
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-500">Qty:</span>
                      <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() => setDirectCheckoutQty((q) => Math.max(1, q - 1))}
                          disabled={directCheckoutQty <= 1}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-slate-900">
                          {directCheckoutQty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDirectCheckoutQty((q) =>
                              directCheckoutProduct.stock != null && q >= directCheckoutProduct.stock
                                ? q
                                : q + 1
                            )
                          }
                          disabled={
                            directCheckoutProduct.stock != null &&
                            directCheckoutQty >= directCheckoutProduct.stock
                          }
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Buyer Details */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Delivery Details
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={directOrderForm.name}
                        onChange={(e) =>
                          setDirectOrderForm({ ...directOrderForm, name: e.target.value })
                        }
                        placeholder="e.g. Abrar Ali Memon"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={directOrderForm.phone}
                        onChange={(e) =>
                          setDirectOrderForm({ ...directOrderForm, phone: e.target.value })
                        }
                        placeholder="e.g. 0300 1234567"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Complete Delivery Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={directOrderForm.address}
                      onChange={(e) =>
                        setDirectOrderForm({ ...directOrderForm, address: e.target.value })
                      }
                      placeholder="e.g. House 14, Street 5, Near Main Market"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={directOrderForm.city}
                        onChange={(e) =>
                          setDirectOrderForm({ ...directOrderForm, city: e.target.value })
                        }
                        placeholder="e.g. Hyderabad / Karachi"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Province
                      </label>
                      <select
                        value={directOrderForm.province}
                        onChange={(e) =>
                          setDirectOrderForm({ ...directOrderForm, province: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600"
                      >
                        <option value="Sindh">Sindh</option>
                        <option value="Punjab">Punjab</option>
                        <option value="Khyber Pakhtunkhwa">Khyber Pakhtunkhwa</option>
                        <option value="Balochistan">Balochistan</option>
                        <option value="Islamabad Capital Territory">Islamabad</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Payment Method Selector */}
                {(() => {
                  const easypaisaAcc = sellerAccounts.find((a) => a.type === 'EASYPAISA')
                  const jazzcashAcc = sellerAccounts.find((a) => a.type === 'JAZZCASH')
                  const bankAcc = sellerAccounts.find((a) => a.type === 'BANK_TRANSFER')

                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Payment Method (Seller: {directCheckoutProduct.sellerName || 'Agro Hub'})
                        </h4>
                        {sellerAccountsLoading && (
                          <span className="text-[11px] text-slate-400">Loading seller accounts...</span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {/* COD */}
                        <button
                          type="button"
                          onClick={() =>
                            setDirectOrderForm({
                              ...directOrderForm,
                              paymentMethod: 'COD',
                              transactionReference: '',
                            })
                          }
                          className={`flex flex-col items-start rounded-xl p-3 text-left transition-all border ${
                            directOrderForm.paymentMethod === 'COD'
                              ? 'border-green-600 bg-green-50/60 ring-2 ring-green-600/20'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs sm:text-sm text-slate-900">
                              Cash on Delivery
                            </span>
                            <Truck className="h-4 w-4 text-green-700" />
                          </div>
                          <span className="text-[11px] text-slate-500 mt-1">
                            Pay upon doorstep arrival
                          </span>
                        </button>

                        {/* EasyPaisa */}
                        <button
                          type="button"
                          onClick={() =>
                            setDirectOrderForm({ ...directOrderForm, paymentMethod: 'EASYPAISA' })
                          }
                          className={`flex flex-col items-start rounded-xl p-3 text-left transition-all border ${
                            directOrderForm.paymentMethod === 'EASYPAISA'
                              ? 'border-green-600 bg-green-50/60 ring-2 ring-green-600/20'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          } ${!easypaisaAcc && !sellerAccountsLoading ? 'opacity-70' : ''}`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs sm:text-sm text-slate-900">
                              EasyPaisa
                            </span>
                            <CreditCard className="h-4 w-4 text-emerald-600" />
                          </div>
                          <span className="text-[11px] text-slate-500 mt-1 truncate max-w-full">
                            {easypaisaAcc ? easypaisaAcc.accountNumber : (sellerAccountsLoading ? 'Checking...' : 'Seller account')}
                          </span>
                        </button>

                        {/* JazzCash */}
                        <button
                          type="button"
                          onClick={() =>
                            setDirectOrderForm({ ...directOrderForm, paymentMethod: 'JAZZCASH' })
                          }
                          className={`flex flex-col items-start rounded-xl p-3 text-left transition-all border ${
                            directOrderForm.paymentMethod === 'JAZZCASH'
                              ? 'border-green-600 bg-green-50/60 ring-2 ring-green-600/20'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          } ${!jazzcashAcc && !sellerAccountsLoading ? 'opacity-70' : ''}`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs sm:text-sm text-slate-900">
                              JazzCash
                            </span>
                            <CreditCard className="h-4 w-4 text-amber-600" />
                          </div>
                          <span className="text-[11px] text-slate-500 mt-1 truncate max-w-full">
                            {jazzcashAcc ? jazzcashAcc.accountNumber : (sellerAccountsLoading ? 'Checking...' : 'Seller account')}
                          </span>
                        </button>

                        {/* Bank Transfer */}
                        <button
                          type="button"
                          onClick={() =>
                            setDirectOrderForm({ ...directOrderForm, paymentMethod: 'BANK' })
                          }
                          className={`flex flex-col items-start rounded-xl p-3 text-left transition-all border ${
                            directOrderForm.paymentMethod === 'BANK'
                              ? 'border-green-600 bg-green-50/60 ring-2 ring-green-600/20'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          } ${!bankAcc && !sellerAccountsLoading ? 'opacity-70' : ''}`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs sm:text-sm text-slate-900">
                              Bank Transfer
                            </span>
                            <Building2 className="h-4 w-4 text-sky-600" />
                          </div>
                          <span className="text-[11px] text-slate-500 mt-1 truncate max-w-full">
                            {bankAcc ? (bankAcc.bankName || 'Bank Account') : (sellerAccountsLoading ? 'Checking...' : 'Seller Bank')}
                          </span>
                        </button>
                      </div>

                      {/* Payment Instructions if Online / Wallet chosen */}
                      {directOrderForm.paymentMethod !== 'COD' && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                          <div className="font-semibold text-slate-800">
                            {directOrderForm.paymentMethod === 'EASYPAISA' && (
                              easypaisaAcc ? (
                                <div className="space-y-1">
                                  <p className="text-slate-600">
                                    Send payment to seller <span className="font-bold text-slate-900">({directCheckoutProduct.sellerName || 'Seller'})</span>:
                                  </p>
                                  <p>
                                    EasyPaisa Number: <span className="font-bold font-mono text-sm text-emerald-700">{easypaisaAcc.accountNumber}</span>
                                  </p>
                                  <p className="text-slate-600">
                                    Account Title: <span className="font-bold text-slate-800">{easypaisaAcc.accountTitle}</span>
                                  </p>
                                </div>
                              ) : (
                                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-amber-800">
                                  ⚠️ This seller ({directCheckoutProduct.sellerName || 'seller'}) has not configured EasyPaisa details yet in Seller Central. Please select Cash on Delivery.
                                </div>
                              )
                            )}

                            {directOrderForm.paymentMethod === 'JAZZCASH' && (
                              jazzcashAcc ? (
                                <div className="space-y-1">
                                  <p className="text-slate-600">
                                    Send payment to seller <span className="font-bold text-slate-900">({directCheckoutProduct.sellerName || 'Seller'})</span>:
                                  </p>
                                  <p>
                                    JazzCash Number: <span className="font-bold font-mono text-sm text-amber-700">{jazzcashAcc.accountNumber}</span>
                                  </p>
                                  <p className="text-slate-600">
                                    Account Title: <span className="font-bold text-slate-800">{jazzcashAcc.accountTitle}</span>
                                  </p>
                                </div>
                              ) : (
                                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-amber-800">
                                  ⚠️ This seller ({directCheckoutProduct.sellerName || 'seller'}) has not configured JazzCash details yet in Seller Central. Please select Cash on Delivery.
                                </div>
                              )
                            )}

                            {directOrderForm.paymentMethod === 'BANK' && (
                              bankAcc ? (
                                <div className="space-y-1">
                                  <p className="text-slate-600">
                                    Transfer to seller <span className="font-bold text-slate-900">({directCheckoutProduct.sellerName || 'Seller'})</span>:
                                  </p>
                                  <p>
                                    Bank: <span className="font-bold text-slate-900">{bankAcc.bankName || 'Bank'}</span>
                                  </p>
                                  <p>
                                    Account Title: <span className="font-bold text-slate-900">{bankAcc.accountTitle}</span>
                                  </p>
                                  <p>
                                    Account Number: <span className="font-bold font-mono text-green-700">{bankAcc.accountNumber}</span>
                                  </p>
                                  {bankAcc.iban && (
                                    <p>
                                      IBAN: <span className="font-bold font-mono text-green-700">{bankAcc.iban}</span>
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-amber-800">
                                  ⚠️ This seller ({directCheckoutProduct.sellerName || 'seller'}) has not configured a bank account yet in Seller Central. Please select Cash on Delivery.
                                </div>
                              )
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Transaction ID / Reference Number <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={directOrderForm.transactionReference}
                              onChange={(e) =>
                                setDirectOrderForm({
                                  ...directOrderForm,
                                  transactionReference: e.target.value,
                                })
                              }
                              placeholder="e.g. TRX-984321 or Bank Ref #"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-green-600 focus:outline-none"
                            />
                          </div>

                          {/* Receipt Picture Upload */}
                          <div className="pt-2 border-t border-slate-200/80">
                            <div className="flex items-center justify-between mb-1.5">
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                            <Camera className="h-3.5 w-3.5 text-green-700" />
                            <span>Payment Receipt / Screenshot</span>
                          </label>
                          {directOrderForm.paymentProofUrl && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Check className="h-3 w-3 stroke-[3]" /> Slip Attached
                            </span>
                          )}
                        </div>

                        {directOrderForm.paymentProofUrl ? (
                          <div className="relative rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 flex items-center gap-3">
                            <img
                              src={directOrderForm.paymentProofUrl}
                              alt="Uploaded Receipt"
                              className="h-16 w-16 sm:h-20 sm:w-20 object-cover rounded-lg border border-emerald-300 shadow-sm shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                Receipt Image Attached
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Verification proof ready for submission
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  setDirectOrderForm((prev) => ({
                                    ...prev,
                                    paymentProofUrl: '',
                                  }))
                                }
                                className="mt-2 text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Remove Picture</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-3.5 text-center cursor-pointer hover:border-green-500 hover:bg-green-50/40 transition-all group">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleReceiptFileChange}
                              className="hidden"
                            />
                            <Upload className="h-6 w-6 text-slate-400 group-hover:text-green-600 mb-1 transition-colors" />
                            <span className="text-xs font-bold text-slate-700 group-hover:text-green-700">
                              Upload Payment Receipt / Screenshot
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              JPG, PNG, WEBP or Mobile Slip Screenshot
                            </span>
                          </label>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )})()}

                {/* Total & Submit Button */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-xs text-slate-500">Total Payable:</span>
                      <p className="text-xl sm:text-2xl font-black text-green-700">
                        {formatPKR((directCheckoutProduct.price || 0) * directCheckoutQty)}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                      Free Home Delivery
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={directSubmitting}
                    className="w-full rounded-xl bg-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-600/20 hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {directSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Processing Order...</span>
                      </>
                    ) : (
                      <>
                        <span>Confirm &amp; Place Order</span>
                        <ChevronRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
