export interface ImportStats {
    processed: number;
    inserted: number;
    skipped: number;
    rejected: number;
}

export const BATCH_SIZE = 500;

export interface CsvOrder {
    order_id: string;
    customer_id: string;
    order_date: string;
    order_amount: string;
    status: string;
}