export interface Product {
  ID: number;
  Code: string;
  Name: string;
  Description: string;
  Price: number;
  Unit: number;
  PackageUnit?: string;
  Category: string;
  IsService: boolean;
  TaxRate?: number;
  TrackInventory?: boolean;
  InitialStock: number;
  MinStock: number;
  CustomAttributes?: Record<string, string>;
  CreatedAt: Date;
}
