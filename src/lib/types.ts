export type Profile = { id: string; name: string; email: string; role: 'owner' | 'staff'; active: boolean };
export type Paper = 'A5' | 'A4' | '80mm';
export type Settings = {
  name: string; name_mr: string; address: string; phone: string; gst_enabled: boolean; gst_rate: number; gstin: string;
  bill_note: string; default_days: number; wa_language: 'mr' | 'en'; bill_paper: Paper; slip_paper: Paper; next_bill_no: number; upi_id: string; last_backup_at: string | null;
};
export type Customer = { id: number; name: string; phone: string; address: string; note: string; created_at: string };
export type Values = Record<string, string>;
export type Measured = { set: string; sizes: Values; styles: Values };
export type MeasurementRow = { id: number; set_key: string; sizes: Values; styles: Values; created_at: string };
/** Only 'delivered' matters to the app. The others come from older records. */
export type Stage = 'cutting' | 'stitching' | 'trial' | 'ready' | 'delivered';
export type ItemSummary = { garment: string; description: string; quantity: number; stage: Stage };
export type Order = {
  id: number; bill_no: number; customer_id: number; order_date: string; trial_date: string | null; delivery_date: string;
  urgent: boolean; note: string; subtotal: number; discount: number; gst_rate: number; gst_amount: number; total: number;
  delivered_on: string | null; cancelled_at: string | null; customer_name: string; customer_phone: string; customer_address: string;
  paid: number; balance: number; items: ItemSummary[];
};
export type OrderItem = {
  id: number; order_id: number; garment: string; description: string; design_no: string; quantity: number; rate: number;
  amount: number; note: string; measurements: Measured[]; stage: Stage; karigar_id: number | null;
};
export type Payment = { id: number; amount: number; method: 'cash' | 'upi' | 'card'; kind: 'advance' | 'payment' | 'refund'; paid_on: string };
export type Karigar = { id: number; name: string; phone: string; active: boolean };
export type StyleOption = { id: number; field: string; label: string };
