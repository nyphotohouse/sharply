"use client";

import { useTranslations } from "next-intl";
import {
  formatDisplayPrice,
  PRICE_FALLBACK_TEXT,
} from "~/lib/mapping/price-map";
import {
  getDisplayPrice,
  type ExchangeRates,
  type PriceMarket,
} from "~/lib/pricing/display-price";
import { usePriceView } from "~/lib/pricing/use-price-view";
import type { GearItem } from "~/types/gear";
import { ApproximatePriceText } from "./approximate-price-text";
import { AddMissingPriceModal } from "./add-missing-price-modal";

type GearPriceInput = Pick<
  GearItem,
  | "usedPriceProjection"
  | "mpbMaxPriceUsdCents"
  | "msrpNowUsdCents"
  | "msrpAtLaunchUsdCents"
>;

type GearPriceDisplayProps = {
  priceInput: GearPriceInput;
  gearId: string;
  slug: string;
  initialMarket: PriceMarket;
  initialExchangeRates?: ExchangeRates | null;
};

export function GearPriceDisplay({
  priceInput,
  gearId,
  slug,
  initialMarket,
  initialExchangeRates,
}: GearPriceDisplayProps) {
  const t = useTranslations("gearDetail");
  const priceView = usePriceView(initialMarket, initialExchangeRates);
  const price = getDisplayPrice(priceInput, priceView);
  const priceDisplay = formatDisplayPrice(price, {
    style: "short",
    locale: priceView.locale,
  });

  return (
    <div className="mt-2 text-lg font-semibold sm:text-2xl">
      {priceDisplay === PRICE_FALLBACK_TEXT ? (
        <AddMissingPriceModal
          gearId={gearId}
          slug={slug}
          market={priceView.market}
        />
      ) : (
        <>
          <ApproximatePriceText value={priceDisplay} />
          <span className="text-muted-foreground ml-2 text-sm font-normal sm:text-lg">
            [{t(price.condition === "USED" ? "priceUsed" : "priceMsrp")}]
          </span>
        </>
      )}
    </div>
  );
}
