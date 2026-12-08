"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from './context/CartContext';
import { useAuth } from './context/AuthContext';
import { 
    Building2, Search, ShoppingCart, Menu, Package, Server, 
    LayoutGrid, Mountain, PaintBucket, Droplet, Zap, TreePine, 
    ShieldCheck, Star, Truck, ThumbsUp, CheckCircle, Calculator, 
    X, Trash2, MapPin, Plus 
} from 'lucide-react';

// Mock Data Fallbacks
const mockCategories = [
    { id: 'c1', title: 'Cement', icon: Package },
    { id: 'c2', title: 'Steel & TMT', icon: Server },
    { id: 'c3', title: 'Bricks & Blocks', icon: LayoutGrid },
    { id: 'c4', title: 'Sand & Aggregates', icon: Mountain },
    { id: 'c5', title: 'Paint & Finishes', icon: PaintBucket },
    { id: 'c6', title: 'Plumbing', icon: Droplet },
    { id: 'c7', title: 'Electricals', icon: Zap },
    { id: 'c8', title: 'Wood & Plywood', icon: TreePine }
];

export default function BuildBazaar() {
    const router = useRouter();
    const [categories, setCategories] = useState(mockCategories);
    const [products, setProducts] = useState([]);
    
    // UI State
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [productsLoaded, setProductsLoaded] = useState(false);
    const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
    
    // Global Cart State
    const { cart, setCart, addToCart, updateQuantity, removeItem, totalItems, totalPrice, cartDrawerOpen, setCartDrawerOpen } = useCart();
    const { user, logout } = useAuth();
    
    // Calculator State
    const [calcArea, setCalcArea] = useState('');
    const [calcFloors, setCalcFloors] = useState(1);
    const [estimates, setEstimates] = useState(null);

    // Delivery Location State
    const [pincode, setPincode] = useState('580020');
    const [city, setCity] = useState('Hubballi');
    const [isUpdatingPin, setIsUpdatingPin] = useState(false);

    const fetchCity = async (pin) => {
        setIsUpdatingPin(true);
        try {
            const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
            const data = await res.json();
            if (data[0].Status === "Success") {
                const cityName = data[0].PostOffice[0].District || data[0].PostOffice[0].State;
                setCity(cityName);
                localStorage.setItem('bb-city', cityName);
                return true;
            } else {
                return false;
            }
        } catch (err) {
            console.error("Pincode API failed:", err);
            return false;
        } finally {
            setIsUpdatingPin(false);
        }
    };

    useEffect(() => {
        // Load persisted pincode and city
        const savedPin = localStorage.getItem('bb-pincode');
        const savedCity = localStorage.getItem('bb-city');
        
        // Sanitize: If the saved data is the "Invalid" string from the previous bug, clear it
        if (savedPin && savedPin.length === 6 && savedCity && savedCity !== 'Invalid Pincode' && savedCity !== 'Network Error') {
            setPincode(savedPin);
            setCity(savedCity);
        } else if (savedPin && savedPin.length === 6) {
            setPincode(savedPin);
            fetchCity(savedPin);
        }

        // Fetch real data from Supabase if configured 
        async function loadSupabaseData() {
            try {
                const { data: catData } = await supabase.from('categories').select('*');
                if (catData && catData.length > 0) setCategories(catData.map(c => ({...c, icon: Package })));
                
                // One launch area (Hubballi-Dharwad), so every dealer's products are shown, same as the app.
                const { data: prodData } = await supabase.from('products').select('*').order('created_at', { ascending: false });

                if (prodData) setProducts(prodData);
            } catch (err) {
                console.error('Could not load products:', err);
            } finally {
                setProductsLoaded(true);
            }
        }
        loadSupabaseData();
    }, []);

    // Cart mutation hooks are now completely handled centrally via CartContext

    const calculateMaterials = () => {
        const area = parseFloat(calcArea);
        if (!area || area <= 0) {
            alert('Please enter a valid built-up area.');
            return;
        }
        const floors = parseInt(calcFloors) || 1;
        const totalArea = area * floors;
        
        setEstimates({
            cement: Math.ceil(totalArea * 0.4),
            steel: Math.ceil(totalArea * 4),
            sand: Math.ceil(totalArea * 1.8),
            bricks: Math.ceil(totalArea * 8)
        });
    };

    // The estimate is a guide only. Send the buyer to real dealer listings
    // (the old version added made-up items that checkout could not accept).
    const addAllEstimatesToCart = () => {
        window.location.href = '/products';
    };

    return (
        <>
            <header className="mobile-header" style={{width: '100%', position: 'sticky', top: 0, zIndex: 100, fontFamily: 'var(--font-outfit)', backgroundColor: 'var(--slate-900)', padding: '12px 16px 16px 16px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)'}}>
                {/* Top Row: Logo & Profile */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div onClick={() => setMenuDrawerOpen(true)} style={{ color: 'white', cursor: 'pointer' }}>
                        <Menu style={{ width: 26, height: 26 }} />
                    </div>
                    
                    <Link href="/" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Building2 style={{ color: 'var(--primary-orange)', width: 24, height: 24 }} />
                        <span style={{ fontSize: '18px', fontWeight: 900 }}>BuildBazaar</span>
                    </Link>

                    <div onClick={() => setCartDrawerOpen(true)} style={{ position: 'relative', color: 'white', cursor: 'pointer' }}>
                        <ShoppingCart style={{ width: 24, height: 24 }} />
                        {totalItems > 0 && (
                            <span style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--primary-orange)', color: 'white', fontSize: '10px', height: '18px', width: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', fontWeight: 800, border: '2px solid var(--slate-900)' }}>{totalItems}</span>
                        )}
                    </div>
                </div>

                {/* Second Row: Persistent Search Bar */}
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Search style={{ position: 'absolute', left: '14px', width: 18, height: 18, color: '#94a3b8', zIndex: 10 }} />
                    <input 
                        type="text" 
                        placeholder="Search Cement, Steel, Bricks..." 
                        value={searchQuery}
                        onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && searchQuery.trim()) router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`); }}
                        style={{ width: '100%', height: '46px', borderRadius: '14px', border: 'none', padding: '0 16px 0 44px', fontSize: '15px', fontWeight: 500, outline: 'none', color: '#1e293b', backgroundColor: 'white', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}
                    />
                </div>

                {/* Third Row: Delivery Location (Compact) */}
                <div onClick={async () => {
                        const pin = prompt('Enter delivery pincode:', pincode);
                        if (pin && pin.length === 6) {
                            const success = await fetchCity(pin);
                            if (success) {
                                setPincode(pin);
                                localStorage.setItem('bb-pincode', pin);
                            } else {
                                alert(`Oops! Pincode ${pin} not found. Reverting to last location.`);
                            }
                        }
                    }} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '12px', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer' }}>
                    <MapPin style={{ width: 14, height: 14, color: 'var(--primary-orange)' }} />
                    <span>Delivering to <strong>{city} {pincode}</strong></span>
                    <span style={{ color: 'var(--primary-orange)', fontWeight: 700 }}>• Change</span>
                </div>

            </header>

            <style>{`
                @media (min-width: 769px) {
                    .mobile-header { display: none !important; }
                    .desktop-header { display: block !important; }
                }
                .desktop-header { display: none; }
            `}</style>

            {/* Desktop Fallback Header */}
            <div className="desktop-header">
                <header style={{width: '100%', position: 'sticky', top: 0, zIndex: 100, fontFamily: 'Arial, sans-serif'}}>
                    {/* Top Dark Tier */}
                    <div style={{backgroundColor: 'var(--slate-900)', color: 'white', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '24px'}}>
                        
                        {/* Logo Box */}
                        <div style={{display: 'flex', alignItems: 'flex-start', cursor: 'pointer', flexShrink: 0}}>
                            <Building2 style={{color: '#f97316', width: 32, height: 32, marginRight: '4px'}} />
                            <span style={{fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px'}}>BuildBazaar</span>
                            <span style={{fontSize: '14px', color: '#ccc', marginLeft: '4px', marginTop: '4px'}}>.com</span>
                        </div>

                        {/* Location Pin */}
                        <div onClick={async () => { 
                            const pin = prompt('Enter your delivery pincode:', pincode); 
                            if (pin && pin.length === 6) {
                                const success = await fetchCity(pin); 
                                if (success) {
                                    setPincode(pin);
                                    localStorage.setItem('bb-pincode', pin);
                                } else {
                                    alert(`Oops! Pincode ${pin} not found in our database. Reverting to last valid location.`);
                                }
                            } else if (pin) {
                                alert('Please enter a valid 6-digit pincode.'); 
                            }
                        }} style={{display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '5px', flexShrink: 0, borderRadius: '4px', border: '1px solid transparent', transition: 'border 0.2s'}} onMouseEnter={e => e.currentTarget.style.borderColor='rgba(255,255,255,0.3)'} onMouseLeave={e => e.currentTarget.style.borderColor='transparent'}>
                            <div style={{marginRight: '2px', marginTop: '8px'}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg></div>
                            <div style={{display: 'flex', flexDirection: 'column'}}>
                                <span style={{fontSize: '12px', color: '#ccc', lineHeight: '14px', marginLeft: '2px'}}>Delivering to {isUpdatingPin ? 'Finding...' : `${city} ${pincode}`}</span>
                                <span style={{fontSize: '14px', fontWeight: 700, lineHeight: '15px'}}>Update location</span>
                            </div>
                        </div>

                        {/* Massive Search Bar */}
                        <div style={{flex: 1, display: 'flex', position: 'relative', height: '46px', borderRadius: '24px', boxShadow: '0 4px 10px rgba(0,0,0,0.15)'}}>
                            <div style={{display: 'flex', width: '100%', height: '100%', overflow: 'hidden', borderRadius: '24px'}}>
                                <select style={{background: 'var(--slate-50)', border: 'none', padding: '0 15px', fontSize: '13px', color: 'var(--slate-800)', borderRight: '1px solid var(--slate-200)', outline: 'none', fontWeight: 600}}>
                                    <option>All Categories</option>
                                    <option>Cement</option>
                                    <option>Steel</option>
                                    <option>Paint</option>
                                </select>
                                <input 
                                    type="text" 
                                    placeholder="Search materials, brands, suppliers..." 
                                    value={searchQuery}
                                    onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true); }}
                                    onFocus={() => setSearchOpen(true)}
                                    onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
                                    onKeyDown={(e) => { if (e.key === 'Enter' && searchQuery.trim()) { setSearchOpen(false); router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`); } }}
                                    style={{flex: 1, padding: '0 20px', border: 'none', outline: 'none', fontSize: '15px', color: '#111'}}
                                />
                                <button 
                                    onClick={() => { if (searchQuery.trim()) { setSearchOpen(false); router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`); } }}
                                    style={{background: 'var(--primary-orange)', border: 'none', padding: '0 24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s', zIndex: 2}}
                                >
                                    <Search style={{color: 'white', width: 22}} />
                                </button>
                            </div>
                            
                            {/* Intelligent Search Autocomplete Dropdown */}
                            {searchOpen && searchQuery.length >= 2 && (
                                <div style={{position: 'absolute', top: '56px', left: 0, right: 0, backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.2)', overflow: 'hidden', zIndex: 1000, border: '1px solid var(--slate-200)'}}>
                                    {products.filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()) || (p.brand || '').toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5).map(prod => (
                                        <div 
                                            key={prod.id} 
                                            onClick={() => { setSearchQuery(prod.title); setSearchOpen(false); router.push(`/products/${prod.id}`); }}
                                            style={{padding: '12px 20px', display: 'flex', alignItems: 'center', cursor: 'pointer', borderBottom: '1px solid var(--slate-100)', color: 'var(--slate-900)'}}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--slate-50)'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                                        >
                                            <Search style={{width: 14, height: 14, color: 'var(--slate-400)', marginRight: '12px'}} />
                                            <span style={{fontWeight: 700, fontSize: '14px'}}>{prod.title}</span>
                                            <span style={{marginLeft: 'auto', fontSize: '12px', color: 'var(--slate-500)', fontWeight: 600}}>{prod.brand}</span>
                                        </div>
                                    ))}
                                    {products.filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()) || (p.brand || '').toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                                        <div style={{padding: '16px 20px', color: 'var(--slate-500)', fontSize: '14px'}}>
                                            No materials found matching "{searchQuery}"
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Accounts Hub */}
                        {user ? (
                            <div style={{display: 'flex', flexDirection: 'column', color: 'white', flexShrink: 0, marginLeft: '12px'}}>
                                <span style={{fontSize: '12px', lineHeight: '14px', whiteSpace: 'nowrap'}}>Hello, {(user.email || 'there').split('@')[0]}</span>
                                <span onClick={logout} style={{fontSize: '14px', fontWeight: 700, lineHeight: '15px', cursor: 'pointer', color: '#fca5a5'}}>Sign Out</span>
                            </div>
                        ) : (
                            <Link href="/auth" style={{display: 'flex', flexDirection: 'column', cursor: 'pointer', color: 'white', textDecoration: 'none', flexShrink: 0, marginLeft: '12px'}}>
                                <span style={{fontSize: '12px', lineHeight: '14px'}}>Hello, sign in</span>
                                <span style={{fontSize: '14px', fontWeight: 700, lineHeight: '15px'}}>Account & Lists</span>
                            </Link>
                        )}

                        {/* Orders */}
                        <Link href={user ? "/orders" : "/auth"} style={{display: 'flex', flexDirection: 'column', cursor: 'pointer', color: 'white', textDecoration: 'none', flexShrink: 0}}>
                            <span style={{fontSize: '12px', lineHeight: '14px'}}>Your</span>
                            <span style={{fontSize: '14px', fontWeight: 700, lineHeight: '15px'}}>Orders</span>
                        </Link>

                        {/* Cart Tool */}
                        <div onClick={() => setCartDrawerOpen(true)} style={{display: 'flex', alignItems: 'flex-end', cursor: 'pointer', padding: '5px', flexShrink: 0, position: 'relative'}}>
                            <ShoppingCart style={{width: 36, height: 36, color: 'white'}} />
                            {totalItems > 0 && (
                                <span style={{position: 'absolute', top: '-2px', left: '22px', backgroundColor: '#f97316', color: 'white', fontWeight: 800, fontSize: '11px', minWidth: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: '2px solid var(--slate-900)'}}>{totalItems}</span>
                            )}
                            <span style={{fontSize: '14px', fontWeight: 700, marginLeft: '4px', marginBottom: '4px'}}>Cart</span>
                        </div>
                    </div>

                    {/* Bottom Sub-Tier Menu */}
                    <div style={{backgroundColor: 'var(--slate-800)', color: 'white', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '24px', fontSize: '14px', fontWeight: 600}}>
                        <div onClick={() => setMenuDrawerOpen(true)} style={{display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontWeight: 700}}>
                            <Menu style={{width: 20, height: 20}} /> All
                        </div>
                        <Link href="/seller" style={{color: '#f97316', textDecoration: 'none'}}>Sell on BuildBazaar</Link>
                        <a href="#categories" style={{color: 'white', textDecoration: 'none'}}>Categories</a>
                        <a href="#products" style={{color: 'white', textDecoration: 'none'}}>Materials</a>
                        <a href="#calculator" style={{color: 'white', textDecoration: 'none'}}>Material Calculator</a>
                        <a href="/products" style={{color: 'white', textDecoration: 'none'}}>All Products</a>
                        <Link href="/help" style={{color: 'white', textDecoration: 'none'}}>Help</Link>
                    </div>
                </header>
            </div>

            <main>
                <section className="hero dark-section" style={{ padding: '3rem 0', textAlign: 'center', minHeight: 'auto' }}>
                    <div className="container hero-content">
                        <div className="badge-tag">MARKETPLACE</div>
                        <h1 style={{ fontSize: '2.2rem' }}>Transparent Prices <br/><span className="text-orange">Zero Hassle.</span></h1>
                        <p style={{ fontSize: '1rem', opacity: 0.8 }}>Building materials from Hubballi-Dharwad's dealers, in one place.</p>
                        <div className="hero-actions" style={{ marginTop: '1.5rem' }}>
                            <Link href="/products" className="btn-primary" style={{ padding: '0.8rem 1.5rem', borderRadius: '12px' }}>Browse Materials</Link>
                        </div>
                    </div>
                </section>

                <section id="categories" style={{ padding: '24px 0', backgroundColor: 'white' }}>
                    <div className="container">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Material Categories</h2>
                            <Link href="/products" style={{ fontSize: '13px', color: 'var(--primary-orange)', fontWeight: 700 }}>See All</Link>
                        </div>
                        
                        <div className="horizontal-cat-scroll" style={{ display: 'flex', overflowX: 'auto', gap: '20px', padding: '4px 0 16px 0' }}>
                            <style>{`
                                .horizontal-cat-scroll::-webkit-scrollbar { display: none; }
                                .cat-circle-item { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 8px; width: 75px; text-decoration: none; }
                                .cat-icon-box { width: 64px; height: 64px; border-radius: 50%; background-color: #f1f5f9; display: flex; align-items: center; justify-content: center; color: #475569; transition: all 0.2s; border: 1px solid #e2e8f0; }
                                .cat-circle-item:hover .cat-icon-box { background-color: #fff7ed; color: var(--primary-orange); border-color: #fed7aa; transform: translateY(-2px); }
                                .cat-label { font-size: 11px; font-weight: 700; color: #1e293b; text-align: center; }
                                @media (min-width: 769px) {
                                    .horizontal-cat-scroll { display: none !important; }
                                    .desktop-categories-grid { display: grid !important; }
                                    #categories h2 { font-size: 2rem !important; }
                                }
                                .desktop-categories-grid { display: none; }
                            `}</style>
                            {categories.map(cat => {
                                const IconComp = cat.icon;
                                return (
                                    <Link key={cat.id} href={`/products?category=${encodeURIComponent(cat.title)}`} className="cat-circle-item">
                                        <div className="cat-icon-box">
                                            <IconComp style={{ width: 28, height: 28 }} />
                                        </div>
                                        <span className="cat-label">{cat.title}</span>
                                    </Link>
                                );
                            })}
                        </div>

                        {/* Desktop View Categories (Grid) */}
                        <div className="desktop-categories-grid grid categories-grid" style={{ marginTop: '2rem' }}>
                            {categories.map(cat => {
                                const IconComp = cat.icon;
                                return (
                                <Link href={`/products?category=${encodeURIComponent(cat.title)}`} className="category-card" key={cat.id} style={{textDecoration: 'none', color: 'inherit'}}>
                                    <IconComp className="category-icon" />
                                    <h3 className="category-title">{cat.title}</h3>
                                </Link>
                            )})}
                        </div>
                    </div>
                </section>

                <section id="products" style={{ padding: '24px 0 48px 0' }}>
                    <div className="container">
                        <div className="section-header space-between">
                            <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Featured Materials</h2>
                            <Link href="/products" style={{ fontSize: '13px', color: 'var(--primary-orange)', fontWeight: 700 }}>View All</Link>
                        </div>
                        
                        {productsLoaded && products.length === 0 && (
                            <p style={{ padding: '2rem 1rem', textAlign: 'center', background: 'white', borderRadius: 16, border: '1px dashed #cbd5e1', color: '#475569' }}>
                                No products to show right now. <a href="https://wa.me/918867855362" style={{ color: '#c2410c', fontWeight: 700 }}>WhatsApp us</a> what you need.
                            </p>
                        )}
                        <div className="app-product-grid">
                            <style>{`
                                .app-product-grid { display: grid; gap: 12px; grid-template-columns: repeat(2, 1fr); }
                                .mobile-product-card { background: white; border-radius: 16px; border: 1px solid #f1f5f9; overflow: hidden; display: flex; flex-direction: column; position: relative; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
                                .mpc-image { aspect-ratio: 1; display: flex; align-items: center; justify-content: center; padding: 12px; background: #fafafa; }
                                .mpc-content { padding: 12px; flex: 1; display: flex; flex-direction: column; }
                                .mpc-brand { font-size: 10px; font-weight: 800; color: var(--primary-orange); text-transform: uppercase; margin-bottom: 2px; }
                                .mpc-title { font-size: 13px; font-weight: 700; color: #1e293b; line-height: 1.3; height: 2.6em; overflow: hidden; margin-bottom: 6px; }
                                .mpc-price-box { margin-top: auto; }
                                .mpc-price { font-size: 16px; font-weight: 900; color: #0f172a; }
                                .mpc-unit { font-size: 10px; color: #94a3b8; margin-bottom: 8px; }
                                .mpc-add-btn { width: 100%; padding: 8px; background: #0f172a; color: white; border-radius: 8px; font-size: 12px; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 4px; }
                                
                                @media (min-width: 769px) {
                                    .app-product-grid { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)) !important; gap: 1.5rem !important; }
                                    .mobile-product-card { padding: 1.25rem !important; border-radius: 24px !important; }
                                    .mpc-title { font-size: 1.1rem !important; }
                                    #products h2 { font-size: 2rem !important; }
                                }
                            `}</style>

                            {products.map(prod => (
                                <Link href={`/products/${prod.id}`} key={prod.id} className="mobile-product-card">
                                    <div className="mpc-image">
                                        {prod.images?.[0]
                                            ? <img src={prod.images[0]} alt={prod.title} style={{ maxWidth: '100%', maxHeight: '100px', objectFit: 'contain' }} />
                                            : <Building2 style={{ width: 48, height: 48, color: '#cbd5e1' }} />}
                                    </div>
                                    <div className="mpc-content">
                                        <div className="mpc-brand">{prod.brand}</div>
                                        
                                        {prod.delivery_speed === 'Express (24h)' ? (
                                            <div style={{ fontSize: '10px', fontWeight: 800, color: '#16a34a', backgroundColor: '#f0fdf4', padding: '2px 6px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '2px', marginBottom: '4px', width: 'max-content' }}>
                                                <Zap style={{ width: 10, height: 10 }} /> Express 24h
                                            </div>
                                        ) : (
                                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '2px', marginBottom: '4px', width: 'max-content' }}>
                                                <Truck style={{ width: 10, height: 10 }} /> Standard
                                            </div>
                                        )}

                                        <h3 className="mpc-title">{prod.title}</h3>
                                        <div className="mpc-price-box">
                                            <div className="mpc-price">₹{prod.priceCurrent.toLocaleString('en-IN')}</div>
                                            <div className="mpc-unit">{prod.unit}</div>
                                            <button className="mpc-add-btn" onClick={(e) => { e.preventDefault(); addToCart(prod); }}>
                                                <Plus style={{ width: 14 }} /> Add
                                            </button>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="how-it-works" className="py-16 dark-section">
                    <div className="container">
                        <div className="badge-tag">SIMPLE PROCESS</div>
                        <div className="section-header text-center w-full">
                            <h2>How It Works</h2>
                            <p>From browsing to building — in three easy steps.</p>
                        </div>
                        <div className="steps-container">
                            <div className="step-connecting-line"></div>
                            {[
                                { num: 1, icon: Search, title: 'Browse & Compare', desc: 'Search materials and see prices from dealers in Hubballi-Dharwad.', link: '/products' },
                                { num: 2, icon: ShoppingCart, title: 'Place Your Order', desc: 'Add to cart and give your site address. You pay the dealer directly on delivery.', link: '#products' },
                                { num: 3, icon: Truck, title: 'Get It Delivered', desc: 'The dealer brings it to your site. See the order status on your Orders page.', link: '/orders' }
                            ].map(step => {
                                const StepIcon = step.icon;
                                return (
                                <Link href={step.link} key={step.num} style={{textDecoration: 'none'}}>
                                <div className="step-card" style={{cursor: 'pointer'}}>
                                    <div className="step-icon-wrapper">
                                        <StepIcon className="step-icon" />
                                        <span className="step-number">{step.num}</span>
                                    </div>
                                    <h3 style={{color:'white', marginBottom:'0.75rem', fontSize:'1.25rem'}}>{step.title}</h3>
                                    <p style={{color:'var(--slate-300)', fontSize:'0.95rem'}}>{step.desc}</p>
                                </div>
                                </Link>
                            )})}
                        </div>
                    </div>
                </section>

                <section id="calculator" className="py-16 bg-white">
                    <div className="container">
                        <div className="flex-between calculator-wrapper">
                            <div className="calculator-content">
                                <div className="badge-tag">FREE TOOL</div>
                                <h2 style={{marginTop: '0.5rem'}}>Material Calculator</h2>
                                <p style={{marginBottom: '1.5rem', fontSize: '1.1rem'}}>Estimate materials needed for your projects in seconds. Accurate calculations to avoid wastage and save costs.</p>
                                <ul className="feature-list" style={{marginBottom: '2rem', fontSize: '1.05rem', display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                                    <li style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}><CheckCircle style={{color: 'var(--green)'}} /> Brickwork Calculator</li>
                                    <li style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}><CheckCircle style={{color: 'var(--green)'}} /> Concrete Calculator</li>
                                    <li style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}><CheckCircle style={{color: 'var(--green)'}} /> Steel Reinforcement</li>
                                </ul>
                            </div>
                            <div className="calculator-image">
                                <div className="calc-mockup" id="calculator-card">
                                    <Calculator className="large-icon text-orange" style={{marginBottom: '1rem', width: 48, height: 48, color: 'var(--primary-orange)'}} />
                                    <h3 style={{marginBottom: '0.25rem'}}>Estimation Calculator</h3>
                                    <p style={{marginBottom: '1.5rem', fontSize: '0.95rem', color: 'var(--text-light)'}}>Enter your project details to get instant material estimates.</p>
                                    
                                    <div className="input-group">
                                        <label htmlFor="calc-area">Built-up Area (sq.ft)</label>
                                        <input type="number" id="calc-area" value={calcArea} onChange={(e) => setCalcArea(e.target.value)} placeholder="e.g. 1000" className="form-input" />
                                    </div>
                                    
                                    <div className="input-group">
                                        <label htmlFor="calc-floors">Number of Floors</label>
                                        <input type="number" id="calc-floors" value={calcFloors} onChange={(e) => setCalcFloors(e.target.value)} placeholder="e.g. 1" className="form-input" />
                                    </div>
                                    
                                    <button className="btn-primary w-full" style={{marginTop: '0.5rem'}} onClick={calculateMaterials}>Calculate</button>

                                    {estimates && (
                                        <div id="calc-results" className="calc-results" style={{marginTop:'1.5rem', paddingTop:'1.5rem', borderTop:'1px solid var(--slate-200)', textAlign:'left'}}>
                                            <h4 style={{marginBottom: '1rem', fontSize: '1.125rem'}}>Estimated Materials</h4>
                                            <div className="result-grid">
                                                <div className="result-item"><span>Cement</span> <strong style={{color:'var(--slate-900)', fontSize:'1.125rem'}}>{estimates.cement.toLocaleString('en-IN')} bags</strong></div>
                                                <div className="result-item"><span>Steel</span> <strong style={{color:'var(--slate-900)', fontSize:'1.125rem'}}>{estimates.steel.toLocaleString('en-IN')} kg</strong></div>
                                                <div className="result-item"><span>Sand</span> <strong style={{color:'var(--slate-900)', fontSize:'1.125rem'}}>{estimates.sand.toLocaleString('en-IN')} cft</strong></div>
                                                <div className="result-item"><span>Bricks</span> <strong style={{color:'var(--slate-900)', fontSize:'1.125rem'}}>{estimates.bricks.toLocaleString('en-IN')} pcs</strong></div>
                                            </div>
                                            <button className="btn-outline w-full" style={{marginTop: '1rem', fontSize: '0.875rem'}} onClick={addAllEstimatesToCart}>
                                                <ShoppingCart style={{width: 14, height: 14, display: 'inline', verticalAlign: 'middle', marginRight: 4}} /> See dealer rates for these items
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="py-16 dark-section cta-section" style={{backgroundColor: 'var(--slate-900)', padding: '5rem 0', textAlign: 'center'}}>
                    <div className="container">
                        <h2 style={{color: 'white', fontSize: '2.5rem', marginBottom: '1rem'}}>Ready to simplify your sourcing?</h2>
                        <p style={{color: 'var(--slate-300)', fontSize: '1.125rem', maxWidth: 600, margin: '0 auto 2rem auto'}}>See local dealer rates and order straight to your site. No extra charges for buyers.</p>
                        <div style={{display: 'flex', gap: '1rem', justifyContent: 'center'}}>
                            <Link href="/auth" className="btn-primary btn-large" style={{textDecoration: 'none'}}>Create Free Account</Link>
                            <a href="https://wa.me/918867855362" className="btn-outline btn-large" style={{textDecoration: 'none', color: 'white', borderColor: 'rgba(255,255,255,0.2)'}}>WhatsApp Us</a>
                        </div>
                    </div>
                </section>
            </main>

             <footer className="footer">
                <div className="container">
                    <div className="footer-grid">
                        <div className="footer-col-main">
                            <div className="footer-brand">
                                <Building2 style={{marginRight: 8}} /> BuildBazaar
                            </div>
                            <p className="footer-desc">Order building materials from local dealers in Hubballi-Dharwad. Pay the dealer directly on delivery.</p>
                            <div className="social-links">
                                <a href="https://www.instagram.com/gobuildbazaar/" aria-label="BuildBazaar on Instagram" className="social-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line></svg></a>
                            </div>
                        </div>
                        <div className="footer-col">
                            <h4 className="footer-heading">Products</h4>
                            <div className="footer-links">
                                {['Cement', 'Steel & TMT', 'Bricks & Blocks', 'Sand & Aggregates'].map(c => <Link key={c} href={`/products?category=${encodeURIComponent(c)}`}>{c}</Link>)}
                            </div>
                        </div>
                        <div className="footer-col">
                            <h4 className="footer-heading">Company</h4>
                            <div className="footer-links">
                                <Link href="/seller" style={{fontWeight: 600, color: 'var(--primary-orange)'}}>Sell on BuildBazaar</Link>
                                <Link href="/help#about">About Us</Link>
                                <Link href="/help#contact">Contact</Link>
                            </div>
                        </div>
                        <div className="footer-col">
                            <h4 className="footer-heading">Support</h4>
                            <div className="footer-links">
                                <Link href="/help">Help</Link><Link href="/help#delivery">Delivery</Link><Link href="/help#returns">Returns</Link><Link href="/orders">Your Orders</Link>
                            </div>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <p>&copy; 2026 BuildBazaar. All rights reserved.</p>
                        <div className="footer-legal">
                            <Link href="/privacy">Privacy Policy</Link><Link href="/delete-account">Delete account</Link>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Amazon Style Menu Drawer */}
            <div className={`cart-overlay ${menuDrawerOpen ? 'active' : ''}`} onClick={() => setMenuDrawerOpen(false)} style={{zIndex: 1000}}></div>
            <div style={{
                position: 'fixed', top: 0, left: 0, bottom: 0, width: '365px', maxWidth: '80%', 
                backgroundColor: 'white', zIndex: 1001, transform: menuDrawerOpen ? 'translateX(0)' : 'translateX(-100%)', 
                transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)', display: 'flex', flexDirection: 'column',
                boxShadow: menuDrawerOpen ? '4px 0 15px rgba(0,0,0,0.2)' : 'none'
            }}>
                {/* Drawer Header */}
                <div style={{backgroundColor: 'var(--slate-900)', color: 'white', padding: '20px 20px', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '20px', fontWeight: 800}}>
                    <div style={{width: 32, height: 32, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    </div>
                    {user ? `Hello, ${(user.email || 'there').split('@')[0]}` : 'Hello, sign in'}
                    <button style={{background: 'none', border: 'none', color: 'white', marginLeft: 'auto', outline: 'none', cursor: 'pointer'}} onClick={() => setMenuDrawerOpen(false)}><X /></button>
                </div>
                
                {/* Drawer Body - Scrollable */}
                <div style={{flex: 1, overflowY: 'auto', paddingBottom: '20px'}}>
                    {/* Section 1 */}
                    <div style={{padding: '15px 0', borderBottom: '1px solid #d5d9d9'}}>
                        <h4 style={{padding: '0 35px 5px 35px', fontSize: '16px', color: '#111', fontWeight: 700, marginBottom: '5px'}}>Trending</h4>
                        <Link href="/products" onClick={() => setMenuDrawerOpen(false)} style={{display: 'block', padding: '13px 35px', color: '#111', textDecoration: 'none', fontSize: '14px'}}>Bestsellers</Link>
                        <Link href="/products" onClick={() => setMenuDrawerOpen(false)} style={{display: 'block', padding: '13px 35px', color: '#111', textDecoration: 'none', fontSize: '14px'}}>New Releases</Link>
                        <Link href="/products" onClick={() => setMenuDrawerOpen(false)} style={{display: 'block', padding: '13px 35px', color: '#111', textDecoration: 'none', fontSize: '14px'}}>Movers and Shakers</Link>
                    </div>

                    {/* Section 2 */}
                    <div style={{padding: '15px 0', borderBottom: '1px solid #d5d9d9'}}>
                        <h4 style={{padding: '0 35px 5px 35px', fontSize: '16px', color: '#111', fontWeight: 700, marginBottom: '5px'}}>Shop by Category</h4>
                        {categories.map(cat => (
                            <Link key={cat.id} href={`/products?category=${encodeURIComponent(cat.title)}`} onClick={() => setMenuDrawerOpen(false)} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 35px', color: '#111', textDecoration: 'none', fontSize: '14px'}}>
                                {cat.title}
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2"><path d="M9 18l6-6-6-6"></path></svg>
                            </Link>
                        ))}
                    </div>

                    {/* Section 3 */}
                    <div style={{padding: '15px 0'}}>
                        <h4 style={{padding: '0 35px 5px 35px', fontSize: '16px', color: '#111', fontWeight: 700, marginBottom: '5px'}}>Programs & Features</h4>
                        <Link href="/seller" onClick={() => setMenuDrawerOpen(false)} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 35px', color: '#111', textDecoration: 'none', fontSize: '14px'}}>
                            Sell on BuildBazaar
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2"><path d="M9 18l6-6-6-6"></path></svg>
                        </Link>
                        <a href="#calculator" onClick={() => setMenuDrawerOpen(false)} style={{display: 'block', padding: '13px 35px', color: '#111', textDecoration: 'none', fontSize: '14px'}}>
                            Material Calculator
                        </a>
                    </div>
                </div>
            </div>

        </>
    );
}
