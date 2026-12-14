import { Product } from "./Product";

export interface PriceListItem {
  id: number;
  priceListId: number;
  itemNumber: number;
  productId: number;
  product?: Product;
  regularPrice: number;
  negotiatedPrice: number;
  discountPercentage: number;
  deliveryDays: number;
  comments?: string;
}

export interface PriceList {
  id: number;
  companyId: number;
  customerId?: number;
  customerName: string;
  name: string;
  code: string;
  paymentTermsDays: number;
  validityMonths: number;
  isDefault: boolean;
  isActive: boolean;
  items: PriceListItem[];
}
