import { z } from "zod";
export const DiscoveryQuerySchema = z.object({
    query: z.string().trim().min(2).max(4000),
    privacyMode: z.enum(["private", "standard"]).default("private"),
    category: z.string().trim().max(64).optional(),
    requireSelfHostable: z.boolean().optional(),
});
