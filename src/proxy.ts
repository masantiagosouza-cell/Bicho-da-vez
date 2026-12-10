import { NextResponse, type NextRequest } from "next/server";
import { MASTER_COOKIE, isValidMasterToken } from "@/lib/master-token";

export async function proxy(request: NextRequest) {
  const ok = await isValidMasterToken(request.cookies.get(MASTER_COOKIE)?.value);
  if (!ok) {
    return NextResponse.redirect(new URL("/master/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tudo em /master, menos a tela de login.
  matcher: ["/master", "/master/((?!login).*)"],
};
