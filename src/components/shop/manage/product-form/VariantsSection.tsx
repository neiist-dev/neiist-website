"use client";

import { useState, useMemo, useEffect, Dispatch, SetStateAction } from "react";
import { FaPlus, FaTrash, FaLayerGroup } from "react-icons/fa";
import { FiTag } from "react-icons/fi";
import {
  Accordion,
  Badge,
  Button,
  Checkbox,
  ColorSwatch,
  Input,
  Tabs,
  ToggleSwitch,
} from "@neiist/ui";
import VariantOptionsEditor from "./VariantOptionsEditor";
import { isColorKey, joinNameHex, splitNameHex } from "@/utils/shop/shopUtils";
import { unitPriceMoney } from "@/utils/shop/moneyUtils";
import { ImageGrid } from "./ImageGrid";
import {
  VariantDefinition,
  VariantForm,
  GroupImages,
  GroupSlot,
  emptyGroupSlot,
  slotImages,
  optValMatches,
  ImageFile,
} from "@/hooks/shop/manage/product-form/useProductForm";
import styles from "@/styles/components/shop/manage/ProductForm.module.css";
import type { Dictionary } from "@/i18n/dictionaries";
import { StockType } from "@/types/shop/product";

const MAX_VARIANTS = 3;

interface VariantsSectionProps {
  variantDefinitions: VariantDefinition[];
  setVariantDefinitions: Dispatch<SetStateAction<VariantDefinition[]>>;
  variants: VariantForm[];
  setVariants: Dispatch<SetStateAction<VariantForm[]>>;
  groupImages: GroupImages;
  setGroupImages: Dispatch<SetStateAction<GroupImages>>;
  hasVariants: boolean;
  basePrice: number;
  stockType: StockType;
  dict: Dictionary["shop"]["product_form"];
}

export function VariantsSection({
  variantDefinitions,
  setVariantDefinitions,
  variants,
  setVariants,
  groupImages,
  setGroupImages,
  hasVariants,
  basePrice,
  stockType,
  dict,
}: VariantsSectionProps) {
  const [activeTab, setActiveTab] = useState<"__groups__" | "__combos__">("__groups__");
  const [showSecondaryGroups, setShowSecondaryGroups] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const optionTypes = useMemo(
    () => variantDefinitions.map((d) => d.name).filter(Boolean),
    [variantDefinitions]
  );

  const groupKeys = useMemo(
    () =>
      variantDefinitions.flatMap((def) => {
        if (!def.name) return [];
        return def.values.map((val) => {
          const isStr = typeof val === "string";
          const strVal = isStr ? val : joinNameHex(val.name, val.color);
          const raw = isColorKey(def.name) && isStr ? splitNameHex(val) : null;
          return {
            key: `${def.name}::${strVal}`,
            type: def.name,
            val: strVal,
            hex: raw?.hex ?? (!isStr ? val.color : undefined),
            label: raw?.name ?? raw?.hex ?? (!isStr ? val.name : val),
          };
        });
      }),
    [variantDefinitions]
  );

  const primaryGroupType = variantDefinitions[0]?.name?.trim() ?? groupKeys[0]?.type ?? "";
  const visibleGroups = showSecondaryGroups
    ? groupKeys
    : groupKeys.filter((g) => g.type === primaryGroupType);
  const secondaryGroupsCount = groupKeys.filter((g) => g.type !== primaryGroupType).length;

  useEffect(() => {
    const validTabs: Array<"__groups__" | "__combos__"> = [
      ...(groupKeys.length ? (["__groups__"] as const) : []),
      ...(hasVariants ? (["__combos__"] as const) : []),
    ];
    if (validTabs.length && !validTabs.includes(activeTab)) {
      setActiveTab(validTabs[0]);
    }
  }, [groupKeys.length, hasVariants, activeTab]);

  const addGroupImage = (g: (typeof groupKeys)[0], slot: GroupSlot, file: File) => {
    const img: ImageFile = { file, preview: URL.createObjectURL(file) };
    setGroupImages((p) => ({
      ...p,
      [g.key]: { ...slot, newFiles: [...slot.newFiles, img] },
    }));
    setVariants((p) =>
      p.map((v) =>
        optValMatches(g.type, v.options[g.type] ?? "", g.val)
          ? { ...v, newImages: [...v.newImages, img] }
          : v
      )
    );
  };

  const handleAccordionChange = (nextValue: string | string[]) => {
    setExpandedKey(typeof nextValue === "string" && nextValue ? nextValue : null);
  };

  const handleRemoveVariantImage = (variantIndex: number, imageIndex: number) => {
    setVariants((prev) =>
      prev.map((existingVariant, idx) => {
        if (idx !== variantIndex) return existingVariant;
        if (imageIndex < existingVariant.existingImages.length) {
          return {
            ...existingVariant,
            existingImages: existingVariant.existingImages.filter((_, i) => i !== imageIndex),
          };
        }
        const newImageIndex = imageIndex - existingVariant.existingImages.length;
        return {
          ...existingVariant,
          newImages: existingVariant.newImages.filter((_, i) => i !== newImageIndex),
        };
      })
    );
  };

  const removeGroupImage = (g: (typeof groupKeys)[0], slot: GroupSlot, i: number) => {
    const isExisting = i < slot.existing.length;
    const removed = isExisting ? slot.existing[i] : slot.newFiles[i - slot.existing.length];

    setGroupImages((p) => ({
      ...p,
      [g.key]: isExisting
        ? { ...slot, existing: slot.existing.filter((_, idx) => idx !== i) }
        : {
            ...slot,
            newFiles: slot.newFiles.filter((_, idx) => idx !== i - slot.existing.length),
          },
    }));
    setVariants((p) =>
      p.map((v) => {
        if (!optValMatches(g.type, v.options[g.type] ?? "", g.val)) return v;
        return isExisting
          ? {
              ...v,
              existingImages: v.existingImages.filter((img) => img !== removed),
            }
          : { ...v, newImages: v.newImages.filter((img) => img !== removed) };
      })
    );
  };

  return (
    <div className={styles.stackBlock}>
      <div className={styles.sectionTitle}>
        <span className={styles.sectionTitleIcon}>
          <FaLayerGroup />
        </span>
        <span>{dict.variants_title}</span>
      </div>

      <div className={styles.col}>
        {variantDefinitions.map((def, idx) => (
          <div key={def.id} className={styles.variantDefRow}>
            <Input
              className={styles.variantNameInput}
              value={def.name}
              onChange={(e) =>
                setVariantDefinitions((p) =>
                  p.map((d, i) => (i === idx ? { ...d, name: e.target.value } : d))
                )
              }
              placeholder={dict.variant_name_placeholder}
            />
            <div className={styles.variantEditorWrap}>
              <VariantOptionsEditor
                value={def.values}
                onChange={(v) =>
                  setVariantDefinitions((p) =>
                    p.map((d, i) => (i === idx ? { ...d, values: v } : d))
                  )
                }
                placeholder={
                  isColorKey(def.name)
                    ? dict.color_value_placeholder
                    : dict.regular_value_placeholder
                }
                isColor={isColorKey(def.name)}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              color="danger"
              size="icon"
              className={styles.variantRemoveBtn}
              onClick={() => setVariantDefinitions((p) => p.filter((_, i) => i !== idx))}
              aria-label="Remover variante">
              <FaTrash />
            </Button>
          </div>
        ))}
        {variantDefinitions.length < MAX_VARIANTS && (
          <Button
            type="button"
            variant="solid"
            color="primary"
            size="sm"
            className={styles.addVariantButton}
            onClick={() =>
              setVariantDefinitions((p) => [
                ...p,
                { id: Math.random().toString(), name: "", values: [] },
              ])
            }>
            <FaPlus size={12} /> {dict.add_variant_button}
          </Button>
        )}
      </div>

      {(hasVariants || groupKeys.length > 0) && (
        <Tabs
          value={activeTab}
          onChange={(id) => setActiveTab(id as "__groups__" | "__combos__")}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('[role="tab"]')) e.preventDefault();
          }}
          tabs={[
            ...(groupKeys.length > 0
              ? [
                  {
                    id: "__groups__",
                    name: dict.groups_tab,
                    content: (
                      <div className={styles.col}>
                        {secondaryGroupsCount > 0 && (
                          <div className={styles.inputRow}>
                            <span className={styles.hint}>
                              {dict.show_secondary_groups.replace(
                                "{count}",
                                String(secondaryGroupsCount)
                              )}
                            </span>
                            <ToggleSwitch
                              checked={showSecondaryGroups}
                              onChange={setShowSecondaryGroups}
                              aria-label={dict.show_secondary_groups_aria}
                            />
                          </div>
                        )}
                        <Accordion
                          type="single"
                          value={expandedKey ?? ""}
                          onValueChange={handleAccordionChange}>
                          {visibleGroups.map((group) => {
                            const slot = groupImages[group.key] ?? emptyGroupSlot();
                            const updateGroupModifier = (
                              field: "price_modifier" | "cost_modifier",
                              modifierValue: number
                            ) => {
                              setGroupImages((prev) => ({
                                ...prev,
                                [group.key]: { ...slot, [field]: modifierValue },
                              }));
                              setVariants((prev) =>
                                prev.map((variant) =>
                                  optValMatches(
                                    group.type,
                                    variant.options[group.type] ?? "",
                                    group.val
                                  )
                                    ? { ...variant, [field]: modifierValue }
                                    : variant
                                )
                              );
                            };
                            return (
                              <Accordion.Item key={group.key} value={group.key}>
                                <Accordion.Trigger>
                                  <span className={styles.itemHeaderLeft}>
                                    {group.hex ? (
                                      <ColorSwatch color={group.hex} size="sm" />
                                    ) : (
                                      <FiTag
                                        size={14}
                                        className={styles.itemMeta}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>{group.label}</span>
                                  </span>
                                  {slot.price_modifier ? (
                                    <span className={styles.itemMeta}>
                                      {unitPriceMoney(basePrice, slot.price_modifier).toFixed(2)}€
                                    </span>
                                  ) : null}
                                </Accordion.Trigger>
                                <Accordion.Content>
                                  <div className={styles.col}>
                                    <div className={styles.row}>
                                      <div className={styles.fieldWrap}>
                                        <span className={styles.subLabel}>
                                          {dict.price_modifier_label}
                                        </span>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          value={slot.price_modifier || ""}
                                          onChange={(e) =>
                                            updateGroupModifier(
                                              "price_modifier",
                                              Number(e.target.value)
                                            )
                                          }
                                        />
                                      </div>
                                      <div className={styles.fieldWrap}>
                                        <span className={styles.subLabel}>
                                          {dict.cost_modifier_label}
                                        </span>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          placeholder="0.00"
                                          value={slot.cost_modifier || ""}
                                          onChange={(e) =>
                                            updateGroupModifier(
                                              "cost_modifier",
                                              Number(e.target.value)
                                            )
                                          }
                                        />
                                      </div>
                                    </div>
                                    <ImageGrid
                                      hint={dict.variant_images_hint}
                                      images={slotImages(slot)}
                                      onAdd={(imageFile) => addGroupImage(group, slot, imageFile)}
                                      onRemove={(imageIndex) =>
                                        removeGroupImage(group, slot, imageIndex)
                                      }
                                    />
                                  </div>
                                </Accordion.Content>
                              </Accordion.Item>
                            );
                          })}
                        </Accordion>
                      </div>
                    ),
                  },
                ]
              : []),
            ...(hasVariants
              ? [
                  {
                    id: "__combos__",
                    name: `${dict.combos_tab} (${variants.filter((v) => v.active).length})`,
                    content: (
                      <div className={styles.col}>
                        <Accordion
                          type="single"
                          value={expandedKey ?? ""}
                          onValueChange={handleAccordionChange}>
                          {variants.map((variant, variantIndex) => {
                            const variantKey = variant.id
                              ? String(variant.id)
                              : `new-${variantIndex}`;
                            const comboImages = [
                              ...variant.existingImages,
                              ...variant.newImages.map((image) => image.preview),
                            ];
                            const colorKey = optionTypes.find(isColorKey);
                            const hex = colorKey
                              ? splitNameHex(variant.options[colorKey]).hex
                              : undefined;
                            const comboTitle = optionTypes
                              .map((optionType) =>
                                isColorKey(optionType)
                                  ? splitNameHex(variant.options[optionType]).name ||
                                    variant.options[optionType]
                                  : variant.options[optionType]
                              )
                              .join(" • ");
                            const updateVariant = (updates: Partial<VariantForm>) =>
                              setVariants((prev) =>
                                prev.map((existingVariant, idx) =>
                                  idx === variantIndex
                                    ? { ...existingVariant, ...updates }
                                    : existingVariant
                                )
                              );

                            return (
                              <Accordion.Item
                                key={variantKey}
                                value={variantKey}
                                className={!variant.active ? styles.itemCardInactive : undefined}>
                                <Accordion.Trigger>
                                  <span className={styles.itemHeaderLeft}>
                                    <span onClick={(e) => e.stopPropagation()}>
                                      <Checkbox
                                        checked={variant.active}
                                        onChange={() => updateVariant({ active: !variant.active })}
                                      />
                                    </span>
                                    {hex && <ColorSwatch color={hex} size="sm" />}
                                    <span>{comboTitle}</span>
                                  </span>
                                  {(variant.price_modifier || variant.stock_quantity) && (
                                    <span className={styles.itemHeaderRight}>
                                      {variant.price_modifier ? (
                                        <span className={styles.itemMeta}>
                                          {unitPriceMoney(
                                            basePrice,
                                            variant.price_modifier
                                          ).toFixed(2)}
                                          €
                                        </span>
                                      ) : null}
                                      {variant.stock_quantity ? (
                                        <Badge variant="secondary" size="sm">
                                          {variant.stock_quantity}
                                        </Badge>
                                      ) : null}
                                    </span>
                                  )}
                                </Accordion.Trigger>
                                <Accordion.Content>
                                  <div className={styles.col}>
                                    <div className={styles.row}>
                                      <div className={styles.fieldWrap}>
                                        <span className={styles.subLabel}>
                                          {dict.price_modifier_label}
                                        </span>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          value={variant.price_modifier || ""}
                                          onChange={(e) =>
                                            updateVariant({
                                              price_modifier: Number(e.target.value),
                                            })
                                          }
                                          disabled={!variant.active}
                                        />
                                      </div>
                                      <div className={styles.fieldWrap}>
                                        <span className={styles.subLabel}>
                                          {dict.combo_stock_label}
                                        </span>
                                        <Input
                                          type="number"
                                          value={variant.stock_quantity || ""}
                                          onChange={(e) =>
                                            updateVariant({
                                              stock_quantity: Number(e.target.value),
                                            })
                                          }
                                          disabled={!variant.active || stockType !== "limited"}
                                        />
                                      </div>
                                      <div className={styles.fieldWrap}>
                                        <span className={styles.subLabel}>
                                          {dict.cost_modifier_label}
                                        </span>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          placeholder="0.00"
                                          value={variant.cost_modifier || ""}
                                          onChange={(e) =>
                                            updateVariant({
                                              cost_modifier: Number(e.target.value),
                                            })
                                          }
                                          disabled={!variant.active}
                                        />
                                      </div>
                                    </div>
                                    <ImageGrid
                                      hint={dict.specific_images_hint}
                                      images={comboImages}
                                      onAdd={(imageFile) =>
                                        updateVariant({
                                          newImages: [
                                            ...variant.newImages,
                                            {
                                              file: imageFile,
                                              preview: URL.createObjectURL(imageFile),
                                            },
                                          ],
                                        })
                                      }
                                      onRemove={(imageIndex) =>
                                        handleRemoveVariantImage(variantIndex, imageIndex)
                                      }
                                    />
                                  </div>
                                </Accordion.Content>
                              </Accordion.Item>
                            );
                          })}
                        </Accordion>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
    </div>
  );
}
