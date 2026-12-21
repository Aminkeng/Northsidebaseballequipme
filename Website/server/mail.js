import nodemailer from "nodemailer";
import process from "node:process";

export async function sendContactEmail({ name, email, message }) {
  const user = process.env.SMTP_USER;
  const contactAddress = process.env.CONTACT_EMAIL || user;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      user,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: { name: "Northsidebaseballequipme contact form", address: user },
    to: contactAddress,
    replyTo: { name, address: email },
    subject: "Contact form message",
    text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
  });
}

export async function sendManualPaymentRequestNotification({
  requestId,
  name,
  email,
  currency,
  subtotal,
  message,
  items,
}) {
  const user = process.env.SMTP_USER;
  const adminAddress = process.env.ADMIN_EMAIL || "northsidebaseballequipment@gmail.com";
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      user,
      pass: process.env.SMTP_PASSWORD,
    },
  });
  const formatAmount = (amount) => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(amount);
  const itemLines = items.map(
    (item) => `- ${item.productName} x ${item.quantity}: ${formatAmount(item.unitPrice * item.quantity)}`,
  );

  await transporter.sendMail({
    from: { name: "Northsidebaseballequipme payment requests", address: user },
    to: adminAddress,
    replyTo: { name, address: email },
    subject: `Manual payment request ${requestId}`,
    text: [
      "A customer submitted a manual payment request.",
      `Reference: ${requestId}`,
      `Customer: ${name}`,
      `Email: ${email}`,
      `Subtotal: ${formatAmount(subtotal)}`,
      "",
      "Items:",
      ...itemLines,
      "",
      `Customer note: ${message || "(none)"}`,
      "",
      "Follow up with the customer to arrange payment and shipping.",
    ].join("\n"),
  });
}

export async function sendShipmentUpdateEmail({
  orderId,
  name,
  email,
  shipment,
  paymentConfirmed,
}) {
  const user = process.env.SMTP_USER;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      user,
      pass: process.env.SMTP_PASSWORD,
    },
  });
  const statusLabels = {
    label_created: "Label created",
    in_transit: "In transit",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    exception: "Delivery exception",
  };

  await transporter.sendMail({
    from: { name: "Northsidebaseballequipme shipping updates", address: user },
    to: email,
    subject: `Shipment update for order ${orderId}`,
    text: [
      `Hello ${name},`,
      "",
      ...(paymentConfirmed ? ["Your payment has been confirmed.", ""] : []),
      `There is a shipment update for your order ${orderId}.`,
      `Status: ${statusLabels[shipment.status]}`,
      `Carrier: ${shipment.carrier}`,
      `Tracking number: ${shipment.trackingNumber}`,
      shipment.location ? `Latest location: ${shipment.location}` : "",
      shipment.estimatedDelivery ? `Estimated delivery: ${shipment.estimatedDelivery}` : "",
      shipment.message ? `Update: ${shipment.message}` : "",
      "",
      "Sign in to your account and visit /track to see your shipment history.",
    ].filter(Boolean).join("\n"),
  });
}

export async function sendPaymentConfirmationEmail({ orderId, name, email }) {
  const user = process.env.SMTP_USER;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      user,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: { name: "Northsidebaseballequipme order updates", address: user },
    to: email,
    subject: `Payment confirmed for order ${orderId}`,
    text: [
      `Hello ${name},`,
      "",
      `Your payment for order ${orderId} has been confirmed.`,
      "We will email your carrier and tracking details once your order ships.",
      "Sign in to your account and visit the Track order page to follow updates.",
    ].join("\n"),
  });
}

export async function sendPasswordResetEmail({ name, email, resetUrl }) {
  const user = process.env.SMTP_USER;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      user,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: { name: "Northsidebaseballequipme account recovery", address: user },
    to: email,
    subject: "Reset your Northsidebaseballequipme password",
    text: [
      `Hello ${name},`,
      "",
      "We received a request to reset the password for your account.",
      `Use this one-time link within 1 hour: ${resetUrl}`,
      "",
      "If you did not request a password reset, you can ignore this email.",
    ].join("\n"),
  });
}
