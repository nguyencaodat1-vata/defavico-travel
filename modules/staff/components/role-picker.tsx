"use client";

import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { StaffRole } from "@/lib/db/schemas/auth.schema";
import { ROLE_LABELS } from "@/modules/auth/lib/permissions";
import { ROLE_DESCRIPTIONS, ROLE_ORDER } from "@/modules/staff/lib/roles";

/** Chọn vai trò, kèm mô tả quyền của từng vai trò. */
export function RolePicker({ value, onChange, idPrefix, disabled, error }: {
  value: StaffRole;
  onChange: (role: StaffRole) => void;
  idPrefix: string;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">Vai trò</FieldLegend>
      <RadioGroup value={value} onValueChange={(v) => onChange(v as StaffRole)} disabled={disabled} className="gap-2">
        {ROLE_ORDER.map((role) => (
          <FieldLabel key={role} htmlFor={`${idPrefix}-${role}`}>
            <Field orientation="horizontal">
              <RadioGroupItem value={role} id={`${idPrefix}-${role}`} />
              <FieldContent>
                <FieldTitle>{ROLE_LABELS[role]}</FieldTitle>
                <FieldDescription>{ROLE_DESCRIPTIONS[role]}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </FieldSet>
  );
}
