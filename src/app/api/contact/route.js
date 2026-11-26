import { NextResponse } from "next/server";
import { Resend } from "resend";

const LIMITS = { name: 100, email: 200, phone: 40, message: 2000 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real visitors never see or fill this field.
  if (body.website) return NextResponse.json({ success: true });

  const field = (key) => (typeof body[key] === "string" ? body[key].trim() : "");
  const name = field("name");
  const email = field("email");
  const phone = field("phone");
  const message = field("message");

  if (!name || !email || !message || !EMAIL.test(email)) {
    return NextResponse.json(
      { success: false, error: "Please fill in your name, a valid email and a message." },
      { status: 400 },
    );
  }
  if (
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    phone.length > LIMITS.phone ||
    message.length > LIMITS.message
  ) {
    return NextResponse.json({ success: false, error: "One of the fields is too long." }, { status: 400 });
  }

  let error;
  try {
    // Created per request so builds don't need RESEND_API_KEY (the constructor
    // throws without it). The SDK returns { data, error } for API errors.
    const resend = new Resend(process.env.RESEND_API_KEY);
    ({ error } = await resend.emails.send({
      from: "onboarding@resend.dev",
      to: ["phulip.nielsen@gmail.com"],
      subject: `Ny besked fra din portfolio: ${name}`,
      replyTo: email,
      text: `Navn: ${name}\nEmail: ${email}\nTelefon: ${phone || "-"}\n\n${message}`,
    }));
  } catch (err) {
    error = err;
  }

  if (error) {
    console.error("FEJL VED SEND:", error);
    return NextResponse.json(
      { success: false, error: "The message could not be sent right now." },
      { status: 502 },
    );
  }
  return NextResponse.json({ success: true });
}
