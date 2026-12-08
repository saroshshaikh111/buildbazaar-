import './globals.css';
import Script from 'next/script';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import CartDrawer from './components/CartDrawer';
import MobileNav from './components/MobileNav';

export const metadata = {
  title: 'BuildBazaar — Construction Materials Marketplace',
  description: "Building materials from Hubballi-Dharwad's dealers, in one place.",
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="BuildBazaar" />
        
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        {/* Vercel Web Analytics: visit counts, no cookies. Must be switched on in the Vercel dashboard. */}
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
        <AuthProvider>
            <CartProvider>
                {children}
                <CartDrawer />
                <MobileNav />
            </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
