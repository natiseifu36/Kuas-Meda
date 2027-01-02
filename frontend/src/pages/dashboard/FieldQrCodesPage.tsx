import React, { useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, Empty, Spin, message } from "antd";
import { PrinterOutlined, ReloadOutlined } from "@ant-design/icons";
import { getFields, Field } from "../../services/field.service";

const bookingUrl = (id: string) => `${window.location.origin}/booknow?fieldId=${encodeURIComponent(id)}`;
const qrUrl = (id: string) => `https://quickchart.io/qr?size=420&margin=2&text=${encodeURIComponent(bookingUrl(id))}`;

const FieldQrCodesPage: React.FC = () => {
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const approvedFields = useMemo(() => fields.filter((field) => field.onboardingStatus === "APPROVED"), [fields]);

  const load = async () => {
    setLoading(true);
    try { setFields(await getFields()); }
    catch (error: any) { message.error(error.response?.data?.message || "Could not load fields."); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          body { background: white !important; }
          .qr-print-controls, .qr-print-help { display: none !important; }
          .qr-print-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12mm !important; }
          .qr-print-card { break-inside: avoid; border: 1px solid #d1d5db !important; box-shadow: none !important; color: #111827 !important; }
          .qr-print-card img { width: 58mm !important; height: 58mm !important; }
        }
      `}</style>
      <div className="qr-print-controls flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h2 className="text-2xl font-semibold">Field Booking QR Codes</h2><p className="text-sm text-gray-500">Print these codes and display each one at its matching field.</p></div>
        <div className="flex flex-wrap gap-2">
          <Button icon={<ReloadOutlined />} onClick={() => void load()}>Refresh</Button>
          <Button type="primary" icon={<PrinterOutlined />} disabled={!approvedFields.length} onClick={() => window.print()}>Download / Print PDF</Button>
        </div>
      </div>
      <Alert className="qr-print-help" type="info" showIcon message="Only approved fields are included." description="Choose “Save as PDF” in your browser’s print destination to download a PDF. Newly approved fields appear after Refresh." />
      <Spin spinning={loading}>
        {approvedFields.length ? (
          <div className="qr-print-grid grid grid-cols-1 gap-4 sm:grid-cols-2">
            {approvedFields.map((field) => (
              <Card key={field.id} className="qr-print-card text-center">
                <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-green-700">Kuas-Meda • Scan to Book</div>
                <h3 className="text-xl font-bold">{field.field_name}</h3>
                <p className="mb-3 text-sm text-gray-500">{field.field_location}</p>
                <img src={qrUrl(field.id)} alt={`Booking QR code for ${field.field_name}`} className="mx-auto h-52 w-52 rounded bg-white p-2" />
                <p className="mt-3 text-sm font-semibold">Scan to book this field</p>
                <p className="mt-1 break-all text-xs text-gray-500">{bookingUrl(field.id)}</p>
              </Card>
            ))}
          </div>
        ) : !loading ? <Empty description="No approved fields have QR codes yet." /> : null}
      </Spin>
    </div>
  );
};

export default FieldQrCodesPage;
