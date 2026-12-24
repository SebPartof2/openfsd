import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/session-cookie";

// Sends visitors with no session straight to the login page. This is only a shortcut:
// pages and API routes must still check the session with requireUser() or getUser().
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: ["/((?!login|register|api|_next|icon.svg).*)"],
};
