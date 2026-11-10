import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Renova a sessão em cada requisição do painel e barra quem não está logado.
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isPainel = request.nextUrl.pathname.startsWith("/painel");

  if (!url || !key) {
    return isPainel ? NextResponse.redirect(new URL("/entrar?erro=config", request.url)) : NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser valida o token no servidor do Supabase (não confia só no cookie)
  const { data: { user } } = await supabase.auth.getUser();

  if (isPainel && !user) {
    const to = new URL("/entrar", request.url);
    to.searchParams.set("volta", request.nextUrl.pathname);
    return NextResponse.redirect(to);
  }
  if (request.nextUrl.pathname === "/entrar" && user) {
    return NextResponse.redirect(new URL("/painel", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/painel/:path*", "/entrar"],
};
