import { z } from "zod"
import { t } from "@/lib/texts"

const MIN_ADDRESS = 5
const MAX_NOTE = 500

// Each message is a function: it is asked for when a field is checked, not when this file loads

/** 10 digits starting with 0, the way customers type a Vietnamese mobile or landline number */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^0\d{9}$/, { error: () => t("form.error.phone") })

// Since 1 July 2025 Vietnam has no district level: a ward belongs straight to a province
export const addressSchema = z.object({
  provinceCode: z.string().min(1, { error: () => t("form.error.province") }),
  wardCode: z.string().min(1, { error: () => t("form.error.ward") }),
  addressLine: z.string().trim().min(MIN_ADDRESS, { error: () => t("form.error.address", { count: MIN_ADDRESS }) }),
})

export const checkoutFormSchema = addressSchema.extend({
  fullName: z.string().trim().min(2, { error: () => t("form.error.name") }),
  phone: phoneSchema,
  email: z.string().trim().email({ error: () => t("form.error.email") }),
  note: z.string().trim().max(MAX_NOTE, { error: () => t("form.error.note", { count: MAX_NOTE }) }).optional(),
})

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>
