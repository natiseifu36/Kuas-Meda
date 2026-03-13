// frontend/src/pages/dashboard/IssuesPage.tsx
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Input, Button, Select, DatePicker, message } from "antd";
import dayjs from "dayjs";
import { createIssue } from "../../api/publicApi";

const { TextArea } = Input;
const { Option } = Select;

interface LocationState {
  fieldId?: string;
  fieldName?: string;
}

const IssuePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fieldId, setFieldId] = useState(state?.fieldId || "");
  const [fieldName, setFieldName] = useState(state?.fieldName|| "");
  const [date, setDate] = useState(dayjs());

  const handleSubmit = async () => {
    if (!title || !description || !fieldId) {
      message.error("Please fill in all required fields.");
      return;
    }

    try {
      await createIssue({
        title,
        description,
        fieldId,
        fieldName,
        date: date.format("YYYY-MM-DD"),
      });
      message.success("Issue submitted successfully!");
      navigate(-1); // go back
    } catch (err) {
      message.error("Failed to submit the issue.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 mt-12">
      <h1 className="text-3xl font-bold mb-6 text-center">
        Report an Issue {state?.fieldName && `for ${state.fieldName}`}
      </h1>

      <div className="bg-white dark:bg-slate-800 shadow-xl rounded-xl p-6 transition-colors duration-300 flex flex-col gap-4">
        <label className="font-semibold">Field ID</label>
        <Input
          value={fieldId}
          onChange={(e) => setFieldId(e.target.value)}
          placeholder="Enter field ID"
        />

        <label className="font-semibold">Issue Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter issue title"
        />

        <label className="font-semibold">Description</label>
        <TextArea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          placeholder="Describe the issue in detail"
        />

        <label className="font-semibold">Date of Issue</label>
        <DatePicker value={date} onChange={(d) => d && setDate(d)} />

        <Button
          type="primary"
          className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold mt-4"
          onClick={handleSubmit}
        >
          Submit Issue
        </Button>
      </div>
    </div>
  );
};

export default IssuePage;