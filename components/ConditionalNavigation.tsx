"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navigation from "./Navigation";
import { useAuth } from "@/hooks/useAuth";

export default function ConditionalNavigation() {
  const pathname = usePathname();

  // Admin pages render their own layout. Return before mounting the hooks below,
  // which live in a separate component so they are always called in the same order.
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return <StorefrontNavigation pathname={pathname} />;
}

function StorefrontNavigation({ pathname }: { pathname: string | null }) {
  const { user, isAdmin, loading } = useAuth();
  
  // Hide navigation on auth pages
  const hideNavbar = pathname?.startsWith('/sign-in') || 
                     pathname?.startsWith('/sign-up') ||
                     pathname?.startsWith('/forgot-password') ||
                     pathname?.startsWith('/reset-password');

  // STRICT: If admin tries to access user pages (NOT admin pages), redirect immediately
  useEffect(() => {
    // Double check we're not on admin pages (defensive programming)
    if (pathname?.startsWith('/admin')) {
      return;
    }
    
    // Only redirect if NOT on admin pages and NOT on API routes
    if (!loading && user && isAdmin && !pathname?.startsWith('/api')) {
      window.location.href = "/admin/dashboard";
    }
  }, [user, isAdmin, loading, pathname]);

  if (hideNavbar) {
    return null;
  }

  // Don't show navigation if admin (should redirect anyway)
  if (user && isAdmin) {
    return null;
  }

  return <Navigation />;
}

