"use client";

import { useEffect, useState, useCallback } from "react";
import { Checkbox, Field, Input, Select, Stack } from "@neiist/ui";
import { getActivitySignupFieldsAction } from "@/actions/activities";
import type { SignupField, SignupFormResponses } from "@/types/events";

export function useActivitySignupFields(eventId: string | null) {
  const [signupFields, setSignupFields] = useState<SignupField[]>([]);
  const [formResponses, setFormResponses] = useState<SignupFormResponses>({});

  useEffect(() => {
    if (!eventId) {
      setSignupFields([]);
      setFormResponses({});
      return;
    }
    let cancelled = false;
    getActivitySignupFieldsAction(eventId)
      .then((fields) => {
        if (!cancelled) setSignupFields(fields);
      })
      .catch(() => {
        if (!cancelled) setSignupFields([]);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const setFormResponse = useCallback((fieldId: string, value: string | boolean) => {
    setFormResponses((prev) => ({ ...prev, [fieldId]: value }));
  }, []);

  const resetSignupFields = useCallback(() => {
    setSignupFields([]);
    setFormResponses({});
  }, []);

  return { signupFields, formResponses, setFormResponse, resetSignupFields };
}

interface ActivitySignupFieldsProps {
  fields: SignupField[];
  values: SignupFormResponses;
  onChange: (_fieldId: string, _value: string | boolean) => void;
  disabled?: boolean;
}

export default function ActivitySignupFields({
  fields,
  values,
  onChange,
  disabled = false,
}: ActivitySignupFieldsProps) {
  if (fields.length === 0) return null;

  return (
    <Stack direction="column" gap="sm">
      {fields.map((field) => {
        if (field.type === "text") {
          return (
            <Field key={field.id} label={field.label} required={field.required}>
              <Input
                placeholder={field.placeholder || ""}
                value={String(values[field.id] ?? "")}
                onChange={(e) => onChange(field.id, e.target.value)}
                disabled={disabled}
              />
            </Field>
          );
        }
        if (field.type === "select") {
          return (
            <Field key={field.id} label={field.label} required={field.required}>
              <Select
                options={(field.options || []).map((opt) => ({ label: opt, value: opt }))}
                value={String(values[field.id] ?? "")}
                onChange={(val) => onChange(field.id, val)}
                disabled={disabled}
              />
            </Field>
          );
        }
        if (field.type === "checkbox") {
          return (
            <Checkbox
              key={field.id}
              label={field.label}
              required={field.required}
              checked={Boolean(values[field.id])}
              onChange={(e) => onChange(field.id, e.target.checked)}
              disabled={disabled}
            />
          );
        }
        return null;
      })}
    </Stack>
  );
}
