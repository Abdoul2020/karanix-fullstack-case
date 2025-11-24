import React, { useEffect, useState } from "react";
import apiClient from "../utils/api";
import { useNavigate } from "react-router-dom";
import OperationCard from "../component/OperationCard";
import socket, { joinOperation, onCheckinAlert } from "../utils/socket";

const Operations = () => {
  const [operations, setOperations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedStatus, setSelectedStatus] = useState("");
  const navigate = useNavigate();

  const fetchOperations = async () => {
    setLoading(true);
    try {
      let url = `/operation?date=${selectedDate}`;
      if (selectedStatus) {
        url += `&status=${selectedStatus}`;
      }
      
      const res = await apiClient.get(url);
      console.log("operations success:", res.data);
      setOperations(res.data.operations || []);
    } catch (err) {
      console.error("Fetch operations error:", err);
      setOperations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOperations();
  }, [selectedDate, selectedStatus]);

  // Set up checkin alert listener once
  useEffect(() => {
    onCheckinAlert((data) => {
      alert(
        `for Operation ${data.operationId}: only ${Math.round(
          data.rate * 100
        )}% checked in`
      );
    });

    return () => {
      socket.off("checkin_alert");
    };
  }, []);

  // Join operation rooms when operations change
  useEffect(() => {
    if (operations.length > 0) {
      operations.forEach((op) => {
        joinOperation(op._id);
      });
    }
  }, [operations]);

  const handleClick = (opId) => {
    navigate(`/operations/${opId}`);
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  const handleStatusChange = (e) => {
    setSelectedStatus(e.target.value);
  };

  const handleQuickDateSelect = (daysOffset) => {
    const date = new Date();
    date.setDate(date.getDate() + daysOffset);
    setSelectedDate(date.toISOString().split("T")[0]);
  };

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-3xl font-bold">Operations</h1>
      
      <div className="bg-white p-4 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Date
            </label>
            <div className="flex gap-2 mb-2">
              <button
                onClick={() => handleQuickDateSelect(0)}
                className={`px-3 py-1 rounded-md text-sm transition ${
                  selectedDate === new Date().toISOString().split("T")[0]
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Today
              </button>
              <button
                onClick={() => handleQuickDateSelect(1)}
                className={`px-3 py-1 rounded-md text-sm transition ${
                  selectedDate === new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split("T")[0]
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Tomorrow
              </button>
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Status
            </label>
            <select
              value={selectedStatus}
              onChange={handleStatusChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="planned">Planned</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-gray-600 py-10">Loading operations...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {operations.map((op) => (
            <OperationCard
              key={op._id}
              operation={op}
              onClick={() => handleClick(op._id)}
            />
          ))}
          {operations.length === 0 && !loading && (
            <div className="col-span-full text-center text-gray-600 py-10">
              No operations found for the selected filters.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Operations;

