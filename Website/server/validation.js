export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requireText(value, label, maxLength) {
  if (typeof value !== "string") {
    throw new HttpError(400, `${label} is required.`);
  }
  const text = value.trim();
  if (!text || text.length > maxLength) {
    throw new HttpError(400, `${label} must be between 1 and ${maxLength} characters.`);
  }
  return text;
}

function requireEmail(value) {
  const email = requireText(value, "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  return email;
}

function requirePassword(value) {
  if (typeof value !== "string" || value.length < 12 || value.length > 200) {
    throw new HttpError(400, "Password must be between 12 and 200 characters.");
  }
  return value;
}

export function validateSignup(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }
  return {
    name: requireText(body.name, "Name", 100),
    loginId: requireEmail(body.email),
    password: requirePassword(body.password),
  };
}

export function validateLogin(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }
  return {
    loginId: requireEmail(body.email),
    password: requirePassword(body.password),
  };
}

export function validatePasswordResetRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }
  return { loginId: requireEmail(body.email) };
}

export function validatePasswordReset(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }
  const token = requireText(body.token, "Reset token", 64);
  if (!/^[\da-f]{64}$/i.test(token)) {
    throw new HttpError(400, "This password reset link is invalid or expired. Request a new one.");
  }
  return {
    token,
    password: requirePassword(body.password),
  };
}

export function validateContact(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }

  return {
    name: requireText(body.name, "Name", 100),
    email: requireEmail(body.email),
    message: requireText(body.message, "Message", 3000),
  };
}

export function validateOrderInquiry(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    throw new HttpError(400, "An order must contain between 1 and 50 items.");
  }

  const items = body.items.map((item) => {
    if (
      !item ||
      !Number.isSafeInteger(item.productId) ||
      item.productId < 1 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 1000
    ) {
      throw new HttpError(400, "Each item needs a valid product ID and quantity (1–1000).");
    }
    return { productId: item.productId, quantity: item.quantity };
  });

  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    throw new HttpError(400, "Each product may only appear once in an order.");
  }

  const currency = body.currency;
  if (!["USD", "JPY", "EUR", "GBP"].includes(currency)) {
    throw new HttpError(400, "Select a supported currency.");
  }

  return {
    message: typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "",
    currency,
    items,
  };
}

const shipmentStatuses = new Set([
  "label_created",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "exception",
]);

export function validateShipmentUpdate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required.");
  }
  if (!["pending", "paid"].includes(body.paymentStatus)) {
    throw new HttpError(400, "Payment status must be pending or paid.");
  }

  const paymentStatus = body.paymentStatus;
  const hasCarrier = typeof body.carrier === "string" && body.carrier.trim().length > 0;
  const hasTrackingNumber = typeof body.trackingNumber === "string" && body.trackingNumber.trim().length > 0;
  if (paymentStatus === "paid" && hasCarrier !== hasTrackingNumber) {
    throw new HttpError(400, "Carrier and tracking number must both be provided.");
  }
  const hasShipment = paymentStatus === "paid" && hasCarrier && hasTrackingNumber;
  const carrier = hasShipment ? requireText(body.carrier, "Carrier", 100) : "";
  const trackingNumber = hasShipment ? requireText(body.trackingNumber, "Tracking number", 100) : "";
  const status = hasShipment ? body.status : "";
  if (hasShipment && !shipmentStatuses.has(status)) {
    throw new HttpError(400, "Select a valid shipment status.");
  }

  let estimatedDelivery = "";
  if (body.estimatedDelivery) {
    if (
      typeof body.estimatedDelivery !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.estimatedDelivery) ||
      Number.isNaN(Date.parse(`${body.estimatedDelivery}T00:00:00Z`)) ||
      new Date(`${body.estimatedDelivery}T00:00:00Z`).toISOString().slice(0, 10) !== body.estimatedDelivery
    ) {
      throw new HttpError(400, "Estimated delivery must be a valid date.");
    }
    estimatedDelivery = body.estimatedDelivery;
  }

  return {
    paymentStatus,
    shipment: hasShipment
      ? {
          carrier,
          trackingNumber,
          status,
          location: typeof body.location === "string" ? body.location.trim().slice(0, 120) : "",
          message: typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "",
          estimatedDelivery,
        }
      : null,
  };
}
