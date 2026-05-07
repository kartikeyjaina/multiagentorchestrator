import type { Response } from "express";
import { asyncHandler } from "../middleware/async-handler";
import type { AuthedRequest } from "../middleware/auth";
import { researchService } from "../services/research.service";

export const researchController = {
  startResearch: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const skipAgents = (req.query && req.query["skipAgents"] === "true") || false;
    const result = await researchService.startResearch(
      req.auth?.sub ?? "",
      req.body.query,
      skipAgents,
    );
    res.status(201).json(result);
  }),
  listResearches: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const data = await researchService.listResearches(req.auth?.sub ?? "");
    res.json(data);
  }),
  getResearch: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const rawResearchId = req.params["id"];
    const researchId =
      typeof rawResearchId === "string"
        ? rawResearchId
        : Array.isArray(rawResearchId)
          ? (rawResearchId[0] ?? "")
          : "";
    const data = await researchService.getResearch(
      researchId,
      req.auth?.sub ?? "",
    );
    res.json(data);
  }),
};
