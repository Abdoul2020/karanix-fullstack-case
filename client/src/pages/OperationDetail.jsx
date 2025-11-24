import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import apiClient from "../utils/api";
import MapView from "../component/MapView";
import PaxList from "../component/PaxList";
import socket, {
  joinOperation,
  onPaxCheckedIn,
  onCheckinAlert,
} from "../utils/socket";

const OperationDetail = () => {
  const { id: operationId } = useParams();
  const [operation, setOperation] = useState(null);
  const [vehiclePos, setVehiclePos] = useState(null);
  const [isStarting, setIsStarting] = useState(false);

  const fetchOperation = async () => {
    if (!operationId) return;

    try {
      const res = await apiClient.get(`/operation/${operationId}`);
      
      if (res.data.operation) {
        const operation = res.data.operation;
        console.log("operation here print::", operation);
        setOperation(operation);
        
        // Initialize vehicle position to first location if available
        if (operation.lastKnownLat != null && operation.lastKnownLng != null) {
          if (operation.lastKnownLat !== 0 || operation.lastKnownLng !== 0) {
            setVehiclePos({ lat: operation.lastKnownLat, lng: operation.lastKnownLng });
          }
        } else if (operation.pickupPoints && operation.pickupPoints.length > 0) {
          // Start at first pickup point
          const firstPickup = operation.pickupPoints[0];
          if (firstPickup && firstPickup.lat && firstPickup.lng) {
            setVehiclePos({ lat: firstPickup.lat, lng: firstPickup.lng });
          }
        } else if (operation.route && operation.route.length > 0) {
          // Fallback to first route point
          const firstRoute = operation.route[0];
          if (firstRoute && firstRoute.lat && firstRoute.lng) {
            setVehiclePos({ lat: firstRoute.lat, lng: firstRoute.lng });
          }
        }
      }
    } catch (err) {
      console.error("Error fetching operation :", err);
      // Set operation to an empty object to show error state instead of infinite loading
      setOperation({ error: true });
    }
  };

  useEffect(() => {
    fetchOperation();

    console.log(`Joining operation room: ${operationId}`);
    joinOperation(operationId);

    socket.on("connect", () => {
      console.log("Socket connected, joining operation room:", operationId);
      joinOperation(operationId);
    });

    const handleVehiclePosition = (data) => {
      console.log("Received vehicle position update:", data, "for operation:", operationId);
      if (data.operationId && data.operationId.toString() === operationId.toString()) {
        if (data.lat != null && data.lng != null) {
          // Only update if coordinates are valid
          if (data.lat !== 0 || data.lng !== 0) {
            console.log(`Updating vehicle position to [${data.lat}, ${data.lng}]`);
            setVehiclePos({ lat: data.lat, lng: data.lng });
          }
        }
      } else {
        console.log("Position update ignored - operationId mismatch:", data.operationId, "!=", operationId);
      }
    };

    socket.on("vehicle_position", handleVehiclePosition);

    onPaxCheckedIn((data) => {
      if (data.operationId === operationId) {
        // Optionally refresh pax list or update local state
        console.log("Passenger checked in:", data);
      }
    });

    onCheckinAlert((data) => {
      if (data.operationId === operationId) {
        alert(
          `Alert: Only ${Math.round(
            data.rate * 100
          )}% of passengers checked in!`
        );
      }
    });

    const handleOperationCompleted = (data) => {
      if (data.operationId && data.operationId.toString() === operationId.toString()) {
        console.log("Operation completed:", data);
        // Refresh operation data to get updated status
        fetchOperation();
      }
    };

    socket.on("operation_completed", handleOperationCompleted);

    return () => {
      console.log("Cleaning socket listeners for operation:", operationId);
      socket.off("vehicle_position", handleVehiclePosition);
      socket.off("connect");
      socket.off("pax_checked_in");
      socket.off("checkin_alert");
      socket.off("operation_completed", handleOperationCompleted);
    };
  }, [operationId]);

  const handleStartOperation = async () => {
    if (!operationId || isStarting) return;

    setIsStarting(true);

    try {
      const response = await apiClient.patch(
        `/operation/${operationId}/start`,
        {}
      );

      if (response.data.status === "success") {
        console.log("Operation started:", response.data);
        await fetchOperation();
        alert("Operation started successfully! Vehicle will begin moving.");
      }
    } catch (error) {
      console.error("Error starting operation:", error);
      const errorMessage = error.response?.data?.message || error.message || "Failed to start operation";
      alert(`Error: ${errorMessage}`);
    } finally {
      setIsStarting(false);
    }
  };

  if (!operation) {
    return <div className="p-6">Loading operation details…</div>;
  }

  if (operation.error) {
    return (
      <div className="p-6">
        <div className="text-red-600">Error loading operation details. Please try again.</div>
      </div>
    );
  }

  const isPlanned = operation.status === "planned";
  const isActive = operation.status === "active";
  const isCompleted = operation.status === "completed";

  return (
    <div className="p-6 space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{operation.tourName}</h1>
          <p className="text-gray-600">
            Date: {new Date(operation.tourDate).toLocaleDateString()}
          </p>
          <p className="text-gray-600">
            Start Time: {new Date(operation.startTime).toLocaleTimeString()}
          </p>
          <p className="text-gray-600">
            Status: <span className={`font-semibold ${
              isActive ? "text-green-600" : 
              isPlanned ? "text-yellow-600" : 
              isCompleted ? "text-blue-600" :
              "text-gray-600"
            }`}>
              {operation.status?.toUpperCase() || "UNKNOWN"}
            </span>
          </p>
        </div>
        {isPlanned && (
          <button
            onClick={handleStartOperation}
            disabled={isStarting || isCompleted}
            className={`px-6 py-3 rounded-lg font-semibold text-white transition-colors ${
              isStarting || isCompleted
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-green-600 hover:bg-green-700 active:bg-green-800"
            }`}
          >
            {isStarting ? "Starting..." : "Start Operation"}
          </button>
        )}
        {isActive && (
          <div className="px-6 py-3 rounded-lg bg-green-100 text-green-800 font-semibold">
            Operation Active
          </div>
        )}
        {isCompleted && (
          <div className="px-6 py-3 rounded-lg bg-blue-100 text-blue-800 font-semibold">
            Operation Completed
          </div>
        )}
      </div>

      <MapView
        route={operation.route}
        vehiclePos={vehiclePos}
        pickupPoints={operation.pickupPoints}
      />

      <PaxList operationId={operationId} />
    </div>
  );
};

export default OperationDetail;
