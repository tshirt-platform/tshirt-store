"use client"

import { useEffect, useState, type FocusEvent } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { fetchProvinces, fetchWards, type AddressOption } from "@/lib/checkout/address"
import { checkoutFormSchema, type CheckoutFormValues } from "@/lib/checkout/schema"
import { friendlyError } from "@/lib/errors"
import { t } from "@/lib/texts"
import { Field } from "./Field"
import { NativeSelect } from "./NativeSelect"

export interface SubmittedAddress {
  provinceName: string
  wardName: string
}

interface Props {
  id: string
  disabled: boolean
  onSubmit: (values: CheckoutFormValues, names: SubmittedAddress) => void
  /** The email as soon as it is a valid one, null otherwise */
  onEmail: (email: string | null) => void
}

export function CheckoutForm({ id, disabled, onSubmit, onEmail }: Props) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    mode: "onBlur",
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      provinceCode: "",
      wardCode: "",
      addressLine: "",
      note: "",
    },
  })

  const [provinces, setProvinces] = useState<AddressOption[]>([])
  const [wards, setWards] = useState<AddressOption[]>([])
  const [loadingWards, setLoadingWards] = useState(false)
  const [addressError, setAddressError] = useState<string | null>(null)
  const provinceCode = watch("provinceCode")

  useEffect(() => {
    let cancelled = false
    fetchProvinces()
      .then((list) => !cancelled && setProvinces(list))
      .catch((e: unknown) => !cancelled && setAddressError(friendlyError(e, t("form.error.provinces"))))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setValue("wardCode", "")
    setWards([])
    if (!provinceCode) return
    let cancelled = false
    setLoadingWards(true)
    setAddressError(null)
    fetchWards(provinceCode)
      .then((list) => !cancelled && setWards(list))
      .catch((e: unknown) => !cancelled && setAddressError(friendlyError(e, t("form.error.wards"))))
      .finally(() => !cancelled && setLoadingWards(false))
    return () => {
      cancelled = true
    }
  }, [provinceCode, setValue])

  const submit = handleSubmit((values) => {
    const provinceName = provinces.find((p) => p.code === values.provinceCode)?.name ?? ""
    const wardName = wards.find((w) => w.code === values.wardCode)?.name ?? ""
    onSubmit(values, { provinceName, wardName })
  })

  const invalid = (name: keyof CheckoutFormValues) => (errors[name] ? true : undefined)

  return (
    <form id={id} onSubmit={submit} noValidate>
      <fieldset disabled={disabled} className="min-w-0 space-y-8">
      <section className="space-y-4">
        <h2 className="display text-3xl">{t("form.title")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="fullName" label={t("form.name")} error={errors.fullName?.message}>
            <Input id="fullName" autoComplete="name" aria-invalid={invalid("fullName")} {...register("fullName")} />
          </Field>
          <Field id="phone" label={t("form.phone")} error={errors.phone?.message}>
            <Input id="phone" type="tel" inputMode="numeric" autoComplete="tel" aria-invalid={invalid("phone")} {...register("phone")} />
          </Field>
        </div>
        <Field id="email" label={t("form.email")} error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={invalid("email")} {...register("email", { onBlur: (e: FocusEvent<HTMLInputElement>) => onEmail(checkoutFormSchema.shape.email.safeParse(e.target.value).data ?? null) })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="provinceCode" label={t("form.province")} error={errors.provinceCode?.message}>
            <Controller
              control={control}
              name="provinceCode"
              render={({ field }) => (
                <NativeSelect
                  id="provinceCode"
                  aria-invalid={invalid("provinceCode")}
                  disabled={provinces.length === 0}
                  {...field}
                >
                  <option value="">{provinces.length === 0 && !addressError ? t("form.loading") : t("form.province.choose")}</option>
                  {provinces.map((p) => (
                    <option key={p.code} value={p.code}>{p.name}</option>
                  ))}
                </NativeSelect>
              )}
            />
          </Field>
          <Field id="wardCode" label={t("form.ward")} error={errors.wardCode?.message}>
            <Controller
              control={control}
              name="wardCode"
              render={({ field }) => (
                <NativeSelect
                  id="wardCode"
                  aria-invalid={invalid("wardCode")}
                  disabled={!provinceCode || loadingWards}
                  {...field}
                >
                  <option value="">{loadingWards ? t("form.loading") : t("form.ward.choose")}</option>
                  {wards.map((w) => (
                    <option key={w.code} value={w.code}>{w.name}</option>
                  ))}
                </NativeSelect>
              )}
            />
          </Field>
        </div>
        {addressError && (
          <p role="alert" className="text-sm text-destructive">
            {t("form.error.reload", { reason: addressError })}
          </p>
        )}
        <Field id="addressLine" label={t("form.address")} error={errors.addressLine?.message}>
          <Textarea id="addressLine" rows={2} autoComplete="street-address" placeholder={t("form.address.example")} aria-invalid={invalid("addressLine")} {...register("addressLine")} />
        </Field>
        <Field id="note" label={t("form.note")} optional error={errors.note?.message}>
          <Textarea id="note" rows={2} placeholder={t("form.note.example")} aria-invalid={invalid("note")} {...register("note")} />
        </Field>
      </section>
      </fieldset>
    </form>
  )
}
