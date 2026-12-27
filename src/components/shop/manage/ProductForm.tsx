"use client";

import { FaArrowLeft, FaPlus, FaSave } from "react-icons/fa";
import { ProductInput, ProductType } from "@/types/shop/product";
import { Category } from "@/types/shop/category";
import { Button, ColorfulText } from "@neiist/ui";
import styles from "@/styles/components/shop/manage/ProductForm.module.css";
import type { Dictionary } from "@/i18n/dictionaries";

import { useProductForm } from "@/hooks/shop/manage/product-form/useProductForm";
import { BasicsSection } from "./product-form/BasicsSection";
import { TypeChannelsSection } from "./product-form/TypeChannelsSection";
import { StockSection } from "./product-form/StockSection";
import { VariantsSection } from "./product-form/VariantsSection";
import { DeliveryAndSizeGuideSection } from "./product-form/DeliveryAndSizeGuideSection";
import { ImagesSection } from "./product-form/ImagesSection";

export interface ProductFormProps {
  product?: ProductInput;
  isEdit?: boolean;
  onBackAction?: () => void;
  backHref?: string;
  categories: Category[];
  dict: Dictionary["shop"]["product_form"];
}

export default function ProductForm({
  product,
  isEdit = false,
  onBackAction,
  backHref = "/shop/manage",
  categories,
  dict,
}: ProductFormProps) {
  const {
    form,
    updateForm,
    categoryOptions,
    handleCategoryCreate,
    productImages,
    setProductImages,
    variantDefinitions,
    setVariantDefinitions,
    variants,
    setVariants,
    groupImages,
    setGroupImages,
    hasVariants,
    totalVariantStock,
    allGlobalImages,
    uploading,
    handleSubmit,
    router,
  } = useProductForm({
    product,
    isEdit,
    backHref,
    categories,
    dict,
  });

  return (
    <div className={styles.container}>
      <form onSubmit={handleSubmit}>
        <div className={styles.header}>
          <Button
            type="button"
            variant="ghost"
            color="neutral"
            className={styles.headerBack}
            onClick={onBackAction ?? (() => router.push(backHref))}>
            <FaArrowLeft /> {dict.back}
          </Button>
          <ColorfulText className={styles.title} text={isEdit ? dict.title_edit : dict.title_new} />
          <Button
            type="submit"
            variant="solid"
            color="primary"
            className={styles.headerSave}
            disabled={uploading}
            loading={uploading}>
            {isEdit ? <FaSave /> : <FaPlus />}
            {uploading ? dict.saving : isEdit ? dict.save_changes : dict.create_product}
          </Button>
        </div>

        <div className={styles.grid}>
          <div className={styles.sectionCol}>
            <BasicsSection
              name={form.name}
              description={form.description}
              category={form.category}
              price={form.price}
              unitCost={form.unit_cost}
              categoryOptions={categoryOptions}
              onUpdate={updateForm}
              onCategoryCreate={handleCategoryCreate}
              dict={dict}
            />

            <TypeChannelsSection
              productType={form.product_type}
              channels={form.channels}
              isEdit={isEdit}
              onUpdate={updateForm}
            />

            <StockSection
              stockType={form.stock_type}
              stockQuantity={form.stock_quantity}
              orderStart={form.order_start}
              orderDeadline={form.order_deadline}
              hasVariants={hasVariants}
              totalVariantStock={totalVariantStock}
              productType={form.product_type}
              channels={form.channels}
              uploading={uploading}
              onUpdate={updateForm}
              dict={dict}
            />
          </div>

          <div className={styles.sectionCol}>
            <VariantsSection
              variantDefinitions={variantDefinitions}
              setVariantDefinitions={setVariantDefinitions}
              variants={variants}
              setVariants={setVariants}
              groupImages={groupImages}
              setGroupImages={setGroupImages}
              hasVariants={hasVariants}
              basePrice={form.price}
              stockType={form.stock_type}
              dict={dict}
            />

            {form.product_type === ProductType._MERCHANDISE && (
              <DeliveryAndSizeGuideSection
                estimatedDelivery={form.estimated_delivery}
                sizeGuide={form.size_guide}
                onUpdateDelivery={(estimated_delivery) => updateForm({ estimated_delivery })}
                onUpdateSizeGuide={(size_guide) => updateForm({ size_guide })}
                dict={dict}
              />
            )}

            <ImagesSection
              productImages={productImages}
              setProductImages={setProductImages}
              allGlobalImages={allGlobalImages}
              dict={dict}
            />
          </div>
        </div>
      </form>
    </div>
  );
}
