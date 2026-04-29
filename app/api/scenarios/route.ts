import { NextRequest, NextResponse } from "next/server";
import { db, ensureDb } from "@/lib/db";
import { generateScenarios } from "@/lib/generator";
import type { ComponentSpec } from "@/lib/types";

export const runtime = "edge";

function uid() {
  return Math.random().toString(36).slice(2, 12);
}

function isComponentSpec(x: unknown): x is ComponentSpec {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.type === "string" &&
    Array.isArray(o.behaviors)
  );
}

export async function GET() {
  try {
    await ensureDb();
    const sql = db();
    const rows = await sql`SELECT id, name, components, output, created_at FROM stsg_scenarios ORDER BY created_at DESC LIMIT 100`;
    return NextResponse.json({ items: rows });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 200) : "";
    const components = Array.isArray(body.components) ? body.components.filter(isComponentSpec) : [];
    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    if (components.length === 0) {
      return NextResponse.json({ error: "at least one valid component is required" }, { status: 400 });
    }
    if (components.length > 50) {
      return NextResponse.json({ error: "max 50 components per set" }, { status: 400 });
    }

    const scenarios = generateScenarios(components);
    const id = uid();
    const output = { scenarios };

    await ensureDb();
    const sql = db();
    await sql`
      INSERT INTO stsg_scenarios (id, name, components, output)
      VALUES (${id}, ${name}, ${JSON.stringify(components)}::jsonb, ${JSON.stringify(output)}::jsonb)
    `;

    return NextResponse.json({ id, name, components, output });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id query param is required" }, { status: 400 });
    }
    await ensureDb();
    const sql = db();
    await sql`DELETE FROM stsg_scenarios WHERE id = ${id}`;
    return NextResponse.json({ deleted: id });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
