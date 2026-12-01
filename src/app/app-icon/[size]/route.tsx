import { ImageResponse } from "next/og";

const WALLET =
  "M216,64H56a8,8,0,0,1,0-16H192a8,8,0,0,0,0-16H56A24,24,0,0,0,32,56V184a24,24,0,0,0,24,24H216a16,16,0,0,0,16-16V80A16,16,0,0,0,216,64Zm-36,80a12,12,0,1,1,12-12A12,12,0,0,1,180,144Z";
const MIC =
  "M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z";

/** Ícone do app instalável: quadrado escuro com a carteira (ou o microfone) em lima. */
export async function GET(request: Request, ctx: RouteContext<"/app-icon/[size]">) {
  const { size: raw } = await ctx.params;
  const size = Math.min(1024, Math.max(48, Number.parseInt(raw, 10) || 192));
  const mic = new URL(request.url).searchParams.has("mic");
  const glyph = Math.round(size * 0.5);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#17171a" }}>
        <svg width={glyph} height={glyph} viewBox="0 0 256 256" fill="#dff27a">
          <path d={mic ? MIC : WALLET} />
        </svg>
      </div>
    ),
    { width: size, height: size, headers: { "cache-control": "public, max-age=86400, immutable" } },
  );
}
