"use client";

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import Link from 'next/link';
import { useCart } from '../context/CartContext';
import { Building2, ArrowLeft, ShoppingCart, Star, ShieldCheck, Search } from 'lucide-react';

function ProductCatalog() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { addToCart, cartDrawerOpen, setCartDrawerOpen, totalItems } = useCart();
    
    // Extract query parameters pushed by the Homepage routing
    const categoryQuery = searchParams.get('category');
    const searchQuery = searchParams.get('search');
    
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        async function fetchProducts() {
            setLoading(true);
            setFailed(false);
            try {
                let query = supabase.from('products').select('*');
                
                if (categoryQuery) query = query.ilike('category', `%${categoryQuery}%`);
                if (searchQuery) query = query.ilike('title', `%${searchQuery}%`);
                
                const { data, error } = await query.order('created_at', { ascending: false });
                
                if (error) throw error;
                setProducts(data || []);
            } catch (err) {
                console.error('Could not load products:', err);
                setProducts([]);
                setFailed(true);
            } finally {
                setLoading(false);
            }
        }

        fetchProducts();
    }, [categoryQuery, searchQuery]);

    const pageTitle = categoryQuery 
        ? `${categoryQuery} Materials` 
        : searchQuery 
            ? `Search Results for "${searchQuery}"` 
            : "All Products";

    return (
        <div style={{minHeight: '100vh', backgroundColor: 'var(--slate-50)'}}>
            
            {/* Minimal Header */}
            <header style={{backgroundColor: 'var(--slate-900)', color: 'white', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '2rem'}}>
                    <Link href="/" style={{display: 'flex', alignItems: 'center', cursor: 'pointer', flexShrink: 0, textDecoration: 'none', color: 'white'}}>
                        <Building2 style={{color: '#f97316', width: 28, height: 28, marginRight: '8px'}} />
                        <span style={{fontSize: '20px', fontWeight: 800, letterSpacing: '-0.5px'}}>BuildBazaar</span>
                    </Link>
                    <Link href="/" style={{display: 'flex', alignItems: 'center', color: 'var(--slate-300)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600}}>
                        <ArrowLeft style={{width: 16, height: 16, marginRight: 4}} /> Home
                    </Link>
                </div>
                
                <div onClick={() => router.push('/checkout')} style={{display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '5px', backgroundColor: 'var(--primary-orange)', borderRadius: '24px', paddingLeft: '16px', paddingRight: '16px'}}>
                    <ShoppingCart style={{width: 20, height: 20, color: 'white', marginRight: '8px'}} />
                    <span style={{color: 'white', fontWeight: 700, fontSize: '14px'}}>Cart ({totalItems})</span>
                </div>
            </header>

            <main className="container" style={{padding: '3rem 20px'}}>
                
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem', borderBottom: '2px solid var(--slate-200)', paddingBottom: '1rem'}}>
                    <div>
                        <h1 style={{fontSize: '2rem', color: 'var(--slate-900)', marginBottom: '0.5rem'}}>{pageTitle}</h1>
                        <p style={{color: 'var(--slate-500)', fontWeight: 500}}>{loading || failed ? '' : `${products.length} ${products.length === 1 ? 'product' : 'products'}`}</p>
                    </div>
                </div>

                {loading ? (
                    <div style={{textAlign: 'center', padding: '4rem', color: 'var(--slate-500)'}}>Loading Catalog...</div>
                ) : products.length === 0 ? (
                    <div style={{textAlign: 'center', padding: '4rem', backgroundColor: 'white', borderRadius: '1rem', border: '1px dashed var(--slate-300)'}}>
                        <Search style={{width: 48, height: 48, color: 'var(--slate-300)', margin: '0 auto 1rem auto'}} />
                        <h3 style={{fontSize: '1.5rem', color: 'var(--slate-700)', marginBottom: '0.5rem'}}>{failed ? 'Could not load products' : 'No materials found'}</h3>
                        <p style={{color: 'var(--slate-500)'}}>{failed ? 'Please check your internet and open this page again.' : 'Try another word or category, or WhatsApp us what you need: +91 88678 55362.'}</p>
                        <Link href="/" style={{display: 'inline-block', marginTop: '1.5rem', padding: '0.75rem 1.5rem', backgroundColor: 'var(--slate-900)', color: 'white', borderRadius: '0.5rem', textDecoration: 'none', fontWeight: 600}}>Back to Home</Link>
                    </div>
                ) : (
                    <div className="grid products-grid" style={{gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem'}}>
                        {products.map(prod => (
                            <div className="product-card" key={prod.id} style={{backgroundColor: 'white', borderRadius: '1rem', padding: '1.5rem', border: '1px solid var(--slate-200)', position: 'relative', display: 'flex', flexDirection: 'column', height: '100%'}}>
                                
                                <div className="card-header" style={{display: 'flex', justifyContent: 'space-between', marginBottom: '1rem'}}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <span style={{fontSize: '0.75rem', fontWeight: 700, color: 'var(--green)', display: 'flex', alignItems: 'center', backgroundColor: '#f0fdf4', padding: '2px 8px', borderRadius: '12px', width: 'fit-content'}}>
                                            Local dealer
                                        </span>
                                        <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', backgroundColor: prod.origin_city === 'National' ? '#f1f5f9' : '#fff7ed', color: prod.origin_city === 'National' ? '#64748b' : '#f97316', padding: '0.2rem 0.5rem', borderRadius: '4px', width: 'fit-content' }}>
                                            {(prod.origin_city === 'National' || !prod.origin_city) ? 'Hubballi-Dharwad' : `From ${prod.origin_city}`}
                                        </span>
                                    </div>
                                    {false && prod.tag && (
                                        <span style={{
                                            fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px',
                                            backgroundColor: prod.tag === 'Best Seller' ? '#fff7ed' : '#f0fdf4',
                                            color: prod.tag === 'Best Seller' ? '#ea580c' : '#16a34a'
                                        }}>{prod.tag}</span>
                                    )}
                                </div>
                                
                                <Link href={`/products/${prod.id}`} style={{textDecoration: 'none', color: 'inherit'}}>
                                    {/* New Product Image Container */}
                                    <div style={{padding: '1rem', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '160px', backgroundColor: '#f9fafb', borderRadius: '0.75rem', marginBottom: '1rem', overflow: 'hidden'}}>
                                        {prod.images && prod.images[0] ? (
                                            <img 
                                                src={prod.images[0]} 
                                                alt={prod.title} 
                                                style={{maxWidth: '100%', maxHeight: '140px', objectFit: 'contain', transition: 'transform 0.3s'}}
                                                className="hover:scale-105"
                                            />
                                        ) : (
                                            <Building2 style={{width: 48, height: 48, color: 'var(--slate-200)'}} />
                                        )}
                                    </div>
                                    
                                    <h3 style={{fontSize: '1.125rem', marginBottom: '0.5rem', lineHeight: '1.4', flex: 1, cursor: 'pointer', fontWeight: 800, height: '2.4em', overflow: 'hidden'}} className="hover:text-orange-600">
                                        {prod.title}
                                    </h3>
                                </Link>
                                
                                <div style={{display: 'none', alignItems: 'center', gap: '4px', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--slate-500)'}}>
                                    <Star style={{width: 16, height: 16, fill: '#eab308', color: '#eab308'}} />
                                    <span><strong style={{color: 'var(--slate-900)'}}>{prod.rating}</strong> ({prod.reviews} reviews)</span>
                                </div>
                                
                                <div style={{marginTop: 'auto', borderTop: '1px solid var(--slate-100)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
                                    <div>
                                        <div style={{fontSize: '1.25rem', fontWeight: 800, color: 'var(--slate-900)', display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                                            ₹{prod.priceCurrent.toLocaleString('en-IN')}
                                            {false && prod.priceOld && <span style={{fontSize: '0.875rem', fontWeight: 500, color: 'var(--slate-400)', textDecoration: 'line-through'}}>₹{prod.priceOld.toLocaleString('en-IN')}</span>}
                                        </div>
                                        <div style={{fontSize: '0.75rem', color: 'var(--slate-500)', marginTop: '2px'}}>{prod.unit}</div>
                                    </div>
                                    <button 
                                        onClick={() => addToCart(prod)}
                                        style={{backgroundColor: 'var(--slate-100)', color: 'var(--primary-orange)', border: 'none', padding: '0.5rem', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center'}}
                                    >
                                        <ShoppingCart style={{width: 20, height: 20}} />
                                    </button>
                                </div>
                                
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

// NextJS Requires standard clientside rendering of searchParams to be wrapped in Suspense boundaries
export default function ProductsPage() {
    return (
        <Suspense fallback={<div style={{height:'100vh', display:'flex', alignItems:'center', justifyContent:'center'}}>Loading Catalog Routing...</div>}>
            <ProductCatalog />
        </Suspense>
    );
}
