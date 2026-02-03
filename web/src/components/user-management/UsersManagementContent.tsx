"use client";

import { useEffect, useState } from "react";

interface ContentProps {
  hidden: boolean;
  userLanguage?: "PORTUGUESE" | "ENGLISH";
}

interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  success: boolean;
  users?: User[];
  message?: string;
  error?: string;
}

export function UsersManagementContent({
  hidden,
  userLanguage = "ENGLISH",
}: ContentProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isLoadingStore, setIsLoadingStore] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [totalActive, setTotalActive] = useState(0);
  const [totalInactive, setTotalInactive] = useState(0);

  // Traduções
  const translations = {
    PORTUGUESE: {
      title: "Gerenciamento de Usuários",
      subtitle: "Gerencie usuários e seus status na aplicação",
      searchPlaceholder: "Buscar usuários por nome ou email...",
      loadingUsers: "Carregando usuários...",
      authenticationError:
        "Autenticação necessária. Por favor, faça login novamente.",
      failedToLoad: "Falha ao carregar usuários",
      errorUpdating: "Erro ao atualizar status do usuário",
      total: "Total",
      active: "Ativos",
      inactive: "Inativos",
      name: "Nome",
      email: "Email",
      phone: "Telefone",
      role: "Função",
      status: "Status",
      created: "Criado em",
      action: "Ação",
      admin: "Administrador",
      user: "Usuário",
      activeStatus: "Ativo",
      inactiveStatus: "Inativo",
      activate: "Ativar",
      deactivate: "Desativar",
      updating: "Atualizando...",
      noUsersFound: 'Nenhum usuário encontrado para "{term}"',
      allUsers: "Todos os usuários",
      noUsers: "Nenhum usuário cadastrado",
      noUsersMessage:
        "Os usuários aparecerão aqui assim que forem cadastrados.",
      loading: "Carregando...",
      error: "Erro",
      success: "Sucesso",
      updatedSuccessfully: "Status do usuário atualizado com sucesso",
    },
    ENGLISH: {
      title: "Users Management",
      subtitle: "Manage users and their status in the application",
      searchPlaceholder: "Search users by name or email...",
      loadingUsers: "Loading users...",
      authenticationError: "Authentication required. Please log in again.",
      failedToLoad: "Failed to load users",
      errorUpdating: "Error updating user status",
      total: "Total",
      active: "Active",
      inactive: "Inactive",
      name: "Name",
      email: "Email",
      phone: "Phone",
      role: "Role",
      status: "Status",
      created: "Created",
      action: "Action",
      admin: "Administrator",
      user: "User",
      activeStatus: "Active",
      inactiveStatus: "Inactive",
      activate: "Activate",
      deactivate: "Deactivate",
      updating: "Updating...",
      noUsersFound: 'No users found matching "{term}"',
      allUsers: "All users",
      noUsers: "No users found",
      noUsersMessage: "Users will appear here once they are registered.",
      loading: "Loading...",
      error: "Error",
      success: "Success",
      updatedSuccessfully: "User status updated successfully",
    },
  };

  const t = translations[userLanguage];

  // Load users from API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setIsLoadingStore(true);
        setError(null);

        // Get users from API
        const res = await fetch("/api/users/all", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (res.status === 401) {
          console.error("❌ Unauthorized - User not authenticated");
          setError(t.authenticationError);
          setLoading(false);
          setIsLoadingStore(false);
          return;
        }

        if (!res.ok) {
          console.error(
            "❌ Failed to fetch users:",
            res.status,
            res.statusText
          );
          setError(t.failedToLoad);
          setIsLoadingStore(false);
          return;
        }

        const data: ApiResponse = await res.json();

        if (data.success && data.users) {
          setUsers(data.users);
          setFilteredUsers(data.users);

          // Calculate stats
          const active = data.users.filter((u) => u.is_active).length;
          const inactive = data.users.filter((u) => !u.is_active).length;
          setTotalActive(active);
          setTotalInactive(inactive);
        }
      } catch (err) {
        console.error("❌ Error fetching users:", err);
        setError(t.failedToLoad);
      } finally {
        setLoading(false);
        setIsLoadingStore(false);
      }
    };

    fetchUsers();
  }, [t.authenticationError, t.failedToLoad]);

  // Filter users on search change
  useEffect(() => {
    const filtered = users.filter(
      (user) =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  // Toggle user status
  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    setUpdatingUser(userId);
    setError(null);

    try {
      const res = await fetch(`/api/user`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: userId, is_active: !currentStatus }),
      });

      if (res.status === 401) {
        throw new Error(t.authenticationError);
      }

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || data?.message || t.errorUpdating);
      }

      // Update local state
      setUsers((prev) =>
        prev.map((user: any) =>
          user.id === userId ? { ...user, is_active: !currentStatus } : user
        )
      );
      setFilteredUsers((prev) =>
        prev.map((user: any) =>
          user.id === userId ? { ...user, is_active: !currentStatus } : user
        )
      );

      // Update stats
      const active =
        users.filter((u) => u.is_active).length + (!currentStatus ? 1 : -1);
      const inactive =
        users.filter((u) => !u.is_active).length + (currentStatus ? 1 : -1);
      setTotalActive(active);
      setTotalInactive(inactive);
    } catch (err: any) {
      console.error("❌ Error toggling user status:", err);
      setError(err.message || t.errorUpdating);
    } finally {
      setUpdatingUser(null);
    }
  };

  // Função para traduzir o papel do usuário
  const translateRole = (role: string): string => {
    const roleMap: Record<string, string> = {
      ADMIN: t.admin,
      admin: t.admin,
      USER: t.user,
      user: t.user,
    };
    return roleMap[role.toUpperCase()] || role;
  };

  if (loading) {
    return (
      <div
        hidden={hidden}
        className="w-11/12 mx-auto flex items-center justify-center py-12"
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-3"></div>
          <p className="text-sm text-gray-500">{t.loadingUsers}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      hidden={hidden}
      className="w-11/12 mx-auto bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-6 mt-8"
    >
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t.title}</h2>
        <p className="text-gray-600">{t.subtitle}</p>
      </div>

      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder={t.searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
          disabled={isLoadingStore}
        />
        <svg
          className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center">
          <svg
            className="w-5 h-5 text-red-400 mr-3"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-red-700 text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoadingStore && users.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
          <svg
            className="w-16 h-16 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t.noUsers}
          </h3>
          <p className="text-gray-500 mb-4">{t.noUsersMessage}</p>
        </div>
      )}

      {/* Stats */}
      {users.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 bg-gray-50 rounded-xl border border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">
              {t.total}
            </p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-xl border border-green-200">
            <p className="text-2xl font-bold text-green-600">{totalActive}</p>
            <p className="text-xs text-green-700 uppercase tracking-wider font-medium">
              {t.active}
            </p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-xl border border-red-200">
            <p className="text-2xl font-bold text-red-600">{totalInactive}</p>
            <p className="text-xs text-red-700 uppercase tracking-wider font-medium">
              {t.inactive}
            </p>
          </div>
        </div>
      )}

      {/* Users Table */}
      {users.length > 0 && (
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.name}
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.email}
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.phone}
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.role}
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.status}
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.created}
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  {t.action}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user: any) => (
                <tr
                  key={user.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {user.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {user.phone || "-"}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {translateRole(user.role)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        user.is_active
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {user.is_active ? t.activeStatus : t.inactiveStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => toggleUserStatus(user.id, user.is_active)}
                      disabled={updatingUser === user.id || isLoadingStore}
                      className={`inline-flex items-center px-4 py-2 border font-medium rounded-lg text-sm transition-colors ${
                        user.is_active
                          ? "border-red-300 bg-red-50 text-red-700 hover:bg-red-100 hover:border-red-400"
                          : "border-green-300 bg-green-50 text-green-700 hover:bg-green-100 hover:border-green-400"
                      } disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500`}
                    >
                      {updatingUser === user.id ? (
                        <>
                          <svg
                            className="animate-spin -ml-1 mr-2 h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="3"
                              pathLength="1"
                              className="opacity-25"
                            />
                            <path
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                          </svg>
                          {t.updating}
                        </>
                      ) : user.is_active ? (
                        t.deactivate
                      ) : (
                        t.activate
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* No search results */}
      {filteredUsers.length === 0 && !loading && searchTerm && (
        <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-200">
          <svg
            className="w-12 h-12 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="text-sm text-gray-500">
            {t.noUsersFound.replace("{term}", searchTerm)}
          </p>
        </div>
      )}
    </div>
  );
}
