import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { 
  PUBLIC_ROUTES, 
  ADMIN_ROUTES, 
  ALL_AUTH_ROUTES 
} from "@/lib/config/routes";

// CORS headers function
function withCORSHeaders(response: NextResponse): NextResponse {
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return response;
}

export function withAuth(handler: Function) {
  return async (req: NextRequest, ...args: any[]) => {
    const accessToken = req.headers
      .get("Authorization")
      ?.replace("Bearer ", "");
    const pathname = req.nextUrl.pathname;

    // Handle OPTIONS preflight requests
    if (req.method === 'OPTIONS') {
      return withCORSHeaders(new NextResponse(null, { status: 200 }));
    }

    // Check if route is public
    const isPublicRoute = PUBLIC_ROUTES.some(route => {
      if (route.includes('[code]')) {
        // Handle dynamic routes like /tracking/[code]
        const baseRoute = route.replace('/[code]', '');
        return pathname.startsWith(baseRoute) && pathname.split('/').length === 3;
      }
      return pathname.startsWith(route);
    });

    if (isPublicRoute) {
      return handler(req, ...args);
    }

    if (!accessToken) {
      // Return JSON response instead of redirect for API routes
      if (pathname.startsWith('/api/')) {
        const response = NextResponse.json(
          { message: "Unauthorized - No token provided" },
          { status: 401 }
        );
        return withCORSHeaders(response);
      }
      // Only redirect for page routes
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const decoded = verifyToken(accessToken);

    if (!decoded) {
      // Invalid or expired token - return JSON for API routes
      if (pathname.startsWith('/api/')) {
        const response = NextResponse.json(
          { message: "Unauthorized - Invalid token" },
          { status: 401 }
        );
        return withCORSHeaders(response);
      }
      // Only redirect for page routes
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const { role } = decoded;

    // Authorization Logic (RBAC)
    if (
      ADMIN_ROUTES.some((route) => pathname.startsWith(route)) &&
      role !== "ADMIN"
    ) {
      const response = NextResponse.json(
        { message: "Unauthorized access. (ADMIN Required)" },
        { status: 403 }
      );
      return withCORSHeaders(response);
    }

    if (ALL_AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
      // If it's a logged-in user route, allow
      const result = await handler(req, decoded, ...args);
      
      // Add CORS headers to the handler's response
      if (result instanceof NextResponse) {
        return withCORSHeaders(result);
      }
      return result;
    }

    // Executes the original handler function
    const result = await handler(req, decoded, ...args);
    
    // Add CORS headers to the handler's response
    if (result instanceof NextResponse) {
      return withCORSHeaders(result);
    }
    return result;
  };
}
