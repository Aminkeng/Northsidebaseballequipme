async function request(path, options) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
        ...options?.headers,
      },
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(
        import.meta.env.DEV
          ? `The API is unavailable (HTTP ${response.status}). Start the frontend and API with "npm run dev".`
          : `The API is unavailable (HTTP ${response.status}). Check that the Vercel deployment includes the API function and review its runtime logs.`,
      );
    }
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(result.error || `Request failed with status ${response.status}`);
  }

  return result;
}

export async function getProducts() {
  const result = await request("/api/products");
  if (!Array.isArray(result.products)) {
    throw new Error("The catalog response is invalid.");
  }
  return result.products;
}

export function submitContact(fields) {
  return request("/api/contact", {
    method: "POST",
    body: JSON.stringify(fields),
  });
}

export function submitOrderInquiry(fields) {
  return request("/api/order-inquiries", {
    method: "POST",
    body: JSON.stringify(fields),
  });
}

export function getSession() {
  return request("/api/auth/me");
}

export function signUp(fields) {
  return request("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(fields),
  });
}

export function logIn(fields) {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(fields),
  });
}

export function requestPasswordReset(email) {
  return request("/api/auth/password-reset-requests", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token, password) {
  return request("/api/auth/password-resets", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export function logOut() {
  return request("/api/auth/logout", { method: "POST" });
}

export async function getOrderHistory() {
  const result = await request("/api/account/orders");
  if (!Array.isArray(result.orders)) {
    throw new Error("The order history response is invalid.");
  }
  return result.orders;
}

export async function getAdminOrders(token) {
  const result = await request("/api/admin/orders", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!Array.isArray(result.orders)) {
    throw new Error("The fulfillment response is invalid.");
  }
  return result.orders;
}

export function updateAdminOrder(orderId, fields, token) {
  return request(`/api/admin/orders/${encodeURIComponent(orderId)}/shipment`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(fields),
  });
}
