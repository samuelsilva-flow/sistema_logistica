import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios'; // Usando axios para requisições

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Função para buscar o usuário logado (usando o token do cookie)
  const fetchUser = async () => {
    try {
      // Endpoint que valida o token no cookie e retorna os dados do usuário
      const response = await axios.get<User>('/api/auth/me'); 
      setUser(response.data);
    } catch (error) {
      setUser(null); // Limpa o usuário se o token for inválido/expirado
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const login = async (credentials: any) => {
    // Implementação da chamada para /api/auth/login
    // O backend deve retornar um token OU configurar um cookie HttpOnly
    // Após sucesso: chamar fetchUser() ou setUser(dadosDoUsuario)
  };

  const logout = async () => {
    // Implementação da chamada para /api/auth/logout (para limpar o cookie)
    await axios.post('/api/auth/logout'); 
    setUser(null);
    router.push('/login');
  };

  return { user, loading, login, logout, isAuthenticated: !!user };
};
