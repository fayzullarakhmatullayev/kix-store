// Copied word for word from the wix-headless-kit storefront template
// (@wix/agent-skills › wix-headless-templates/storefront/app/wix/storefront/types.ts),
// so mock data has the exact shape the kit's data layer returns. The kit's storefront is now
// deployed (plan 06): new code imports from src/wix/storefront/types; pages move off this file and
// src/data/mock.ts in their own plans, then this file is deleted.

export type Availability = "IN_STOCK" | "OUT_OF_STOCK" | "PARTIALLY_OUT_OF_STOCK";

/** A product as a listing/grid tile needs it. */
export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  /**
   * The price the buyer pays for the cheapest variant, formatted (an automatic discount already
   * applied). When `price !== maxPrice` the product is a RANGE — render "price – maxPrice".
   */
  price: string;
  /** Highest variant price, formatted — differs from `price` when variants are priced differently. */
  maxPrice: string;
  /**
   * The cheapest variant is discounted AND variants are priced differently: the discounted
   * maximum is unknown until the PDP loads the variants, so render "From {price}" (no maxPrice,
   * no struck price). `maxPrice` equals `price` then.
   */
  fromPrice: boolean;
  /**
   * Struck "was" price, formatted; null when not on sale — and ALWAYS null for a range (a lone
   * struck minimum beside a range claims a saving that may not apply to the variant picked).
   */
  compareAtPrice: string | null;
  /** Names of the automatic discount rules applying to this product ("Summer sale") — render under the price; [] when none. */
  discountNames: string[];
  /** Price per unit of the cheapest variant as Wix formats it ("€2.50 / 100 g"); null when the product isn't sold by unit. */
  pricePerUnit: string | null;
  /** The primary merchant ribbon ("New", "Best Seller"); null when none. Same as ribbons[0]. */
  ribbon: string | null;
  /** EVERY merchant ribbon, primary first ("New", "Sale") — render all of them, one shared style. */
  ribbons: string[];
  /** The cheapest variant's id — what a direct add sends for a product with no options; null when unknown. */
  minPriceVariantId: string | null;
  availability: Availability;
  /** OUT_OF_STOCK but pre-orderable — label "Pre-order", not "Sold out". */
  preorder: boolean;
  /** The product sells as a subscription (recurring plans) — the tile routes to the PDP, where the plan is picked. */
  hasSubscriptions: boolean;
  /** Resolved https URL of the main image ("" when the product has none). */
  imageUrl: string;
  /** Resolved https URL of the second gallery image ("" when there is only one). */
  hoverImageUrl: string;
  /** e.g. "2 colors · 3 sizes"; "" for a single-variant product. */
  optionsSummary: string;
  /**
   * Hex colors of a color option's visible choices, catalog order — render as small dots on the
   * tile (a preview, not a picker: selection happens in QuickAdd or on the PDP). [] when none.
   */
  swatches: string[];
  /** True when the product can be added to the cart with no choices (single variant, in stock, no subscription plans). */
  quickAddable: boolean;
}

export interface Breadcrumb {
  id: string;
  name: string;
  slug: string;
}


export interface Category {
  id: string;
  slug: string;
  name: string;
  /** Plain-text description when the merchant wrote one; "" otherwise. */
  description: string;
  /** The category's own image, resolved to an https URL; "" when none. */
  imageUrl: string;
  /** The parent category's id; null for a top-level category. */
  parentId: string | null;
  /** Position among its siblings (the merchant's order). */
  index: number;
  /** Products directly in this category (not in its subcategories); null when unknown. */
  productCount: number | null;
  /** Ancestors, top-level first — only filled by fetchCategoryBySlug; [] elsewhere. */
  breadcrumbs: Breadcrumb[];
}

