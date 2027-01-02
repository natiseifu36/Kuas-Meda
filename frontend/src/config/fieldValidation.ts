// frontend/src/config/fieldValidation.ts
import { RuleObject } from "antd/lib/form";

export const hourRule: RuleObject = {
  required: true,
  message: "Must be between 0 and 23",
  validator(_, value) {
    if (value === undefined || value === null)
      return Promise.reject("Required");
    if (!Number.isInteger(value) || value < 0 || value > 23) {
      return Promise.reject("Must be between 0 and 23");
    }
    return Promise.resolve();
  },
};

export const sizeRule: RuleObject = {
  required: true,
  message: "Size must be between 1 and 22",
  validator(_, value) {
    if (value === undefined || value === null)
      return Promise.reject("Required");
    if (!Number.isInteger(value) || value < 1 || value > 22) {
      return Promise.reject("Size must be between 1 and 22");
    }
    return Promise.resolve();
  },
};

export const priceRule: RuleObject = {
  required: true,
  message: "Price must be a positive whole number",
  validator(_, value) {
    if (value === undefined || value === null)
      return Promise.reject("Required");
    if (!Number.isInteger(value) || value <= 0) {
      return Promise.reject("Price must be a positive whole number");
    }
    return Promise.resolve();
  },
};

// Check if value is inside operating hours (circular safe)
export const isWithinRange = (start: number, end: number, value: number) => {
  if (start < end) {
    // Same-day
    return value > start && value < end;
  } else {
    // Overnight wrap
    return value > start || value < end;
  }
};

// Check if end is after start in circular timeline
export const isAfter = (start: number, end: number) => {
  if (start === end) return false;
  return true; // circular time always moves forward except equal
};

export const optionalHourRule: RuleObject = {
  required: false,
  validator(_, value) {
    if (value === undefined || value === null) return Promise.resolve();
    if (!Number.isInteger(value) || value < 0 || value > 23) {
      return Promise.reject("Must be between 0 and 23");
    }
    return Promise.resolve();
  },
};
