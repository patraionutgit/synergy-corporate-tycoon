/**
 * Purchases stub: swap in Google Play Billing / RevenueCat later; the game only
 * talks to this interface. Ads live in ads.ts.
 */

export interface Product {
  id: string;
  kind: 'stockOptions' | 'cosmetic';
  amount?: number;
  /** Localised price string from the store; empty until billing exists. */
  price: string;
}

export interface PurchaseService {
  listProducts(): Promise<Product[]>;
  purchase(productId: string): Promise<'purchased' | 'cancelled' | 'unavailable'>;
  isAvailable(): boolean;
}

const PRODUCTS: Product[] = [
  { id: 'so_small', kind: 'stockOptions', amount: 30, price: '' },
  { id: 'so_mid', kind: 'stockOptions', amount: 120, price: '' },
  { id: 'so_big', kind: 'stockOptions', amount: 400, price: '' },
  { id: 'mug', kind: 'cosmetic', price: '' },
  { id: 'plant', kind: 'cosmetic', price: '' },
  { id: 'desk', kind: 'cosmetic', price: '' },
];

/** MVP: billing not wired yet; nothing can be bought. */
export const purchaseService: PurchaseService = {
  async listProducts() {
    return PRODUCTS;
  },
  async purchase() {
    return 'unavailable';
  },
  isAvailable() {
    return false;
  },
};
