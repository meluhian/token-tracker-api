import { Router, type Request, type Response } from "express";
import { getProtocol, listProtocols } from "../db";
import { RANKING_CAVEATS, rankProtocols } from "../lib/ranking";

export const protocolsRouter = Router();

protocolsRouter.get("/", (_req: Request, res: Response) => {
  const protocols = listProtocols();
  res.json({ count: protocols.length, data: protocols });
});

protocolsRouter.get("/:slug", (req: Request, res: Response) => {
  const rawSlug = req.params.slug;
  const slug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug;
  const protocol = getProtocol(slug);
  if (!protocol) {
    res.status(404).json({ error: `No protocol found with slug '${req.params.slug}'.` });
    return;
  }
  res.json({ data: protocol });
});

/**
 * GET /protocols/ranking — protocols ordered by implied launch value.
 * NOTE: this route must be registered before `/:slug` in app.ts, or
 * "ranking" would be treated as a slug. It lives here next to the other
 * protocol routes; app.ts mounts it separately for that reason.
 */
export function rankingHandler(req: Request, res: Response) {
  const raw = req.query.multiple;
  const multiple =
    typeof raw === "string" && Number.isFinite(Number(raw)) && Number(raw) > 0
      ? Number(raw)
      : undefined;
  const ranked = rankProtocols(listProtocols(), multiple);
  res.json({
    count: ranked.length,
    multiple: ranked[0]?.multiple ?? 2.5,
    caveats: RANKING_CAVEATS,
    data: ranked,
  });
}
