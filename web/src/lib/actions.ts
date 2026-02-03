/**
 * Client-side utility function to perform logout.
 * Sends a POST request to the logout API Route and handles redirection.
 */
export async function clientSideLogout() {
  // Network call to the API Route that clears the cookies
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to log out.");
  }

  return response.json();
}