export interface ClientContact {
  id?: number;
  name: string;
  role?: string;
  email: string;
  phone: string;
  isPrimary: boolean;
}

export interface Client {
  ID: number;
  Name: string;
  Email: string;
  Phone: string;
  PersonType?: "natural" | "juridica";
  Company?: string;
  Address?: string;
  TaxID?: string;
  Contacts?: ClientContact[];
  CreatedAt: Date;
}
