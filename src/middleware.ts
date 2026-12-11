import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { isClerkConfigured } from "@/lib/clerk-config";

/**
 * Public routes that do NOT require authentication.
 * Every other route is protected and will redirect
 * unauthenticated visitors back to the landing page ("/").
 */
const isPublicRoute = createRouteMatcher([
  "/", // Landing page
  "/sign-in(.*)", // Clerk sign-in (modal fallback)
  "/sign-up(.*)", // Clerk sign-up (modal fallback)
]);

/**
 * `clerkMiddleware` throws when keys are missing or are placeholders, which
 * would take down every route. In that case we let requests through and the
 * client-side `AuthGuard` renders its "setup required" screen instead.
 * The server additionally needs the secret key.
 */
const isClerkEnforced = isClerkConfigured && Boolean(process.env.CLERK_SECRET_KEY);

const authMiddleware = clerkMiddleware(async (auth, request) => {
  if (isPublicRoute(request)) return;

  const { userId } = await auth();
  if (!userId) {
    // Redirect unauthenticated users to the landing page and preserve the
    // intended destination (path + query) so the landing CTAs can return there.
    const landingUrl = new URL("/", request.url);
    landingUrl.searchParams.set(
      "redirect_url",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(landingUrl);
  }
});

export default isClerkEnforced
  ? authMiddleware
  : (_request: NextRequest) => NextResponse.next();

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, sitemap.xml, robots.txt
     * - Public assets with extensions (images, fonts, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|otf)).*)",
  ],
};
