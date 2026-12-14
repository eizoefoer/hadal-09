import { urbanFashionDrop } from "@/src/backend/drop";

export const dynamic = "force-static";

export function GET() {
  return Response.json(
    { drop: urbanFashionDrop },
    {
      headers: {
        "cache-control": "public, max-age=300, stale-while-revalidate=3600",
      },
    },
  );
}
