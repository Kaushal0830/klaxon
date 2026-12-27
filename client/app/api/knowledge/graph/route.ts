import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL = process.env.KLAXON_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5555";

export async function GET() {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    try {
        const headers: Record<string, string> = {};
        if (token) {
            headers.Cookie = `token=${token}`;
        }
        const response = await fetch(`${BACKEND_URL}/api/v1/knowledge/graph`, {
            headers,
            cache: "no-store",
        });
        if (!response.ok) {
            return NextResponse.json({ nodes: [], edges: [] }, { status: 200 });
        }
        const data = await response.json();
        return NextResponse.json(
            {
                nodes: Array.isArray(data?.nodes) ? data.nodes : [],
                edges: Array.isArray(data?.edges) ? data.edges : [],
            },
            { status: 200 }
        );
    } catch (err) {
        console.error("Failed to fetch graph data:", err);
        return NextResponse.json({ nodes: [], edges: [] }, { status: 200 });
    }
}
