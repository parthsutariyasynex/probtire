'use client';

import React, { ReactNode, useEffect, useState, useRef } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch } from 'react-redux';
import Navbar from './Navbar';
import Footer from './Footer';
import ScrollToTop from './ScrollToTop';
import { stripLocaleFromPath, useLocale, useStoreCode } from '@/lib/i18n/client';
import { handleGlobalLogout } from '@/lib/auth/utils';
import { installAuthFetchGuard, setSessionActive } from '@/lib/auth/session-guard';
import { clearAuthTokenCache } from '@/lib/api/api-client';
import { RouteAwareContent } from '@/components/skeletons';
import { LoadingOverlayProvider } from '@/contexts/LoadingOverlayContext';

interface ProtectedLayoutProps {
  children: ReactNode;
}

export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  // Magento store code of the URL (/roya_en/…) — login/logout stay on this website.
  const store = useStoreCode();
  const dispatch = useDispatch();
  // One-shot guard so the unauthenticated→login redirect fires at most once per mount
  // (prevents a hard-reload ping-pong if useSession briefly flaps).
  const redirectedRef = useRef(false);

  const isAuthenticated = status === 'authenticated';

  // Track if user was ever authenticated in this session.
  // Prevents clearing localStorage during the initial "loading" → "unauthenticated" flash
  // that happens before NextAuth reads the JWT cookie.
  const [wasAuthenticated, setWasAuthenticated] = useState(false);

  // Strip locale prefix for route matching
  const pathnameWithoutLocale = stripLocaleFromPath(pathname, store);
  const publicPages = ['/login', '/btaccount', '/forgot-password', '/customer/account/login', '/customer/account/forgotpassword', '/customer/account/logout', '/about', '/catalogue', '/locations', '/guides', '/contact', '/cms/', '/privacy-policy', '/return-exchange-policy', '/terms-conditions'];
  // The login page is served at "/" (middleware rewrite → /login): the browser address is just "/".
  const atLoginRoot = pathnameWithoutLocale === '/';
  const isPublicPage = atLoginRoot || publicPages.some(p => pathnameWithoutLocale.startsWith(p));

  // Login page of this website, returning to the current page afterwards (like Magento).
  const loginUrlForCurrentPage = () => {
    const back = `${window.location.pathname}${window.location.search}`;
    return `${window.location.origin}/${store}/customer/account/login?callbackUrl=${encodeURIComponent(back)}`;
  };

  // Magento rejected the customer token (expired / revoked / invalid) on any API call:
  // clear the session and open the Login page — never show an API error for it.
  // Installed during render (not in an effect) so it is active before any child fetches.
  if (typeof window !== 'undefined') {
    setSessionActive(
      isAuthenticated && !!(session as any)?.accessToken && (session as any)?.error !== 'MagentoTokenExpired',
      status === 'unauthenticated' && isPublicPage,
    );
    installAuthFetchGuard(() => {
      dispatch({ type: 'LOGOUT' });
      clearAuthTokenCache();
      handleGlobalLogout(loginUrlForCurrentPage());
    });
  }

  // Sync NextAuth session with Redux & LocalStorage
  useEffect(() => {
    if (status === 'authenticated') {
      setWasAuthenticated(true);

      // Check if Magento token has expired (set by auth-options.ts JWT callback)
      if ((session as any)?.error === 'MagentoTokenExpired') {
        console.warn('[ProtectedLayout] MagentoTokenExpired detected — calling handleGlobalLogout. path:', pathname);
        handleGlobalLogout(loginUrlForCurrentPage());
        return;
      }

      if ((session as any)?.accessToken) {
        const token = (session as any).accessToken;
        dispatch({ type: 'LOGIN_SUCCESS', payload: token });
        if (typeof window !== 'undefined') {
          localStorage.setItem('token', token);
        }
      }
    } else if (status === 'unauthenticated') {
      // Clear token for unauthenticated users on protected pages
      if (!isPublicPage) {
        dispatch({ type: 'LOGOUT' });
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
        }
      }
    }
  }, [session, status, dispatch, isPublicPage, wasAuthenticated]);

  const hideFooter = atLoginRoot || ['/login', '/btaccount', '/forgot-password', '/customer/account/login', '/customer/account/forgotpassword', '/customer/account/logout'].some(p => pathnameWithoutLocale.startsWith(p));
  // The login page is a standalone screen (own logo, language link and footer).
  const hideNavbar = atLoginRoot || ['/login', '/btaccount', '/customer/account/login', '/customer/account/logout'].some(p => pathnameWithoutLocale.startsWith(p));
  const isLoading = status === 'loading';

  // Redirect unauthenticated users to login on protected pages.
  // Only acts on a DEFINITIVE 'unauthenticated' status (never 'loading'), uses a soft
  // client navigation (router.replace, not a full reload that resets useSession), and a
  // one-shot ref guard — so it can't spin in a reload loop.
  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated' && !isPublicPage && !redirectedRef.current) {
      redirectedRef.current = true;
      // Use the real browser URL — not usePathname() which returns the middleware-rewritten
      // path (e.g. /products) instead of the original SEO URL (e.g. /en/all-tyres/car-tyres.html).
      const browserUrl = `${window.location.pathname}${window.location.search}`;
      console.warn('[ProtectedLayout] unauthenticated on protected page — redirecting to login. path:', browserUrl);
      localStorage.removeItem('token');
      const loginUrl = `/${store}/customer/account/login?callbackUrl=${encodeURIComponent(browserUrl)}`;
      router.replace(loginUrl);
    }
    // Reset the guard once the user is authenticated again (e.g. after login).
    if (status === 'authenticated') redirectedRef.current = false;
  }, [status, isPublicPage, store, pathname, router]);

  // Show route-matched skeleton while auth is resolving. Always use the same DOM
  // structure (no early return) so Navbar never remounts — eliminates the two-phase
  // skeleton flicker where navbar-skeleton → real-navbar caused a visible jump.
  const showContent = isPublicPage || status === 'authenticated';

  return (
    <LoadingOverlayProvider>
      <div className="flex flex-col min-h-screen bg-white">
        {!hideNavbar && <Navbar />}

        <main className="flex-1 flex flex-col w-full relative">
          <div className="flex-1 flex flex-col w-full min-h-0">
            {showContent ? children : <RouteAwareContent />}
          </div>

          {!hideFooter && <Footer />}
        </main>

        <ScrollToTop />
      </div>
    </LoadingOverlayProvider>
  );
}
