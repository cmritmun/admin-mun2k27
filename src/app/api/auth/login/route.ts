import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  getAdminCredentials,
  shouldUseSecureCookie,
  verifyAdminCredentials,
} from "@/lib/auth";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  if (!getAdminCredentials()) {
    return NextResponse.json(
      {
        error:
          "Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD.",
      },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter both username and password." },
      { status: 400 }
    );
  }

  const valid = verifyAdminCredentials(
    parsed.data.username,
    parsed.data.password
  );

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 }
    );
  }

  const token = createSessionToken();
  const response = NextResponse.json({ ok: true });

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}
