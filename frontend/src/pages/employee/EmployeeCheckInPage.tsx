import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Descriptions, Input, List, Space, Tag, Typography, message } from "antd";
import { LogoutOutlined, CameraOutlined, StopOutlined, QrcodeOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import baseAPI from "../../api/baseAPI";
import { useLoginStore } from "../../store/loginStore";

interface AssignedField {
  id: string;
  field_name: string;
  field_location: string;
}

interface CheckInResult {
  message: string;
  booking: {
    id: string;
    status: string;
    customerFullName: string;
    customerPhone: string;
    date: string;
  };
  field: { id: string; name: string; location: string };
  slots: Array<{ startTime: string; endTime: string }>;
  checkedInAt: string;
}

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorInstance {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats: string[] }): BarcodeDetectorInstance;
}

export default function EmployeeCheckInPage() {
  const user = useLoginStore((state) => state.user);
  const logout = useLoginStore((state) => state.logout);
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const scanningRef = useRef(false);
  const verifyingRef = useRef(false);

  const [fields, setFields] = useState<AssignedField[]>([]);
  const [fieldsLoading, setFieldsLoading] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [payload, setPayload] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);

  const stopCamera = useCallback(() => {
    scanningRef.current = false;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    let active = true;
    baseAPI.get<AssignedField[]>("/employee/fields")
      .then((response) => { if (active) setFields(response.data); })
      .catch((error: any) => message.error(error.response?.data?.message || "Could not load assigned fields."))
      .finally(() => { if (active) setFieldsLoading(false); });
    return () => { active = false; stopCamera(); };
  }, [stopCamera]);

  const verifyQr = useCallback(async (rawValue: string) => {
    if (verifyingRef.current) return;
    verifyingRef.current = true;
    setVerifying(true);
    setResult(null);
    setPayload(rawValue);
    try {
      const response = await baseAPI.post<CheckInResult>("/employee/check-in", { payload: rawValue });
      setResult(response.data);
      setPayload("");
      message.success("Booking checked in. Its status is now In Progress.");
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not check in this booking.");
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    setResult(null);
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
    if (!Detector) {
      setCameraError("Camera QR scanning is not supported by this browser. Use the manual QR text field below or open this page in a supported Chrome-based browser.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is unavailable. Open this page over HTTPS and allow camera permission.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      if (!videoRef.current) throw new Error("Camera preview is unavailable.");
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const detector = new Detector({ formats: ["qr_code"] });
      scanningRef.current = true;
      setCameraActive(true);

      const scanFrame = async () => {
        const video = videoRef.current;
        if (!scanningRef.current || !video) return;
        if (video.readyState >= 2 && !verifyingRef.current) {
          try {
            const detected = await detector.detect(video);
            const value = detected.find((item) => item.rawValue)?.rawValue;
            if (value) {
              scanningRef.current = false;
              stopCamera();
              await verifyQr(value);
              return;
            }
          } catch {
            // Keep the camera running; an occasional frame may not be decodable.
          }
        }
        if (scanningRef.current) {
          frameRef.current = requestAnimationFrame(() => { void scanFrame(); });
        }
      };
      frameRef.current = requestAnimationFrame(() => { void scanFrame(); });
    } catch (error) {
      stopCamera();
      const detail = error instanceof Error ? error.message : "Camera permission was denied.";
      setCameraError("Could not start the camera. Check camera permission and try again. " + detail);
    }
  };

  const handleLogout = () => {
    stopCamera();
    logout();
    navigate("/login", { replace: true });
  };

  const formatTime = (value: string) => new Date(value).toLocaleString("en-GB", {
    timeZone: "Africa/Addis_Ababa",
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-5 dark:bg-slate-950 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="flex items-center justify-between gap-3">
          <div>
            <Typography.Title level={2} className="!mb-1">Customer Check-In</Typography.Title>
            <Typography.Text type="secondary">Signed in as {user?.name || user?.email || "Employee"}</Typography.Text>
          </div>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>Logout</Button>
        </header>

        <Card>
          <Space direction="vertical" size="middle" className="w-full">
            <div>
              <Typography.Title level={4} className="!mb-1">Scan the customer's email QR</Typography.Title>
              <Typography.Text type="secondary">Scan the booking confirmation QR when the customer arrives. A valid scan records the check-in and changes the booking to In Progress.</Typography.Text>
            </div>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={cameraActive ? "w-full max-h-96 rounded-lg bg-black object-contain" : "hidden"}
            />
            <Space wrap>
              {!cameraActive ? (
                <Button type="primary" icon={<CameraOutlined />} onClick={() => void startCamera()} loading={verifying}>
                  Open Camera Scanner
                </Button>
              ) : (
                <Button danger icon={<StopOutlined />} onClick={stopCamera}>Stop Scanner</Button>
              )}
              {verifying && <Typography.Text type="secondary">Verifying booking…</Typography.Text>}
            </Space>
            {cameraError && <Alert type="warning" showIcon message={cameraError} />}
            <div className="border-t pt-4 dark:border-slate-700">
              <Typography.Text strong>Manual QR fallback</Typography.Text>
              <Input.Search
                className="mt-2"
                value={payload}
                onChange={(event) => setPayload(event.target.value)}
                onSearch={(value) => void verifyQr(value)}
                placeholder="Paste or enter the scanned QR text"
                enterButton={<><QrcodeOutlined /> Check In</>}
                loading={verifying}
                disabled={verifying}
              />
            </div>
          </Space>
        </Card>

        {result && (
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <Typography.Title level={4} className="!mb-0">Customer checked in</Typography.Title>
              <Tag color="processing">In Progress</Tag>
            </div>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Booking reference">{result.booking.id}</Descriptions.Item>
              <Descriptions.Item label="Customer">{result.booking.customerFullName}</Descriptions.Item>
              <Descriptions.Item label="Phone">{result.booking.customerPhone}</Descriptions.Item>
              <Descriptions.Item label="Field">{result.field.name}</Descriptions.Item>
              <Descriptions.Item label="Location">{result.field.location}</Descriptions.Item>
              <Descriptions.Item label="Booking time">
                {result.slots.map((slot) => formatTime(slot.startTime) + " – " + new Date(slot.endTime).toLocaleTimeString("en-GB", { timeZone: "Africa/Addis_Ababa", hour: "2-digit", minute: "2-digit" })).join(", ")}
              </Descriptions.Item>
              <Descriptions.Item label="Checked in at">{formatTime(result.checkedInAt)}</Descriptions.Item>
            </Descriptions>
          </Card>
        )}

        <Card title="Your assigned fields" loading={fieldsLoading}>
          {fields.length ? (
            <List
              dataSource={fields}
              rowKey="id"
              renderItem={(field) => (
                <List.Item>
                  <List.Item.Meta title={field.field_name} description={field.field_location} />
                </List.Item>
              )}
            />
          ) : (
            <Typography.Text type="secondary">No approved fields are assigned to this employee account.</Typography.Text>
          )}
        </Card>
      </div>
    </main>
  );
}
