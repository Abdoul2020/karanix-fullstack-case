import React, { useEffect, useState } from "react";
import apiClient from "../utils/api";
import { useNavigate } from "react-router-dom";
import OperationCard from "../component/OperationCard";
import socket, { joinOperation, onCheckinAlert } from "../utils/socket";

const Dashboard = () => {
  const [operations, setOperations] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    apiClient
      .get(
        `/operation?date=${new Date().toISOString().split("T")[0]}`
      )
      .then((res) => {
        console.log("operations success:", res.data);
        setOperations(res.data.operations);
      })
      .catch((err) => {
        console.error("Fetch operations error:", err);
      });
  }, []);

  // Set up checkin alert listener once
  useEffect(() => {
    onCheckinAlert((data) => {
      //alert on UI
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

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-3xl font-bold">Today’s Operations</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {operations.map((op) => (
          <OperationCard
            key={op._id}
            operation={op}
            onClick={() => handleClick(op._id)}
          />
        ))}
        {operations.length === 0 && (
          <div className="col-span-full text-center text-gray-600 py-10">
            No operations scheduled for today yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
