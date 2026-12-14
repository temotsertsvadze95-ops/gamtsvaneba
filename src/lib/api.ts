import "server-only";
import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { z, ZodError } from "zod";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const badRequest = (m = "არასწორი მოთხოვნა") => new ApiError(400, m);
export const unauthorized = (m = "ავტორიზაცია საჭიროა") => new ApiError(401, m);
export const forbidden = (m = "წვდომა აკრძალულია") => new ApiError(403, m);
export const notFound = (m = "ჩანაწერი ვერ მოიძებნა") => new ApiError(404, m);

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler: converts thrown ApiError / ZodError into JSON responses */
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      // let Next.js handle its own control-flow errors (dynamic bail-out during prerender, redirects…)
      unstable_rethrow(e);
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) {
        const first = e.issues[0];
        return NextResponse.json(
          { error: `არასწორი მონაცემი: ${first?.path.join(".") || ""} ${first?.message ?? ""}`.trim(), issues: e.issues },
          { status: 400 }
        );
      }
      const code = (e as { code?: number })?.code;
      if (code === 11000) return NextResponse.json({ error: "ასეთი ჩანაწერი უკვე არსებობს" }, { status: 409 });
      console.error(e);
      return NextResponse.json({ error: "სერვერის შეცდომა" }, { status: 500 });
    }
  };
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw badRequest("JSON ვერ წაიკითხა");
  }
  return schema.parse(json);
}

export type IdCtx = { params: Promise<{ id: string }> };

