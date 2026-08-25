import type { Schema } from "./types";

export const supplierSchema: Schema = {
  name: "取引先マスター",
  columns: [
    {
      name: "partner_code",
      label: "取引先コード",
      required: true,
      type: "text",
      maxLength: 10,
      pattern: /^[A-Za-z0-9]+$/,
    },
    {
      name: "partner_name",
      label: "取引先名",
      required: true,
      type: "text",
      maxLength: 100,
    },
    {
      name: "postal_code",
      label: "郵便番号",
      required: false,
      type: "postalCode",
    },
    {
      name: "address",
      label: "住所",
      required: false,
      type: "text",
      maxLength: 200,
    },
    {
      name: "phone",
      label: "電話番号",
      required: false,
      type: "phone",
    },
    {
      name: "email",
      label: "メールアドレス",
      required: false,
      type: "email",
    },
    {
      name: "start_date",
      label: "取引開始日",
      required: false,
      type: "date",
    },
    {
      name: "amount",
      label: "取引金額",
      required: false,
      type: "number",
    },
  ],
};
