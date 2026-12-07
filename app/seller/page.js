"use client";
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { updateOrderStatus, authedPost } from '@/lib/apiClient';
import { gstinError } from '@/lib/gstin';
import { Package, TrendingUp, DollarSign, Clock, CheckCircle, Truck, PackageOpen, Plus, Image as ImageIcon, X, MapPin, Search, Building2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/app/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function SellerDashboard() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState('overview');
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [editingProductId, setEditingProductId] = useState(null);
    const [newProduct, setNewProduct] = useState({
        title: '', brand: '', category: 'Cement', priceCurrent: '', priceOld: '', unit: '', file: null, originCity: 'National', deliverySpeed: 'Standard (3-5 Days)'
    });
    const [uploading, setUploading] = useState(false);

    const [isAuthorized, setIsAuthorized] = useState(false);
    const [onboardingData, setOnboardingData] = useState({ businessName: '', warehouseCity: '', phone: '', gstin: '' });
    const [dealer, setDealer] = useState(null);      // this user's dealer profile (null = not onboarded)
    const [dealers, setDealers] = useState([]);      // admin: all dealers
    const [isAdminUser, setIsAdminUser] = useState(false);

    useEffect(() => {
        if (!authLoading) {
            if (!user) {
                router.push('/auth');
                return;
            }

            // Security Gate: Locked to specific Admin Email for "Owner Mode"
            const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase();
            const userEmail = (user?.email || '').toLowerCase();
            const isAdmin = adminEmail && userEmail === adminEmail;

            setIsAdminUser(!!isAdmin);
            if (isAdmin) setIsAuthorized(true);
            // A seller is onboarded once they have a dealer profile (shop, phone, optional GSTIN)
            supabase.from('dealers').select('*').eq('id', user.id).maybeSingle().then(({ data }) => {
                if (data) { setDealer(data); setIsAuthorized(true); }
                else if (!isAdmin) setLoading(false);
            });
        }

        async function fetchData() {
            try {
                const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase();
                const userEmail = (user?.email || '').toLowerCase();
                const isAdmin = userEmail === adminEmail;

                let ordersQuery = supabase.from('orders').select('*, order_items(*)');
                let productsQuery = supabase.from('products').select('*');

                // If not admin, only show their OWN items (Multi-Vendor Privacy)
                if (!isAdmin) {
                    // Orders FOR this dealer's products (one order per dealer at checkout)
                    ordersQuery = ordersQuery.eq('seller_id', user.id);
                    productsQuery = productsQuery.eq('seller_id', user.id);
                }

                const [ordersRes, productsRes, dealersRes] = await Promise.all([
                    ordersQuery.order('created_at', { ascending: false }),
                    productsQuery.order('created_at', { ascending: false }),
                    isAdmin ? supabase.from('dealers').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: null })
                ]);
                
                if (ordersRes.data) setOrders(ordersRes.data);
                if (productsRes.data) setProducts(productsRes.data);
                if (dealersRes.data) setDealers(dealersRes.data);

            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        }
        
        // Only fetch if authorized (Onboarded or Admin)
        if (user && (isAuthorized || (user.email.toLowerCase() === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase()))) {
            fetchData();
        }
        // Not onboarded: the dealers lookup above stops the spinner and shows the shop form
    }, [user, authLoading, router, isAuthorized]);

    // Buyers pay the dealer directly, so the dealer keeps the full order value.
    const revenue = orders.filter(o => o.status !== 'Cancelled').reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
    const pendingCount = orders.filter(o => o.status === 'Processing').length;

    const handleOnboarding = async (e) => {
        e.preventDefault();
        setUploading(true);
        try {
            const gErr = gstinError(onboardingData.gstin);
            if (gErr) throw new Error(gErr);
            const res = await authedPost('/api/dealer/register', {
                shopName: onboardingData.businessName,
                area: onboardingData.warehouseCity,
                phone: onboardingData.phone,
                gstin: onboardingData.gstin,
            });
            await supabase.auth.refreshSession(); // pick up shop name / area in user metadata
            setDealer(res.dealer);
            setIsAuthorized(true);
            setLoading(true); // Trigger re-fetch
        } catch (err) {
            alert(err.message);
        } finally {
            setUploading(false);
        }
    };

    const handleStatusUpdate = async (orderId, newStatus) => {
        try {
            // Server checks admin/owner rights, updates status and sends the emails
            await updateOrderStatus(orderId, newStatus);
            setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        } catch (err) {
            alert("Error updating status: " + err.message);
        }
    };

    const handleVerifyDealer = async (dealerId, verified) => {
        try {
            const res = await authedPost('/api/admin/dealers/verify', { dealerId, verified });
            setDealers(dealers.map(d => d.id === dealerId ? res.dealer : d));
            setProducts(products.map(p => p.seller_id === dealerId ? { ...p, verified } : p));
        } catch (err) {
            alert(err.message);
        }
    };

    const handleRepairData = async () => {
        setLoading(true);
        try {
            console.log("Starting data repair...");
            // Force strict city tags based on keywords in titles
            const { error: error1 } = await supabase.from('products').update({ origin_city: 'Dharwad' }).ilike('title', '%Dharwad%');
            const { error: error2 } = await supabase.from('products').update({ origin_city: 'Delhi' }).ilike('title', '%Delhi%');
            
            if (error1 || error2) throw new Error("Database update failed.");

            alert("🛡️ SUCCESS: Dharwad and Delhi materials have been digitally geofenced. Please refresh your homepage!");
            
            // Re-fetch local products list
            const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
            if (data) setProducts(data);
        } catch (err) {
            alert("Repair failed: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = (e) => {
        if (e.target.files && e.target.files[0]) {
            setNewProduct(prev => ({ ...prev, file: e.target.files[0] }));
        }
    };

    const handleAddProduct = async (e) => {
        e.preventDefault();
        setUploading(true);
        let imageUrl = '';

        try {
            if (newProduct.file) {
                const fileExt = newProduct.file.name.split('.').pop();
                const fileName = `${Math.random()}.${fileExt}`;
                const filePath = `${user.id}/${fileName}`; // own folder, so account deletion can find it

                const { error: uploadError, data } = await supabase.storage
                    .from('product-images')
                    .upload(filePath, newProduct.file);

                if (uploadError) throw uploadError;

                const { data: publicUrlData } = supabase.storage
                    .from('product-images')
                    .getPublicUrl(filePath);
                
                imageUrl = publicUrlData.publicUrl;
            }

            const payload = {
                title: newProduct.title,
                brand: newProduct.brand,
                category: newProduct.category,
                "priceCurrent": Number(newProduct.priceCurrent),
                "priceOld": newProduct.priceOld ? Number(newProduct.priceOld) : null,
                unit: newProduct.unit,
                seller_id: user.id,
                origin_city: newProduct.originCity || user.user_metadata?.warehouse_city || 'National',
                delivery_speed: newProduct.deliverySpeed || 'Standard (3-5 Days)'
            };
            
            // Only update images array if a newly uploaded image URL was generated
            if (imageUrl) {
                payload.images = [imageUrl];
            } else if (!editingProductId) {
                payload.images = [];
            }

            if (editingProductId) {
                // Update Existing
                const { data: updatedData, error: dbError } = await supabase.from('products').update(payload).eq('id', editingProductId).select();
                if (dbError) throw dbError;
                if (updatedData) {
                    setProducts(products.map(p => p.id === editingProductId ? updatedData[0] : p));
                }
            } else {
                // Insert New
                payload.id = 'v_' + Math.random().toString(36).substring(2, 9);
                const { data: insertedData, error: dbError } = await supabase.from('products').insert([payload]).select();
                if (dbError) throw dbError;
                if (insertedData) {
                    setProducts([insertedData[0], ...products]);
                }
            }
            
            setShowModal(false);
            setEditingProductId(null);
            setNewProduct({ title: '', brand: '', category: 'Cement', priceCurrent: '', priceOld: '', unit: '', file: null, originCity: 'National', deliverySpeed: 'Standard (3-5 Days)' });

        } catch (err) {
            alert(err.message || 'Error uploading product.');
        } finally {
            setUploading(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div style={{minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div style={{width: '48px', height: '48px', border: '4px solid #0f172a', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite'}}></div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    // ONBOARDING UI (Only for new vendors)
    if (!isAuthorized && !isAdminUser) {
        return (
            <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                <div style={{ background: 'white', padding: '3rem', borderRadius: '2rem', boxShadow: '0 20px 40px rgba(0,0,0,0.05)', width: '100%', maxWidth: '500px', textAlign: 'center' }}>
                    <div style={{ width: '64px', height: '64px', background: '#fff7ed', borderRadius: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: '#f97316' }}>
                        <Building2 style={{ width: 32, height: 32 }} />
                    </div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 900, marginBottom: '0.5rem' }}>Open your Shop</h1>
                    <p style={{ color: '#64748b', marginBottom: '2rem' }}>Tell us about your shop to start listing materials on BuildBazaar.</p>
                    
                    <form onSubmit={handleOnboarding} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', textAlign: 'left' }}>
                        <div>
                            <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', display: 'block', marginBottom: '0.5rem' }}>Business Name</label>
                            <input required value={onboardingData.businessName} onChange={e => setOnboardingData({...onboardingData, businessName: e.target.value})} placeholder="e.g. Hubli Cements Ltd" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', outline: 'none' }} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', display: 'block', marginBottom: '0.5rem' }}>Warehouse / Yard City</label>
                            <input required value={onboardingData.warehouseCity} onChange={e => setOnboardingData({...onboardingData, warehouseCity: e.target.value})} placeholder="e.g. Hubli" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', outline: 'none' }} />
                            <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem' }}>This ensures we only show your products to nearby buyers.</p>
                        </div>
                        <div>
                            <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', display: 'block', marginBottom: '0.5rem' }}>Mobile Number (for order calls)</label>
                            <input required inputMode="numeric" value={onboardingData.phone} onChange={e => setOnboardingData({...onboardingData, phone: e.target.value})} placeholder="10-digit mobile" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', outline: 'none' }} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', display: 'block', marginBottom: '0.5rem' }}>GST Number (optional)</label>
                            <input value={onboardingData.gstin} onChange={e => setOnboardingData({...onboardingData, gstin: e.target.value.toUpperCase()})} placeholder="e.g. 29ABCDE1234F1Z5" maxLength={15} style={{ ...{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', outline: 'none' }, fontFamily: 'monospace' }} />
                            <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem' }}>Add your GSTIN to get the ✓ Verified badge after we check it. You can still sell without it.</p>
                        </div>
                        <button type="submit" disabled={uploading} style={{ background: '#f97316', color: 'white', padding: '1rem', borderRadius: '0.75rem', border: 'none', fontWeight: 800, cursor: 'pointer', marginTop: '1rem' }}>
                            {uploading ? 'Setting up...' : 'Activate Seller Account'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    const StatCard = ({ title, value, icon: Icon, trend, colorCode }) => (
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '24px', border: '1px solid #e2e8f0', flex: 1, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                    <h3 style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</h3>
                    <div style={{ fontSize: '2.25rem', fontWeight: 900, color: '#0f172a', marginTop: '0.25rem' }}>{value}</div>
                </div>
                <div style={{ padding: '0.75rem', background: `${colorCode}10`, borderRadius: '1rem', color: colorCode }}>
                    <Icon style={{ width: 24, height: 24 }} />
                </div>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 700 }}>{trend}</div>
        </div>
    );

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: '"Outfit", sans-serif', color: '#0f172a' }}>
            <style>{`
                .seller-main { display: flex; flex-direction: column; padding: 1rem; gap: 1rem; max-width: 1280px; margin: 0 auto; }
                .vendor-desktop-nav { background-color: #0f172a; color: white; padding: 1rem 2rem; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 10; }
                .seller-sidebar { width: 100%; flex-shrink: 0; overflow-x: auto; -webkit-overflow-scrolling: touch; }
                .seller-sidebar-nav { display: flex; flex-direction: row; gap: 0.5rem; position: relative; top: 0; padding-bottom: 0.5rem; }
                .seller-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; margin-bottom: 2rem; }
                .seller-form-grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; margin-bottom: 1.5rem; }
                .seller-form-col-2 { grid-column: span 1; }
                .table-wrapper { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
                
                @media (min-width: 768px) {
                    .seller-main { flex-direction: row; padding: 2rem; gap: 2rem; }
                    .seller-sidebar { width: 240px; overflow-x: visible; }
                    .seller-sidebar-nav { flex-direction: column; position: sticky; top: 100px; padding-bottom: 0; }
                    .seller-grid { grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
                    .seller-form-grid { grid-template-columns: 1fr 1fr; }
                    .seller-form-col-2 { grid-column: span 2; }
                }
                
                @media (max-width: 767px) {
                    .vendor-desktop-nav { display: none !important; }
                    .sidebar-btn { padding: 0.75rem 1rem !important; font-size: 0.85rem !important; white-space: nowrap; flex: 0 0 auto; }
                }
            `}</style>
            {/* Vendor Navbar */}
            <nav className="vendor-desktop-nav">
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                    <Link href="/" style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', color: 'white' }}>
                        <div style={{width: '24px', height: '24px', backgroundColor: '#f97316', borderRadius: '6px'}}></div>
                        BuildBazaar <span style={{ color: '#94a3b8', fontWeight: 500 }}>| Vendor Hub</span>
                    </Link>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Link href="/" style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem', color: 'white', textDecoration: 'none', fontSize: '0.875rem', fontWeight: 600, backgroundColor: 'rgba(255,255,255,0.1)' }}>View Storefront</Link>
                </div>
            </nav>

            <main className="seller-main">
                {/* Sidebar Navigation */}
                <div className="seller-sidebar">
                    <div className="seller-sidebar-nav">
                        <button className="sidebar-btn" onClick={() => setActiveTab('overview')} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '12px', border: 'none', background: activeTab === 'overview' ? '#e2e8f0' : 'transparent', color: activeTab === 'overview' ? '#0f172a' : '#64748b', fontWeight: 700, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', fontSize: '1rem' }}>
                            <TrendingUp style={{ width: 20, height: 20 }} /> Business Overview
                        </button>
                        <button className="sidebar-btn" onClick={() => setActiveTab('orders')} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '12px', border: 'none', background: activeTab === 'orders' ? '#e2e8f0' : 'transparent', color: activeTab === 'orders' ? '#0f172a' : '#64748b', fontWeight: 700, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', fontSize: '1rem' }}>
                            <PackageOpen style={{ width: 20, height: 20 }} /> Order Fulfillment {pendingCount > 0 && <span style={{ marginLeft: 'auto', background: '#ef4444', color: 'white', fontSize: '0.7rem', padding: '0.1rem 0.5rem', borderRadius: '1rem' }}>{pendingCount}</span>}
                        </button>
                        <button className="sidebar-btn" onClick={() => setActiveTab('inventory')} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '12px', border: 'none', background: activeTab === 'inventory' ? '#e2e8f0' : 'transparent', color: activeTab === 'inventory' ? '#0f172a' : '#64748b', fontWeight: 700, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', fontSize: '1rem' }}>
                            <Package style={{ width: 20, height: 20 }} /> Manage Inventory
                        </button>
                        {isAdminUser && (
                            <button className="sidebar-btn" onClick={() => setActiveTab('dealers')} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '12px', border: 'none', background: activeTab === 'dealers' ? '#e2e8f0' : 'transparent', color: activeTab === 'dealers' ? '#0f172a' : '#64748b', fontWeight: 700, cursor: 'pointer', textAlign: 'left', fontSize: '1rem' }}>
                                <ShieldCheck style={{ width: 20, height: 20 }} /> Dealers {dealers.filter(d => d.gstin && !d.verified).length > 0 && <span style={{ marginLeft: 'auto', background: '#f97316', color: 'white', fontSize: '0.75rem', padding: '0.1rem 0.5rem', borderRadius: '999px' }}>{dealers.filter(d => d.gstin && !d.verified).length}</span>}
                            </button>
                        )}
                    </div>
                </div>

                {/* Content Area */}
                <div style={{ flex: 1 }}>
                    {activeTab === 'overview' && (
                        <div>
                            <div style={{ marginBottom: '2rem' }}>
                                <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>Global Analytics</h1>
                                <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Live breakdown of platform metrics and incoming orders.</p>
                            </div>
                            {dealer && (
                                <div style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem', borderRadius: '16px', border: '1px solid ' + (dealer.verified ? '#bbf7d0' : '#fed7aa'), background: dealer.verified ? '#f0fdf4' : '#fff7ed', fontWeight: 700, color: dealer.verified ? '#166534' : '#9a3412' }}>
                                    {dealer.verified ? '✓ Verified dealer: your products show the Verified badge.'
                                        : dealer.gstin ? '⏳ GST number received. We will verify it and add the ✓ Verified badge soon.'
                                        : 'Add your GST number to get the ✓ Verified badge. Email or WhatsApp us your GSTIN.'}
                                </div>
                            )}

                            <div className="seller-grid">
                                <StatCard title="Total Sales" value={`₹${revenue.toLocaleString('en-IN')}`} icon={DollarSign} trend="No fee. Buyer pays you directly" colorCode="#10b981" />
                                <StatCard title="Total Active Products" value={products.length} icon={Package} trend="Live catalog size" colorCode="#3b82f6" />
                                <StatCard title="Pending Fulfillment" value={pendingCount} icon={Clock} trend={pendingCount > 0 ? "Requires attention" : "All orders fulfilled"} colorCode="#f59e0b" />
                            </div>
                            
                            <div style={{ background: 'white', padding: '2rem', borderRadius: '24px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
                                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>Recent Order Activity</h3>
                                {orders.slice(0, 5).map(order => (
                                    <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid #f1f5f9' }}>
                                        <div>
                                            <span style={{ fontWeight: 800, color: '#0f172a' }}>{order.customer_name}</span>
                                            <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>{new Date(order.created_at).toLocaleDateString()} • {order.project_name || 'Standard Site'}</div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <span style={{ fontWeight: 800, color: '#0f172a' }}>₹{Number(order.total_amount).toLocaleString('en-IN')}</span>
                                            <div style={{ fontSize: '0.85rem', color: order.status === 'Processing' ? '#f59e0b' : '#10b981', fontWeight: 700, marginTop: '0.25rem' }}>{order.status}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'orders' && (
                        <div>
                             <div style={{ marginBottom: '2rem' }}>
                                <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>Fulfillment Queue</h1>
                                <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Manage and progress live orders across the network.</p>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {orders.map(order => (
                                    <div key={order.id} style={{ background: 'white', borderRadius: '24px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
                                        <div style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                            <div style={{ display: 'flex', gap: '2rem' }}>
                                                <div>
                                                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>Order ID</div>
                                                    <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{order.id.split('-')[0].toUpperCase()}</div>
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>Order Value</div>
                                                    <div style={{ fontWeight: 800 }}>₹{Number(order.total_amount).toLocaleString('en-IN')}</div>
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>Buyer</div>
                                                    <div style={{ fontWeight: 600 }}>{order.customer_name}{order.buyer_phone && <> · <a href={'tel:' + order.buyer_phone} style={{ color: '#f97316' }}>{order.buyer_phone}</a></>}</div>
                                                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{order.shipping_address} {order.pincode}</div>
                                                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('en-IN') : 'Flexible'} {order.delivery_slot || ''} · {order.payment_method || 'COD'}</div>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                <select 
                                                    value={order.status || 'Processing'}
                                                    disabled={!isAdminUser && order.status !== 'Processing'}
                                                    onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                                                    style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontWeight: 700, outline: 'none', cursor: 'pointer', background: 'white' }}
                                                >
                                                    {(isAdminUser ? ['Processing', 'Dispatched', 'Delivered', 'Cancelled', 'Disputed']
                                                        : order.status === 'Processing' ? ['Processing', 'Dispatched', 'Cancelled'] : [order.status]
                                                    ).map(s => <option key={s} value={s}>{s}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div style={{ padding: '1.5rem' }}>
                                            <h4 style={{ fontSize: '0.875rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '1rem' }}>Order Items Manifest</h4>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                                {order.order_items?.map(item => (
                                                    <div key={item.id} style={{ padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                                                        <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.25rem' }}>{item.title}</div>
                                                        <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Qty: {item.quantity} x ₹{Number(item.price).toLocaleString()}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'dealers' && isAdminUser && (
                        <div>
                            <div style={{ marginBottom: '2rem' }}>
                                <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>Dealers</h1>
                                <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Check each GSTIN on the GST portal. If the name and address match the shop, click Verify.</p>
                            </div>
                            {dealers.length === 0 && <p style={{ color: '#64748b' }}>No dealers yet.</p>}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {dealers.map(d => (
                                    <div key={d.id} style={{ background: 'white', borderRadius: '20px', border: '1px solid #e2e8f0', padding: '1.25rem 1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontWeight: 900, fontSize: '1.1rem' }}>{d.shop_name} {d.verified && <span style={{ color: '#16a34a' }}>✓ Verified</span>}</div>
                                            <div style={{ color: '#64748b', fontSize: '0.9rem' }}>{d.area} · <a href={'tel:' + d.phone} style={{ color: '#f97316' }}>{d.phone}</a> · joined {new Date(d.created_at).toLocaleDateString('en-IN')}</div>
                                            <div style={{ fontFamily: 'monospace', marginTop: '0.25rem' }}>GSTIN: {d.gstin || '— not given —'}</div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            {d.gstin && <a href="https://services.gst.gov.in/services/searchtp" target="_blank" rel="noreferrer" onClick={() => navigator.clipboard?.writeText(d.gstin)} style={{ padding: '0.6rem 1rem', borderRadius: '0.75rem', border: '1px solid #cbd5e1', fontWeight: 700, color: '#0f172a', textDecoration: 'none' }}>Copy GSTIN & open GST portal</a>}
                                            {d.verified
                                                ? <button onClick={() => handleVerifyDealer(d.id, false)} style={{ padding: '0.6rem 1rem', borderRadius: '0.75rem', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontWeight: 800, cursor: 'pointer' }}>Remove badge</button>
                                                : <button disabled={!d.gstin} onClick={() => handleVerifyDealer(d.id, true)} style={{ padding: '0.6rem 1rem', borderRadius: '0.75rem', border: 'none', background: d.gstin ? '#16a34a' : '#cbd5e1', color: 'white', fontWeight: 800, cursor: d.gstin ? 'pointer' : 'not-allowed' }}>Verify</button>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'inventory' && (
                        <div>
                            <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>Inventory Catalog</h1>
                                    <p style={{ color: '#64748b', fontSize: '1.1rem' }}>Manage your storefront products and pricing.</p>
                                </div>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    {user?.email.toLowerCase() === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase() && (
                                        <button onClick={handleRepairData} style={{ background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0', padding: '0.75rem 1.5rem', borderRadius: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <ShieldCheck style={{ width: 20, height: 20 }} /> Repair Site Data
                                        </button>
                                    )}
                                    <button onClick={() => { setEditingProductId(null); setNewProduct({ title: '', brand: '', category: 'Cement', priceCurrent: '', priceOld: '', unit: '', file: null, originCity: 'National', deliverySpeed: 'Standard (3-5 Days)' }); setShowModal(true); }} style={{ background: '#f97316', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '0.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(249, 115, 22, 0.2)' }}>
                                        <Plus style={{ width: 20, height: 20 }} /> Add New Product
                                    </button>
                                </div>
                            </div>

                            <div className="table-wrapper" style={{ background: 'white', borderRadius: '24px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
                                <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse' }}>
                                    <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                        <tr>
                                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Product Details</th>
                                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Category</th>
                                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Current Price</th>
                                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Unit</th>
                                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Origin City</th>
                                            <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.map(prod => (
                                            <tr key={prod.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                    <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f1f5f9', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        {prod.images && prod.images[0] ? (
                                                            <img src={prod.images[0]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                                                        ) : (
                                                            <ImageIcon style={{ width: 20, height: 20, color: '#94a3b8' }} />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{prod.title}</div>
                                                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{prod.brand}</div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '1rem', fontWeight: 600, color: '#64748b' }}>{prod.category}</td>
                                                <td style={{ padding: '1rem', fontWeight: 900, color: '#0f172a' }}>₹{Number(prod.priceCurrent).toLocaleString()}</td>
                                                <td style={{ padding: '1rem', fontWeight: 600, color: '#64748b' }}>{prod.unit}</td>
                                                <td style={{ padding: '1rem' }}>
                                                    <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', backgroundColor: (prod.origin_city === 'National' || !prod.origin_city) ? '#f1f5f9' : '#fff7ed', color: (prod.origin_city === 'National' || !prod.origin_city) ? '#64748b' : '#f97316', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                                                        {prod.origin_city || 'National'}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '1rem', textAlign: 'right' }}>
                                                    <button 
                                                        onClick={() => {
                                                            const validCats = ['Cement', 'Steel & TMT', 'Bricks & Blocks', 'Plumbing', 'Electricals', 'Paint & Finishes'];
                                                            const safeCat = validCats.includes(prod.category) ? prod.category : 'Cement';
                                                            setEditingProductId(prod.id);
                                                            setNewProduct({
                                                                title: prod.title,
                                                                brand: prod.brand,
                                                                category: safeCat,
                                                                priceCurrent: prod.priceCurrent,
                                                                priceOld: prod.priceOld || '',
                                                                unit: prod.unit,
                                                                originCity: prod.origin_city || 'National',
                                                                deliverySpeed: prod.delivery_speed || 'Standard (3-5 Days)',
                                                                file: null
                                                            });
                                                            setShowModal(true);
                                                        }}
                                                        style={{ background: 'white', color: '#0f172a', border: '1px solid #cbd5e1', padding: '0.4rem 1rem', borderRadius: '0.5rem', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
                                                    >
                                                        Edit
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Add Product Modal */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div style={{ background: 'white', width: '100%', maxWidth: '600px', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
                        <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{editingProductId ? 'Edit Material' : 'List New Material'}</h2>
                            <button onClick={() => { setShowModal(false); setEditingProductId(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', borderRadius: '50%' }}><X style={{ color: '#64748b' }} /></button>
                        </div>
                        <form onSubmit={handleAddProduct} style={{ padding: '2rem' }}>
                            <div className="seller-form-grid">
                                <div className="seller-form-col-2">
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Product Title</label>
                                    <input required value={newProduct.title} onChange={e => setNewProduct({...newProduct, title: e.target.value})} type="text" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600 }} placeholder="e.g. UltraTech Weather Plus Cement" />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Brand</label>
                                    <input required value={newProduct.brand} onChange={e => setNewProduct({...newProduct, brand: e.target.value})} type="text" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600 }} placeholder="e.g. UltraTech" />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Category</label>
                                    <select value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600, background: 'white' }}>
                                        <option>Cement</option>
                                        <option>Steel & TMT</option>
                                        <option>Bricks & Blocks</option>
                                        <option>Plumbing</option>
                                        <option>Electricals</option>
                                        <option>Paint & Finishes</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Current Price (₹)</label>
                                    <input required value={newProduct.priceCurrent} onChange={e => setNewProduct({...newProduct, priceCurrent: e.target.value})} type="number" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600 }} placeholder="450" />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Selling Unit</label>
                                    <input required value={newProduct.unit} onChange={e => setNewProduct({...newProduct, unit: e.target.value})} type="text" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600 }} placeholder="e.g. per bag (50kg)" />
                                </div>
                                <div className="seller-form-col-2">
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Shipping Origin (City)</label>
                                    <input required value={newProduct.originCity} onChange={e => setNewProduct({...newProduct, originCity: e.target.value})} type="text" style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600 }} placeholder="e.g. Hubli, Delhi, or National" />
                                </div>
                                <div className="seller-form-col-2">
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Delivery Speed Option</label>
                                    <select value={newProduct.deliverySpeed} onChange={e => setNewProduct({...newProduct, deliverySpeed: e.target.value})} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '1rem', fontWeight: 600, background: 'white' }}>
                                        <option value="Express (24h)">Express (24h)</option>
                                        <option value="Standard (3-5 Days)">Standard (3-5 Days)</option>
                                    </select>
                                </div>
                                <div className="seller-form-col-2">
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 800, marginBottom: '0.5rem', color: '#0f172a' }}>Product Default Image {editingProductId && <span style={{color: '#94a3b8', fontWeight: 500}}>(Leave empty to keep existing image)</span>}</label>
                                    <input required={!editingProductId} type="file" accept="image/*" onChange={handleFileUpload} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px dashed #cbd5e1', background: '#f8fafc', outline: 'none' }} />
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                                <button type="button" onClick={() => { setShowModal(false); setEditingProductId(null); }} style={{ flex: 1, padding: '1rem', borderRadius: '0.75rem', border: '1px solid #cbd5e1', background: 'white', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" disabled={uploading} style={{ flex: 2, padding: '1rem', borderRadius: '0.75rem', border: 'none', background: '#f97316', color: 'white', fontWeight: 800, cursor: uploading ? 'not-allowed' : 'pointer', opacity: uploading ? 0.7 : 1 }}>
                                    {uploading ? 'Processing...' : (editingProductId ? 'Save Changes' : 'Publish Material')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
