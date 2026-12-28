// frontend/src/components/FieldList.tsx
import React from "react";
import { Form, Input, InputNumber, Button, Checkbox, Select, message } from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import {
  hourRule,
  optionalHourRule,
  sizeRule,
  priceRule,
  isWithinRange,
} from "../../config/fieldValidation";

const FieldList: React.FC = () => {
  const form = Form.useFormInstance();
  const useCurrentLocation = (index: number) => {
    if (!navigator.geolocation) {
      message.error("Location access is not supported by this device or browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const currentFields = form.getFieldValue("fields") || [];
        form.setFieldsValue({ fields: currentFields.map((field: any, fieldIndex: number) =>
          fieldIndex === index ? { ...field, field_latitude: Number(coords.latitude.toFixed(6)), field_longitude: Number(coords.longitude.toFixed(6)) } : field
        ) });
        message.success("Field coordinates added.");
      },
      () => message.error("Could not get this device's location. Enter the coordinates manually or leave them for admin assignment."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };
  return (
    <Form.List name="fields">
      {(fields, { add, remove }) => (
        <>
          {fields.map(({ key, name, ...restField }, index) => (
            <div
              key={key}
              className="relative bg-gray-50 dark:bg-slate-700 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 mb-6"
            >
              {/* Header */}
              <div className="flex justify-between items-center mb-6">
                <h4 className="text-lg font-semibold text-green-600 dark:text-green-400">
                  ⚽ Field {index + 1}
                </h4>

                {fields.length > 1 && (
                  <Button
                    danger
                    type="text"
                    icon={<MinusCircleOutlined />}
                    onClick={() => remove(name)}
                  >
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {/* Field Name */}
                <Form.Item
                  {...restField}
                  label="Field Name"
                  name={[name, "field_name"]}
                  rules={[{ required: true, message: "Field name required" }]}
                >
                  <Input
                    className="h-11 rounded-lg"
                    placeholder="e.g. Kuas Arena A"
                  />
                </Form.Item>

                {/* Location */}
                <Form.Item
                  {...restField}
                  label="Field Location (Address)"
                  name={[name, "field_location"]}
                  rules={[{ required: true, message: "Location required" }]}
                >
                  <Input
                    className="h-11 rounded-lg"
                    placeholder="e.g. Bole, Addis Ababa"
                  />
                </Form.Item>

                <Form.Item {...restField} label="Latitude (optional)" name={[name, "field_latitude"]}
                  dependencies={[[ "fields", name, "field_longitude" ]]}
                  rules={[
                    { type: "number", min: -90, max: 90, message: "Latitude must be between -90 and 90." },
                    ({ getFieldValue }) => ({ validator(_, value) {
                      const longitude = getFieldValue(["fields", name, "field_longitude"]);
                      return (value == null) === (longitude == null) ? Promise.resolve() : Promise.reject(new Error("Enter both latitude and longitude, or leave both blank."));
                    } }),
                  ]}>
                  <InputNumber className="w-full h-11 rounded-lg" placeholder="e.g. 8.9806" />
                </Form.Item>
                <Form.Item {...restField} label="Longitude (optional)" name={[name, "field_longitude"]}
                  dependencies={[[ "fields", name, "field_latitude" ]]}
                  rules={[
                    { type: "number", min: -180, max: 180, message: "Longitude must be between -180 and 180." },
                    ({ getFieldValue }) => ({ validator(_, value) {
                      const latitude = getFieldValue(["fields", name, "field_latitude"]);
                      return (value == null) === (latitude == null) ? Promise.resolve() : Promise.reject(new Error("Enter both latitude and longitude, or leave both blank."));
                    } }),
                  ]}>
                  <InputNumber className="w-full h-11 rounded-lg" placeholder="e.g. 38.7578" />
                </Form.Item>
                <div className="md:col-span-2">
                  <Button type="dashed" onClick={() => useCurrentLocation(name)}>Use this device's location for this field</Button>
                  <span className="ml-2 text-xs text-gray-500">Allow location access while at the football field.</span>
                </div>

                {/* Opening Time */}
                <Form.Item
                  {...restField}
                  label="Opening Hour"
                  name={[name, "opening_time"]}
                  rules={[hourRule]}
                >
                  <InputNumber
                    min={0}
                    max={23}
                    precision={0}
                    className="w-full h-11 rounded-lg"
                  />
                </Form.Item>

                {/* Closing Time */}
                <Form.Item
                  {...restField}
                  label="Closing Hour"
                  name={[name, "closing_time"]}
                  rules={[hourRule]}
                >
                  <InputNumber
                    min={0}
                    max={23}
                    className="w-full h-11 rounded-lg"
                  />
                </Form.Item>

                {/* Break Start */}
                <Form.Item
                  {...restField}
                  label="Break Start"
                  name={[name, "break_start"]}
                  dependencies={[
                    ["fields", name, "opening_time"],
                    ["fields", name, "closing_time"],
                    ["fields", name, "break_end"],
                  ]}
                  rules={[
                    optionalHourRule,
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const opening = getFieldValue([
                          "fields",
                          name,
                          "opening_time",
                        ]);
                        const closing = getFieldValue([
                          "fields",
                          name,
                          "closing_time",
                        ]);
                        const breakEnd = getFieldValue(["fields", name, "break_end"]);

                        if ((value == null) !== (breakEnd == null)) {
                          return Promise.reject(new Error("Enter both break start and break end, or leave both blank."));
                        }
                        if (value == null) return Promise.resolve();
                        if (!isWithinRange(opening, closing, value)) {
                          return Promise.reject(
                            new Error(
                              "Break start must be within operating hours",
                            ),
                          );
                        }

                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <InputNumber
                    min={0}
                    max={23}
                    className="w-full h-11 rounded-lg"
                  />
                </Form.Item>

                {/* Break End */}
                <Form.Item
                  {...restField}
                  label="Break End"
                  name={[name, "break_end"]}
                  dependencies={[
                    ["fields", name, "break_start"],
                    ["fields", name, "closing_time"],
                  ]}
                  rules={[
                    optionalHourRule,
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const breakStart = getFieldValue([
                          "fields",
                          name,
                          "break_start",
                        ]);
                        const closing = getFieldValue([
                          "fields",
                          name,
                          "closing_time",
                        ]);

                        if ((value == null) !== (breakStart == null)) {
                          return Promise.reject(new Error("Enter both break start and break end, or leave both blank."));
                        }
                        if (value == null) return Promise.resolve();
                        if (!isWithinRange(breakStart, closing, value)) {
                          return Promise.reject(
                            new Error("Break end must be after break start"),
                          );
                        }

                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <InputNumber
                    min={0}
                    max={23}
                    className="w-full h-11 rounded-lg"
                  />
                </Form.Item>

                {/* Field Size */}
                <Form.Item
                  {...restField}
                  label="Field Size (Players)"
                  name={[name, "size"]}
                  rules={[sizeRule]}
                >
                  <InputNumber
                    min={1}
                    max={22}
                    precision={0}
                    className="w-full h-11 rounded-lg"
                  />
                </Form.Item>

                {/* Capacity */}
                <Form.Item
                  {...restField}
                  label="Maximum Capacity (Persons)"
                  name={[name, "capacity"]}
                  rules={[{ required: true, message: "Capacity is required" }, { type: "integer", min: 1, message: "Capacity must be a positive whole number" }]}
                >
                  <InputNumber
                    min={1}
                    max={1000}
                    precision={0}
                    className="w-full h-11 rounded-lg"
                    placeholder="e.g. 6"
                  />
                </Form.Item>

                {/* Require explicit Yes/No values for every facility on every field. */}
                <Form.Item {...restField} label="Working Floodlights" name={[name, "hasFloodlights"]}
                  rules={[{ required: true, message: "Select Yes or No for working floodlights." }]}>
                  <Select placeholder="Select Yes or No" options={[{ label: "Yes", value: true }, { label: "No", value: false }]} />
                </Form.Item>
                <Form.Item {...restField} label="Shower Facilities" name={[name, "hasShower"]}
                  rules={[{ required: true, message: "Select Yes or No for shower facilities." }]}>
                  <Select placeholder="Select Yes or No" options={[{ label: "Yes", value: true }, { label: "No", value: false }]} />
                </Form.Item>
                <Form.Item {...restField} label="Locker Room" name={[name, "hasLockerRoom"]}
                  rules={[{ required: true, message: "Select Yes or No for a locker room." }]}>
                  <Select placeholder="Select Yes or No" options={[{ label: "Yes", value: true }, { label: "No", value: false }]} />
                </Form.Item>

                <Form.Item {...restField} label="Slot Division (minutes)" name={[name, "slotDurationMinutes"]}
                  initialValue={60} rules={[{ required: true }, { type: "number", min: 15, max: 180, message: "Choose 15–180 minutes." }]}>
                  <Select options={[15, 20, 30, 45, 60, 90, 120, 180].map((value) => ({ value, label: `${value} minutes` }))} />
                </Form.Item>
                <Form.Item {...restField} label="Minimum Consecutive Slots" name={[name, "minBookingSlots"]}
                  initialValue={1} rules={[{ required: true }, { type: "integer", min: 1, max: 24 }]}>
                  <InputNumber min={1} max={24} precision={0} className="w-full h-11 rounded-lg" />
                </Form.Item>
                <Form.Item {...restField} label="Maximum Consecutive Slots" name={[name, "maxBookingSlots"]}
                  initialValue={4} dependencies={[[ "fields", name, "minBookingSlots" ]]}
                  rules={[{ required: true }, { type: "integer", min: 1, max: 24 }, ({ getFieldValue }) => ({
                    validator(_, value) {
                      const minimum = getFieldValue(["fields", name, "minBookingSlots"]) || 1;
                      return value >= minimum ? Promise.resolve() : Promise.reject(new Error("Maximum must be at least the minimum."));
                    }
                  })]}>
                  <InputNumber min={1} max={24} className="w-full h-11 rounded-lg" />
                </Form.Item>

                {/* Price */}
                <Form.Item
                  {...restField}
                  label="Price Per Hour"
                  name={[name, "price"]}
                  rules={[priceRule]}
                >
                  <InputNumber
                    min={1}
                    precision={0}
                    className="w-full h-11 rounded-lg"
                  />
                </Form.Item>
              </div>
            </div>
          ))}

          <Form.Item>
            <Button
              type="dashed"
              onClick={() => add({ slotDurationMinutes: 60, minBookingSlots: 1, maxBookingSlots: 4 })}
              block
              icon={<PlusOutlined />}
              className="h-12 rounded-xl font-semibold text-green-600 border-green-500 hover:bg-green-50 dark:hover:bg-slate-600"
            >
              + Add Another Field
            </Button>
          </Form.Item>
        </>
      )}
    </Form.List>
  );
};

export default FieldList;
