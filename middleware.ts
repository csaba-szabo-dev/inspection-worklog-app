import { NextResponse, type NextRequest } from "next/server";

import { verifyAuthToken } from "@/lib/security/jwt";
import { securityHeaders } from "@/lib/security/headers";

const PAGE_PROTECTED_PATHS = ["/dashboard", "/forms/new"];
const AUTH_PAGES = ["/login", "/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isFormEditPage = /^\/forms\/[^/]+$/.test(pathname);
  const shouldProtectPage = PAGE_PROTECTED_PATHS.some((path) => pathname.startsWith(path)) || isFormEditPage;

  const rewriteTarget = getApiAliasTarget(request);

  const token = request.cookies.get("inspection_session")?.value;
  let isAuthenticated = false;

  if (token) {
    try {
      await verifyAuthToken(token);
      isAuthenticated = true;
    } catch {
      isAuthenticated = false;
    }
  }

  if (shouldProtectPage && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return withSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  if (AUTH_PAGES.some((path) => pathname.startsWith(path)) && isAuthenticated) {
    return withSecurityHeaders(NextResponse.redirect(new URL("/dashboard", request.url)));
  }

  if (rewriteTarget) {
    return withSecurityHeaders(NextResponse.rewrite(new URL(rewriteTarget, request.url)));
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};

function withSecurityHeaders(response: NextResponse) {
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

function getApiAliasTarget(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { method } = request;

  if (method === "POST" && pathname === "/auth/register") {
    return "/api/auth/register";
  }

  if (method === "POST" && pathname === "/auth/login") {
    return "/api/auth/login";
  }

  if (method === "POST" && pathname === "/auth/resend-verification") {
    return "/api/auth/resend-verification";
  }

  if (method === "POST" && pathname === "/auth/logout") {
    return "/api/auth/logout";
  }

  if (method === "GET" && pathname === "/auth/verify-email") {
    return "/api/auth/verify-email";
  }

  if (pathname === "/forms" && (method === "GET" || method === "POST")) {
    return "/api/forms";
  }

  if (method === "PUT" && /^\/forms\/[^/]+$/.test(pathname)) {
    return `/api${pathname}`;
  }

  if (method === "GET" && /^\/forms\/[^/]+\/download$/.test(pathname)) {
    return `/api${pathname}`;
  }

  return null;
}
