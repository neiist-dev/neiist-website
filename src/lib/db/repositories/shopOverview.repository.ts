import { db_query } from "@/lib/db/connection";
import { OverviewDbProduct, ShopOverviewData } from "@/types/shop/overview";
import { DB_PAYMENT_FEE_RULES } from "@/types/shop/payment";

export const getShopOverview = async (filters: {
  from?: Date;
  to?: Date;
  productKeys?: string[];
}): Promise<ShopOverviewData> => {
  const {
    rows: [row],
  } = await db_query<ShopOverviewData>(
    `SELECT * FROM neiist.get_shop_overview($1::TIMESTAMPTZ, $2::TIMESTAMPTZ, $3::TEXT[], $4::JSONB)`,
    [
      filters.from ? filters.from.toISOString() : null,
      filters.to ? filters.to.toISOString() : null,
      filters.productKeys?.length ? filters.productKeys : null,
      JSON.stringify(DB_PAYMENT_FEE_RULES),
    ]
  );

  return row;
};

export const getShopOverviewProducts = async (): Promise<OverviewDbProduct[]> => {
  const { rows } = await db_query<OverviewDbProduct>(
    `SELECT * FROM neiist.get_shop_overview_products()`
  );
  return rows.sort((a, b) => a.product_name.localeCompare(b.product_name));
};
