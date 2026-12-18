import { API_BASE_URL, authClient } from './auth-client';

let cachedToken: string | null = null;
let cachedTokenExpiresAt = 0;

export function clearCachedToken() {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
}

export async function getJwtToken(forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && cachedToken && now < cachedTokenExpiresAt) {
    return cachedToken;
  }

  try {
    const res = await authClient.token();
    if (res?.data?.token) {
      cachedToken = res.data.token;
      // Cache for 5 minutes before refreshing from session
      cachedTokenExpiresAt = now + 5 * 60 * 1000;
      return cachedToken;
    }
  } catch {
    // User may not be logged in
  }

  cachedToken = null;
  cachedTokenExpiresAt = 0;
  return null;
}

export class ApiError extends Error {
  status: number;
  errors?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    status: number,
    errors?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

interface ApiFetchOptions extends RequestInit {
  authRequired?: boolean;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { authRequired = true, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (authRequired) {
    const token = await getJwtToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    credentials: 'include',
  });

  // If JWT expired, retry once with fresh token
  if (response.status === 401 && authRequired) {
    const refreshedToken = await getJwtToken(true);
    if (refreshedToken) {
      headers.set('Authorization', `Bearer ${refreshedToken}`);
      const retryRes = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        headers,
        credentials: 'include',
      });
      return handleResponse<T>(retryRes);
    }
  }

  return handleResponse<T>(response);
}

async function handleResponse<T>(response: Response): Promise<T> {
  let json: Record<string, unknown> = {};
  try {
    json = (await response.json()) as Record<string, unknown>;
  } catch {
    // non-json response
  }

  if (!response.ok) {
    throw new ApiError(
      (json?.message as string) || `Request failed with status ${response.status}`,
      response.status,
      json?.errors as Array<{ path: string; message: string }> | undefined
    );
  }

  return json as T;
}

export async function uploadImageFile(
  file: File,
  folder: 'categories' | 'profiles' | 'waste' | 'proofs' | 'general' = 'general'
): Promise<{ url: string; publicId: string }> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only JPEG, PNG, WEBP, and GIF images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be 5MB or less.');
  }

  const formData = new FormData();
  formData.append('image', file);
  formData.append('folder', folder);

  const res = await apiFetch<{
    success: boolean;
    data: { url: string; publicId: string };
  }>('/api/upload/image', {
    method: 'POST',
    body: formData,
    authRequired: true,
  });

  return res.data;
}
