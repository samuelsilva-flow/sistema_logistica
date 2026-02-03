import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import { User } from "@prisma/client";
import { NextRequest } from "next/server";

// Environment variables for JWT and bcrypt
const JWT_SECRET = process.env.JWT_SECRET || 'your-fallback-secret-key-change-in-production';
const ACCESS_TOKEN_EXPIRY = "1h";
const REFRESH_TOKEN_EXPIRY = "7d";
const SALT_ROUNDS = 12; // Aumentado para maior segurança

// --- INTERFACES ---
export interface JwtPayload {
  userId: string;
  role: "ADMIN" | "USER"; // Atualizado para USER (do schema)
  name: string;
  email: string;
}

export interface DecodedToken {
  userId: string;
  role: string;
  email: string;
  iat?: number;
  exp?: number;
}

// --- PASSWORD FUNCTIONS ---
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Alias para compatibilidade
export const verifyPassword = comparePassword;

// --- JWT FUNCTIONS (Sistema Antigo - Mantido para compatibilidade) ---
export function generateAuthTokens(user: User): {
  accessToken: string;
  refreshToken: string;
} {
  const payload: JwtPayload = {
    userId: user.id,
    role: user.role as "ADMIN" | "USER",
    name: user.name || '',
    email: user.email,
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
  });

  const refreshToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY,
  });

  return { accessToken, refreshToken };
}

/** Verifies and decodes a JWT token. */
export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

/** Reads the token from the 'Authorization' header (For API routes). */
export function verifyTokenFromRequest(
  request: NextRequest
): JwtPayload | null {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.split(" ")[1];

  if (!token) {
    return null;
  }

  return verifyToken(token);
}

// --- NOVAS FUNÇÕES (Sistema Novo) ---

/**
 * Gera token JWT para o novo sistema (24h de validade)
 */
export function generateToken(payload: Omit<DecodedToken, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { 
    expiresIn: '24h',
    issuer: 'logistica-app',
    audience: 'logistica-users'
  });
}

/**
 * Verifica token de forma mais permissiva (compatível com ambos sistemas)
 */
export function verifyTokenUniversal(token: string): DecodedToken | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Compatibilidade com ambos os formatos
    if (typeof decoded === 'object' && decoded !== null) {
      const anyDecoded = decoded as any;
      
      return {
        userId: anyDecoded.userId || anyDecoded.sub,
        role: anyDecoded.role || 'USER',
        email: anyDecoded.email || '',
        iat: anyDecoded.iat,
        exp: anyDecoded.exp
      };
    }
    
    return null;
  } catch (error) {
    console.error('Universal token verification error:', error);
    return null;
  }
}

/**
 * Extrai token de múltiplas fontes (headers, cookies, etc.)
 */
export function extractTokenFromRequest(request: NextRequest): string | null {
  // 1. Header Authorization
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  // 2. Cookie (para o novo sistema)
  const tokenCookie = request.cookies.get('accessToken')?.value;
  if (tokenCookie) {
    return tokenCookie;
  }
  
  // 3. Header customizado
  const customHeader = request.headers.get('x-auth-token');
  if (customHeader) {
    return customHeader;
  }
  
  // 4. Query parameter (apenas para desenvolvimento)
  if (process.env.NODE_ENV === 'development') {
    const url = new URL(request.url);
    const queryToken = url.searchParams.get('accessToken');
    if (queryToken) return queryToken;
  }
  
  return null;
}

/**
 * Verifica se o usuário tem role de admin
 */
export function isAdmin(decoded: DecodedToken | JwtPayload | null): boolean {
  return decoded?.role === 'ADMIN';
}

/**
 * Verifica se o usuário tem permissão para acessar um recurso
 */
export function hasPermission(
  decoded: DecodedToken | JwtPayload | null, 
  requiredRole: string[] = ['ADMIN']
): boolean {
  if (!decoded) return false;
  return requiredRole.includes(decoded.role);
}

/**
 * Cria resposta de erro padronizada
 */
export function createAuthErrorResponse(message: string, errorCode: string = 'UNAUTHORIZED') {
  return new Response(
    JSON.stringify({ 
      message, 
      error: errorCode,
      timestamp: new Date().toISOString()
    }),
    { 
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    }
  );
}

// --- VALIDAÇÃO DE CONFIGURAÇÃO ---
export function validateAuthConfig(): boolean {
  if (!JWT_SECRET || JWT_SECRET === 'your-fallback-secret-key-change-in-production') {
    console.warn('⚠️  JWT_SECRET não configurado. Usando valor padrão (INSEGURO para produção).');
    return false;
  }
  
  if (JWT_SECRET.length < 32) {
    console.warn('⚠️  JWT_SECRET muito curto. Recomendado: pelo menos 32 caracteres.');
    return false;
  }
  
  return true;
}

// Validar configuração ao carregar o módulo
validateAuthConfig();
