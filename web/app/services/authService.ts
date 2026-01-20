const API_BASE_URL = "http://localhost:8000/api";

// Save token to localStorage
export function saveAuthToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("access_token", token);
    console.log("Token saved:", token);
  }
}

// Get token from localStorage
export function getAuthToken(): string | null {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    console.log("Token retrieved:", token);
    return token;
  }
  return null;
}

// Remove token from localStorage
export function removeAuthToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("access_token");
    console.log("Token removed");
  }
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return getAuthToken() !== null;
}
