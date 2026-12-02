export interface FinancialProduct {
  id: string;
  name: string;
  description: string;
  logo: string;
  date_release: string;
  date_revision: string;
}

export type CreateFinancialProductDto = FinancialProduct;

export type UpdateFinancialProductDto = Partial<Omit<FinancialProduct, 'id'>> & {
  id: string;
};

