import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { 
  PUBLIC_ROUTES, 
  PROTECTED_ROUTES,
  ADMIN_ROUTES,
  ALL_AUTH_ROUTES 
} from '@/lib/config/routes';

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const fullPath = `${pathname}${search}`;

  console.log('🔍 [PROXY] Request path:', pathname, 'Query:', search);

  // if (request.headers.has('x-user-id') || request.headers.has('authorization')) {
  //   console.log('🔄 [PROXY] Already authenticated - BYPASS');
  //   return NextResponse.next();
  // }

  // Public Shopify OAuth routes
  if (PUBLIC_ROUTES.some((p) => pathname.startsWith(p))) {
    console.log('🚫 [PROXY] BYPASS for Shopify OAuth route:', pathname);
    return NextResponse.next();
  }

  // Next.js internal routes
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/_next/image/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname === '/_not-found' ||
    pathname.startsWith('/_not-found') ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|css|js|woff|woff2|ttf|eot)$/i.test(pathname)
  ) {
    console.log('📄 [PROXY] Next.js internal route - skipping');
    return NextResponse.next();
  }

  // Redirect /pages/* → /*
  if (pathname.startsWith('/pages/')) {
    const newPath = pathname.replace('/pages/', '/');
    console.log(`🔄 [PROXY] Redirecting ${pathname} to ${newPath}`);
    return NextResponse.redirect(new URL(newPath, request.url));
  }

  const contentType = request.headers.get('content-type');
  const isFormData = contentType?.includes('multipart/form-data');

  // FormData + AUTH special case
  if (isFormData && pathname.startsWith('/api/configuration/image-upload')) {
    console.log('📤 [PROXY] FormData + AUTH - processing auth headers only');
    
    const token = request.cookies.get('accessToken')?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Authentication required', error: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    try {
      const decoded = verifyToken(token);
      if (!decoded) {
        return NextResponse.json(
          { success: false, message: 'Invalid token', error: 'UNAUTHORIZED' },
          { status: 401 }
        );
      }

      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-user-id', decoded.userId);
      requestHeaders.set('x-user-role', decoded.role);
      requestHeaders.set('x-user-email', decoded.email);
      requestHeaders.set('authorization', `Bearer ${token}`);

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });

    } catch (error) {
      console.error('❌ FormData auth error:', error);
      return NextResponse.json(
        { success: false, message: 'Authentication error', error: 'AUTH_ERROR' },
        { status: 500 }
      );
    }
  }

  // Check public route
  const isPublicRoute = isRouteMatch(pathname, search, PUBLIC_ROUTES);
  if (isPublicRoute) {
    console.log('🌐 [PROXY] Public route - access granted');
    return NextResponse.next();
  }

  console.log('🔐 [PROXY] Non-public route - checking if protected');

  // Check protected route
  const isProtectedRoute = isRouteMatch(pathname, search, PROTECTED_ROUTES);
  if (!isProtectedRoute) {
    console.log('✅ [PROXY] Route is not protected - access granted');
    return NextResponse.next();
  }

  console.log('🔐 [PROXY] Protected route - authentication required');

  // Token verification
  const token = request.cookies.get('accessToken')?.value;
  if (!token) {
    console.log('❌ [PROXY] No token found');
    
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Authentication required', error: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }
    
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', fullPath);
    console.log(`🔀 [PROXY] Redirecting to login: ${loginUrl.toString()}`);
    return NextResponse.redirect(loginUrl);
  }

  try {
    console.log('🔑 [PROXY] Verifying token...');
    const decoded = verifyToken(token);
    
    if (!decoded) {
      console.log('❌ [PROXY] Invalid or expired token');
      
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { success: false, message: 'Invalid or expired token', error: 'UNAUTHORIZED' },
          { status: 401 }
        );
      }
      
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('error', 'invalid_token');
      return NextResponse.redirect(loginUrl);
    }

    // ✅ AFTER successful authentication
    console.log(`✅ [PROXY] User authenticated: ${decoded.email} (${decoded.role})`);

    // ✅ AUTHENTICATED USER - DIRECT FORWARD (NO RE-SEND)
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', decoded.userId);
    requestHeaders.set('x-user-role', decoded.role);
    requestHeaders.set('x-user-email', decoded.email);

    if (pathname.startsWith('/api/') && !requestHeaders.get('authorization')) {
      requestHeaders.set('authorization', `Bearer ${token}`);
    }

    // ✅ ADMIN CHECK
    const requiresAdmin = isRouteMatch(pathname, search, ADMIN_ROUTES);
    if (requiresAdmin && decoded.role !== 'ADMIN') {
      console.log(`⛔ [PROXY] Admin access required for ${pathname}`);
      return handleForbiddenAccess(request, pathname, 'Admin');
    }

    // ✅ DIRECT FORWARD with auth headers
    console.log(`➡️ [PROXY] Forwarding ${pathname} with auth headers`);
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

  } catch (error) {
    console.error('❌ [PROXY] Auth error:', error);
    
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Authentication error', error: 'AUTH_ERROR' },
        { status: 500 }
      );
    }
    
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('error', 'auth_error');
    return NextResponse.redirect(loginUrl);
  }
}

// ✅ Helper functions
function isRouteMatch(pathname: string, search: string, routes: string[]): boolean {
  return routes.some(route => {
    if (route.includes('?')) {
      const [routePath, routeQuery] = route.split('?');
      if (!isPathMatch(pathname, routePath)) return false;
      
      const urlParams = new URLSearchParams(search);
      const routeParams = new URLSearchParams(routeQuery);
      
      let allParamsMatch = true;
      routeParams.forEach((value, key) => {
        if (urlParams.get(key) !== value) {
          allParamsMatch = false;
        }
      });
      
      return allParamsMatch;
    } else {
      return isPathMatch(pathname, route);
    }
  });
}

function isPathMatch(requestPath: string, route: string): boolean {
  const normalizedRoute = route.replace(/\/+$/, '');
  const normalizedPath = requestPath.replace(/\/+$/, '');
  
  if (route.includes('[') && route.includes(']')) {
    const routeParts = normalizedRoute.split('/').filter(Boolean);
    const pathParts = normalizedPath.split('/').filter(Boolean);
    
    if (routeParts.length !== pathParts.length) return false;
    
    for (let i = 0; i < routeParts.length; i++) {
      if (routeParts[i].startsWith('[') && routeParts[i].endsWith(']')) {
        if (!pathParts[i] || pathParts[i].trim() === '') return false;
        continue;
      }
      if (routeParts[i] !== pathParts[i]) return false;
    }
    return true;
  }
  
  if (normalizedPath === normalizedRoute) return true;
  
  if (route.endsWith('/') || route.includes('/:path*')) {
    return normalizedPath.startsWith(normalizedRoute + '/') || 
           normalizedPath === normalizedRoute;
  }
  
  if (normalizedPath.startsWith(normalizedRoute + '/')) return true;
  
  return false;
}

function handleForbiddenAccess(request: NextRequest, pathname: string, requiredRole: string) {
  console.log(`⛔ [PROXY] Forbidden access to ${pathname} - requires ${requiredRole}`);
  
  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { 
        success: false,
        message: `Access denied. ${requiredRole} permission required.`,
        error: 'FORBIDDEN'
      },
      { status: 403 }
    );
  }
  
  const redirectUrl = new URL('/dashboard', request.url);
  redirectUrl.searchParams.set('error', 'forbidden');
  redirectUrl.searchParams.set('requiredRole', requiredRole.toLowerCase());
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/_next).*)',
  ],
};

// import { NextResponse } from 'next/server';
// import type { NextRequest } from 'next/server';
// import { verifyToken } from '@/lib/auth';
// import { 
//   PUBLIC_ROUTES, 
//   PROTECTED_ROUTES,
//   ADMIN_ROUTES,
//   ALL_AUTH_ROUTES 
// } from '@/lib/config/routes';

// export default function proxy(request: NextRequest) {
//   const { pathname, search } = request.nextUrl;
//   const fullPath = `${pathname}${search}`;

//   console.log('🔍 [PROXY] Request path:', pathname, 'Query:', search);

//   if (PUBLIC_ROUTES.some((p) => pathname.startsWith(p))) {
//     console.log('🚫 [PROXY] BYPASS for Shopify OAuth route:', pathname);
//     return NextResponse.next();
//   }

//   // ✅ CORREÇÃO: Ignorar rotas internas do Next.js
//   if (
//     pathname.startsWith('/_next/') ||
//     pathname.startsWith('/_next/static/') ||
//     pathname.startsWith('/_next/image/') ||
//     pathname.startsWith('/favicon.ico') ||
//     pathname === '/_not-found' ||
//     pathname.startsWith('/_not-found') ||
//     /\.(?:svg|png|jpg|jpeg|gif|webp|css|js|woff|woff2|ttf|eot)$/i.test(pathname)
//   ) {
//     console.log('📄 [PROXY] Next.js internal route - skipping');
//     return NextResponse.next();
//   }

//   // ✅ CORREÇÃO: Redirecionar /pages/* para /* se necessário
//   if (pathname.startsWith('/pages/')) {
//     const newPath = pathname.replace('/pages/', '/');
//     console.log(`🔄 [PROXY] Redirecting ${pathname} to ${newPath}`);
//     return NextResponse.redirect(new URL(newPath, request.url));
//   }

//   const contentType = request.headers.get('content-type');
//   const isFormData = contentType?.includes('multipart/form-data');

//   // ✅ FORM DATA + AUTENTICAÇÃO
//   if (isFormData && pathname.startsWith('/api/configuration/image-upload')) {
//     console.log('📤 [PROXY] FormData + AUTH - processing auth headers only');
    
//     // 🔐 VERIFICAÇÃO DE TOKEN
//     const token = request.cookies.get('accessToken')?.value;
//     if (!token) {
//       return NextResponse.json(
//         { success: false, message: 'Authentication required', error: 'UNAUTHORIZED' },
//         { status: 401 }
//       );
//     }

//     try {
//       const decoded = verifyToken(token);
//       if (!decoded) {
//         return NextResponse.json(
//           { success: false, message: 'Invalid token', error: 'UNAUTHORIZED' },
//           { status: 401 }
//         );
//       }

//       // ✅ Headers de auth
//       const requestHeaders = new Headers(request.headers);
//       requestHeaders.set('x-user-id', decoded.userId);
//       requestHeaders.set('x-user-role', decoded.role);
//       requestHeaders.set('x-user-email', decoded.email);
//       requestHeaders.set('authorization', `Bearer ${token}`);

//       return NextResponse.next({
//         request: {
//           headers: requestHeaders,
//         },
//       });

//     } catch (error) {
//       console.error('❌ FormData auth error:', error);
//       return NextResponse.json(
//         { success: false, message: 'Authentication error', error: 'AUTH_ERROR' },
//         { status: 500 }
//       );
//     }
//   }

//   // ✅ CORREÇÃO: Primeiro verificar se é rota pública
//   const isPublicRoute = isRouteMatch(pathname, search, PUBLIC_ROUTES);

//   if (isPublicRoute) {
//     console.log('🌐 [PROXY] Public route - access granted');
//     return NextResponse.next();
//   }

//   console.log('🔐 [PROXY] Non-public route - checking if protected');

//   // ✅ CORREÇÃO: Verificar se é rota protegida
//   const isProtectedRoute = isRouteMatch(pathname, search, PROTECTED_ROUTES);

//   if (!isProtectedRoute) {
//     console.log('✅ [PROXY] Route is not protected - access granted');
//     return NextResponse.next();
//   }

//   console.log('🔐 [PROXY] Protected route - authentication required');

//   // 🔐 VERIFICAÇÃO DE TOKEN
//   const token = request.cookies.get('accessToken')?.value;

//   if (!token) {
//     console.log('❌ [PROXY] No token found');
    
//     if (pathname.startsWith('/api/')) {
//       return NextResponse.json(
//         { 
//           success: false,
//           message: 'Authentication required',
//           error: 'UNAUTHORIZED'
//         },
//         { status: 401 }
//       );
//     }
    
//     const loginUrl = new URL('/login', request.url);
//     loginUrl.searchParams.set('redirect', fullPath);
//     console.log(`🔀 [PROXY] Redirecting to login: ${loginUrl.toString()}`);
//     return NextResponse.redirect(loginUrl);
//   }

//   try {
//     console.log('🔑 [PROXY] Verifying token...');
//     const decoded = verifyToken(token);
    
//     if (!decoded) {
//       console.log('❌ [PROXY] Invalid or expired token');
      
//       if (pathname.startsWith('/api/')) {
//         return NextResponse.json(
//           { 
//             success: false,
//             message: 'Invalid or expired token',
//             error: 'UNAUTHORIZED'
//           },
//           { status: 401 }
//         );
//       }
      
//       const loginUrl = new URL('/login', request.url);
//       loginUrl.searchParams.set('error', 'invalid_token');
//       return NextResponse.redirect(loginUrl);
//     }

//     console.log(`✅ [PROXY] User authenticated: ${decoded.email} (${decoded.role})`);

//     // ✅ USUÁRIO AUTENTICADO
//     const requestHeaders = new Headers(request.headers);
//     requestHeaders.set('x-user-id', decoded.userId);
//     requestHeaders.set('x-user-role', decoded.role);
//     requestHeaders.set('x-user-email', decoded.email);

//     if (pathname.startsWith('/api/') && !requestHeaders.get('authorization')) {
//       requestHeaders.set('authorization', `Bearer ${token}`);
//     }

//     // Verificar permissões baseadas em ROLE
//     const requiresAdmin = isRouteMatch(pathname, search, ADMIN_ROUTES);
    
//     if (requiresAdmin && decoded.role !== 'ADMIN') {
//       console.log(`⛔ [PROXY] Admin access required for ${pathname}`);
//       return handleForbiddenAccess(request, pathname, 'Administrador');
//     }

//     console.log(`➡️ [PROXY] Forwarding request to ${pathname} with auth headers`);
//     return NextResponse.next({
//       request: {
//         headers: requestHeaders,
//       },
//     });

//   } catch (error) {
//     console.error('❌ [PROXY] Auth error:', error);
    
//     if (pathname.startsWith('/api/')) {
//       return NextResponse.json(
//         { 
//           success: false,
//           message: 'Authentication error',
//           error: 'AUTH_ERROR'
//         },
//         { status: 500 }
//       );
//     }
    
//     const loginUrl = new URL('/login', request.url);
//     loginUrl.searchParams.set('error', 'auth_error');
//     return NextResponse.redirect(loginUrl);
//   }
// }

// // ✅ CORREÇÃO: Função unificada para verificar rotas
// function isRouteMatch(pathname: string, search: string, routes: string[]): boolean {
//   return routes.some(route => {
//     if (route.includes('?')) {
//       const [routePath, routeQuery] = route.split('?');
      
//       // Primeiro verificar o path
//       if (!isPathMatch(pathname, routePath)) return false;
      
//       // Verificar query params
//       const urlParams = new URLSearchParams(search);
//       const routeParams = new URLSearchParams(routeQuery);
      
//       let allParamsMatch = true;
//       routeParams.forEach((value, key) => {
//         if (urlParams.get(key) !== value) {
//           allParamsMatch = false;
//         }
//       });
      
//       return allParamsMatch;
//     } else {
//       return isPathMatch(pathname, route);
//     }
//   });
// }

// // ✅ CORREÇÃO: Função auxiliar para match de paths
// function isPathMatch(requestPath: string, route: string): boolean {
//   const normalizedRoute = route.replace(/\/+$/, '');
//   const normalizedPath = requestPath.replace(/\/+$/, '');
  
//   // Se a rota tem parâmetros dinâmicos [param]
//   if (route.includes('[') && route.includes(']')) {
//     const routeParts = normalizedRoute.split('/').filter(Boolean);
//     const pathParts = normalizedPath.split('/').filter(Boolean);
    
//     if (routeParts.length !== pathParts.length) return false;
    
//     for (let i = 0; i < routeParts.length; i++) {
//       // Se é um parâmetro dinâmico
//       if (routeParts[i].startsWith('[') && routeParts[i].endsWith(']')) {
//         // Aceita qualquer valor não vazio
//         if (!pathParts[i] || pathParts[i].trim() === '') return false;
//         continue;
//       }
//       // Match exato para partes estáticas
//       if (routeParts[i] !== pathParts[i]) return false;
//     }
//     return true;
//   }
  
//   // Match exato
//   if (normalizedPath === normalizedRoute) return true;
  
//   // Se a rota termina com /* ou permite sub-rotas
//   if (route.endsWith('/') || route.includes('/:path*')) {
//     return normalizedPath.startsWith(normalizedRoute + '/') || 
//            normalizedPath === normalizedRoute;
//   }
  
//   // Prefixo (para rotas como /api que não terminam com /)
//   if (normalizedPath.startsWith(normalizedRoute + '/')) return true;
  
//   return false;
// }

// function handleForbiddenAccess(request: NextRequest, pathname: string, requiredRole: string) {
//   console.log(`⛔ [PROXY] Forbidden access to ${pathname} - requires ${requiredRole}`);
  
//   if (pathname.startsWith('/api/')) {
//     return NextResponse.json(
//       { 
//         success: false,
//         message: `Acesso negado. Permissão de ${requiredRole} necessária.`,
//         error: 'FORBIDDEN'
//       },
//       { status: 403 }
//     );
//   }
  
//   const redirectUrl = new URL('/dashboard', request.url);
//   redirectUrl.searchParams.set('error', 'forbidden');
//   redirectUrl.searchParams.set('requiredRole', requiredRole.toLowerCase());
//   return NextResponse.redirect(redirectUrl);
// }

// export const config = {
//   matcher: [
//     // ✅ CORREÇÃO: Matcher mais específico
//     '/((?!_next/static|_next/image|favicon.ico|api/_next).*)',
//   ],
// };
