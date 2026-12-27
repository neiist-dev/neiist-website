"use client";

import { Field, Input, Select, ToggleSwitch, Button } from "@neiist/ui";
import { FiHelpCircle, FiTrash2 } from "react-icons/fi";
import { FaPlus } from "react-icons/fa";
import VariantOptionsEditor from "@/components/shop/manage/product-form/VariantOptionsEditor";
import type { SignupField } from "@/types/events";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/activities/admin/EventForm.module.css";
import productStyles from "@/styles/components/shop/manage/ProductForm.module.css";

interface SignupFieldsEditorProps {
  fields: SignupField[];
  onChange: (_fields: SignupField[]) => void;
  dict: Dictionary["activities_management"]["form"];
  hideTitle?: boolean;
}

export default function SignupFieldsEditor({
  fields,
  onChange,
  dict,
  hideTitle = false,
}: SignupFieldsEditorProps) {
  const handleAdd = () => {
    onChange([...fields, { id: `q_${Date.now()}`, label: "", type: "text", required: false }]);
  };

  const handleUpdate = (index: number, updates: Partial<SignupField>) => {
    onChange(fields.map((f, i) => (i === index ? { ...f, ...updates } : f)));
  };

  const handleRemove = (index: number) => {
    onChange(fields.filter((_, i) => i !== index));
  };

  return (
    <>
      {!hideTitle && (
        <div className={productStyles.sectionTitle}>
          <FiHelpCircle className={productStyles.sectionTitleIcon} />
          <span>{dict.signup_fields_title}</span>
        </div>
      )}

      <div className={styles.customOptionsList}>
        {fields.map((field, idx) => (
          <div key={field.id} className={styles.customOptionRow}>
            <div className={styles.customOptionTop}>
              <Field label={dict.field_label}>
                <Input
                  placeholder={dict.field_label}
                  value={field.label}
                  onChange={(e) => handleUpdate(idx, { label: e.target.value })}
                />
              </Field>

              <Field label={dict.field_type}>
                <Select
                  value={field.type}
                  onChange={(val) =>
                    handleUpdate(idx, {
                      type: val as "text" | "select" | "checkbox",
                    })
                  }
                  options={[
                    { label: dict.type_text, value: "text" },
                    { label: dict.type_select, value: "select" },
                    { label: dict.type_checkbox, value: "checkbox" },
                  ]}
                />
              </Field>

              <Button
                type="button"
                variant="ghost"
                color="danger"
                size="icon"
                onClick={() => handleRemove(idx)}
                title={dict.remove_field}
                aria-label={dict.remove_field}>
                <FiTrash2 size={16} />
              </Button>
            </div>

            {field.type === "select" && (
              <Field label={dict.field_options}>
                <VariantOptionsEditor
                  value={field.options || []}
                  onChange={(tags) =>
                    handleUpdate(idx, {
                      options: tags.map((t) => (typeof t === "string" ? t : t.name)),
                    })
                  }
                  placeholder={dict.chips_placeholder}
                />
              </Field>
            )}

            <div className={styles.customOptionBottom}>
              <div
                className={styles.toggleRow}
                onClick={() => handleUpdate(idx, { required: !field.required })}>
                <ToggleSwitch
                  size="sm"
                  checked={Boolean(field.required)}
                  onChange={(checked) => handleUpdate(idx, { required: checked })}
                  aria-label={dict.field_required}
                />
                <span className={styles.toggleLabel}>{dict.field_required}</span>
              </div>
            </div>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          color="primary"
          size="md"
          className={styles.addOptionBtn}
          onClick={handleAdd}>
          <FaPlus size={14} />
          <span>{dict.add_field.replace(/^\+\s*/, "")}</span>
        </Button>
      </div>
    </>
  );
}
