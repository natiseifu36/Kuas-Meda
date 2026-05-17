// frontend/src/pages/dashboard/OwnerPage.tsx
import React, { useEffect } from "react";
import { useOwnerStore } from "../../store/useOwnerStore";
import { Link } from "react-router-dom";

export default function OwnersPage() {
  const {
    pendingOwners,
    fetchPendingOwners,
    approveOwner,
    rejectOwner,
    loading,
  } = useOwnerStore();

  useEffect(() => {
    fetchPendingOwners();
  }, []);

  if (loading) return <div className="p-6">Loading pending owners...</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Pending Owners</h1>

      <Link to="/dashboard" className="text-blue-500 mb-4 inline-block">
        ← Back to Dashboard
      </Link>

      <div className="overflow-x-auto">
        <table className="min-w-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-sm rounded-lg">
          <thead className="bg-gray-100 dark:bg-slate-700">
            <tr>
              <th className="py-3 px-6 text-left text-gray-900 dark:text-slate-100">Name</th>
              <th className="py-3 px-6 text-left text-gray-900 dark:text-slate-100">Registered</th>
              <th className="py-3 px-6 text-left text-gray-900 dark:text-slate-100">Status</th>
              <th className="py-3 px-6 text-left text-gray-900 dark:text-slate-100">Actions</th>
            </tr>
          </thead>

          <tbody>
            {pendingOwners.length > 0 ? (
              pendingOwners.map((owner) => (
                <tr
                  key={owner.id}
                  className="border-t border-gray-200/70 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600"
                >
                  <td className="py-3 px-6">{owner.full_name}</td>
                  <td className="py-3 px-6">
                    {new Date(owner.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-6 text-yellow-600 font-semibold">
                    Pending
                  </td>
                  <td className="py-3 px-6 ">
                    <button
                      disabled={loading}
                      className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 disabled:opacity-50"
                      onClick={() => approveOwner(owner.id)}
                    >
                      Approve
                    </button>
                    <button
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 ml-4"
                      onClick={() => rejectOwner(owner.id)}
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="py-4 text-center text-gray-500 dark:text-slate-400">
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
