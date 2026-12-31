// Purely synthetic sample dataset for previewing the studio without uploading files.
export function buildSampleMeeshoData() {
  const salesRows = [
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1001', hsn_code: '7117', quantity: 2, gst_rate: 3, total_taxable_sale_value: 1120.55, tax_amount: 33.62, total_invoice_value: 1154.17, taxable_shipping: 90, end_customer_state_new: 'TAMIL NADU', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1002', hsn_code: '830629', quantity: 3, gst_rate: 5, total_taxable_sale_value: 2450.25, tax_amount: 122.51, total_invoice_value: 2572.76, taxable_shipping: 180, end_customer_state_new: 'TAMIL NADU', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1003', hsn_code: '7117', quantity: 1, gst_rate: 3, total_taxable_sale_value: 890.00, tax_amount: 26.70, total_invoice_value: 916.70, taxable_shipping: 75, end_customer_state_new: 'KARNATAKA', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1004', hsn_code: '330741', quantity: 4, gst_rate: 5, total_taxable_sale_value: 1940.80, tax_amount: 97.04, total_invoice_value: 2037.84, taxable_shipping: 160, end_customer_state_new: 'ANDHRA PRADESH', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1005', hsn_code: '830629', quantity: 2, gst_rate: 5, total_taxable_sale_value: 1320.00, tax_amount: 66.00, total_invoice_value: 1386.00, taxable_shipping: 120, end_customer_state_new: 'MAHARASHTRA', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1006', hsn_code: '7117', quantity: 1, gst_rate: 3, total_taxable_sale_value: 640.00, tax_amount: 19.20, total_invoice_value: 659.20, taxable_shipping: 50, end_customer_state_new: 'KERALA', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1007', hsn_code: '7117', quantity: 1, gst_rate: 3, total_taxable_sale_value: 210.00, tax_amount: 6.30, total_invoice_value: 216.30, taxable_shipping: 35, end_customer_state_new: 'ANDAMAN & NICOBAR ISLANDS', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1008', hsn_code: '830629', quantity: 1, gst_rate: 5, total_taxable_sale_value: 980.40, tax_amount: 49.02, total_invoice_value: 1029.42, taxable_shipping: 80, end_customer_state_new: 'TELANGANA', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'S1009', hsn_code: '7117', quantity: 1, gst_rate: 3, total_taxable_sale_value: 150.00, tax_amount: 4.50, total_invoice_value: 154.50, taxable_shipping: 25, end_customer_state_new: 'RAJASTHAN', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
  ];

  const returnRows = [
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'R1001', hsn_code: '830629', quantity: 1, gst_rate: 5, total_taxable_sale_value: 450.25, tax_amount: 22.51, total_invoice_value: 472.76, taxable_shipping: 40, end_customer_state_new: 'TAMIL NADU', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
    { sup_name: 'Demo Crafts Store', gstin: '33AAAAA0000A1Z5', sub_order_num: 'R1002', hsn_code: '7117', quantity: 1, gst_rate: 3, total_taxable_sale_value: 280.00, tax_amount: 8.40, total_invoice_value: 288.40, taxable_shipping: 35, end_customer_state_new: 'RAJASTHAN', eco_tcs_gstin: '33AARCM9332R1CV', financial_year: 2026, month_number: 11 },
  ];

  return {
    sales: { rows: salesRows, fileName: 'tcs_sales.xlsx (Sample)', sheetName: 'Sample', kind: 'sales' },
    returns: { rows: returnRows, fileName: 'tcs_sales_return.xlsx (Sample)', sheetName: 'Sample', kind: 'returns' },
    extraFiles: [],
    sourceFileName: 'sample_meesho_demo.zip',
  };
}
