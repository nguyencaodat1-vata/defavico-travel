import { z } from "zod";
import { httpsUrl, idSchema, publishStatusSchema, requiredLine, textLine, updatedAtSchema } from "@/modules/site-content/lib/validators";
import { imageUrl } from "@/modules/site-content/schemas/sections";

export const partnerFieldsSchema = z.object({
  name: requiredLine(120),
  logo: imageUrl,
  url: httpsUrl,
  description: textLine(400),
  status: publishStatusSchema,
});
export type PartnerFields = z.input<typeof partnerFieldsSchema>;

export const createPartnerSchema = partnerFieldsSchema;
export const updatePartnerSchema = z.object({ id: idSchema, updatedAt: updatedAtSchema }).and(partnerFieldsSchema);
export const partnerStatusSchema = z.object({ id: idSchema, status: publishStatusSchema, updatedAt: updatedAtSchema });
export const partnerIdSchema = z.object({ id: idSchema });
export const partnerMoveSchema = z.object({ id: idSchema, direction: z.enum(["up", "down"]) });
