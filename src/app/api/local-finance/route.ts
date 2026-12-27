export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let service: Awaited<ReturnType<typeof import("../../../lib/local-finance/service.ts").createLocalFinanceService>> | undefined;
export async function GET(request: Request) {
  // Gate before importing SQLite or opening storage. Production/mobile auth is untouched.
  if (process.env.NODE_ENV !== "development" || process.env.ZIPPP_LOCAL_FINANCE !== "1" || process.env.VERCEL || process.env.CI) {
    return Response.json({ code: "NOT_FOUND" }, { status: 404 });
  }
  const { createLocalFinanceService } = await import("../../../lib/local-finance/service.ts");
  service ??= createLocalFinanceService(".data/local-finance/fixtures.sqlite");
  return service.handle(request);
}
export const POST = GET;
export const OPTIONS = GET;
