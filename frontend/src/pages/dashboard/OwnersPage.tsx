// frontend/src/pages/dashboard/OwnersPage.tsx
import React, { useEffect } from "react";
import { useDashboardStore } from "../../store/useDashboardStore";
import { Link } from "react-router-dom";

export default function OwnersPage() {
  const { owners, fetchDashboard, approveOwner, rejectOwner, loading } =
    useDashboardStore();
 
  useEffect(() => {
    fetchDashboard();
  }, []);

  // Show loading when owners is undefined or still loading
  if (!owners || loading) {
    return <div className="p-6">Loading owners...</div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Pending Owners</h1>

      <Link to="/dashboard" className="text-blue-500 mb-4 inline-block">
        ← Back to Dashboard
      </Link>

      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 shadow-sm rounded-lg">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-3 px-6 text-left">Name</th>
              <th className="py-3 px-6 text-left">Registered</th>
              <th className="py-3 px-6 text-left">Status</th>
              <th className="py-3 px-6 text-left">Actions</th>
            </tr>
          </thead>

          <tbody>
            {(owners.pendingList ?? []).map((owner) => (
              <tr key={owner.id} className="border-t hover:bg-gray-50">
                <td className="py-3 px-6">{owner.full_name}</td>
                <td className="py-3 px-6">
                  {new Date(owner.createdAt).toLocaleDateString()}
                </td>
                <td className="py-3 px-6 text-yellow-600 font-semibold">
                  Pending
                </td>
                <td className="py-3 px-6 space-x-2">
                  <button
                    disabled={loading}
                    className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 disabled:opacity-50"
                    onClick={() => approveOwner(owner.id)}
                  >
                    Approve
                  </button>
                  <button
                    className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    onClick={() => rejectOwner(owner.id)}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
            {(owners.pendingList ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-gray-500">
                  No pending owners
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}