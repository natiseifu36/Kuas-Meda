// src/utils/auth.ts

/**
 * Safely decode JWT payload
 */
export const decodeToken = (token: string | null): any | null => {
  if (!token) return null;

  try {
    const base64Payload = token.split(".")[1];
    if (!base64Payload) return null;

    const decodedPayload = atob(base64Payload);
    return JSON.parse(decodedPayload);
  } catch (error) {
    console.error("Invalid token format");
    return null;
  }
};

/**
 * Check if JWT token is still valid
 */
export const isTokenValid = (token: string | null): boolean => {
  const payload = decodeToken(token);

  if (!payload || !payload.exp) {
    return false;
  }

  const currentTime = Date.now() / 1000;

  return payload.exp > currentTime;
};
