"use client";

import { Field, Select, Checkbox } from "@neiist/ui";
import { FaLayerGroup } from "react-icons/fa";
import { ProductType, ProductChannel, StockType } from "@/types/shop/product";
import styles from "@/styles/components/shop/manage/ProductForm.module.css";

interface TypeChannelsSectionProps {
  productType: ProductType;
  channels: ProductChannel[];
  isEdit?: boolean;
  onUpdate: (_updates: {
    product_type?: ProductType;
    channels?: ProductChannel[];
    stock_type?: StockType;
  }) => void;
}

export function TypeChannelsSection({
  productType,
  channels,
  isEdit = false,
  onUpdate,
}: TypeChannelsSectionProps) {
  const handleProductTypeChange = (value: string) => {
    const nextProductType = value as ProductType;
    if (nextProductType === ProductType._FOOD_DRINK) {
      onUpdate({
        product_type: nextProductType,
        channels: ["fast-pos"],
        stock_type: "untracked",
      });
      return;
    }
    onUpdate({ product_type: nextProductType });
  };

  const handleToggleChannel = (channel: ProductChannel, checked: boolean) => {
    const remaining = channels.filter((item) => item !== channel);
    const nextChannels = checked ? [...remaining, channel] : remaining;
    const fallbackChannel = channel === "fast-pos" ? "pos" : channel;

    onUpdate({
      channels: nextChannels.length > 0 ? nextChannels : [fallbackChannel],
      ...(channel === "fast-pos" && checked ? { stock_type: "untracked" } : {}),
    });
  };

  const isFoodDrink = productType === ProductType._FOOD_DRINK;

  return (
    <div className={styles.stackBlock}>
      <div className={styles.sectionTitle}>
        <FaLayerGroup /> Tipo & Canais de Venda
      </div>

      <Field label="Tipo de Produto">
        <Select
          options={[
            { label: "Artigo / Merchandising", value: ProductType._MERCHANDISE },
            { label: "Comida & Bebida / Festival", value: ProductType._FOOD_DRINK },
          ]}
          value={productType}
          disabled={isEdit}
          onChange={handleProductTypeChange}
        />
      </Field>

      <Field label="Canais de Venda Disponíveis">
        <div className={styles.channelRow}>
          <Checkbox
            label="Loja Online (Web)"
            checked={channels.includes("web")}
            disabled={isFoodDrink}
            onChange={(e) => handleToggleChannel("web", e.target.checked)}
          />
          <Checkbox
            label="Balcão Presencial (POS)"
            checked={channels.includes("pos")}
            disabled={isFoodDrink}
            onChange={(e) => handleToggleChannel("pos", e.target.checked)}
          />
          <Checkbox
            label="Balcão Rápido (Fast POS)"
            checked={channels.includes("fast-pos")}
            disabled={isFoodDrink}
            onChange={(e) => handleToggleChannel("fast-pos", e.target.checked)}
          />
        </div>
      </Field>
    </div>
  );
}
