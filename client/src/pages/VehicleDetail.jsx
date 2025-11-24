// src/pages/VehicleDetail.jsx
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchVehicleById } from "../utils/api";
import apiClient from "../utils/api";
import MapView from "../component/MapView";
import PaxList from "../component/PaxList";
import socket, { joinVehicleRoom } from "../utils/socket";

const VehicleDetail = () => {
  const { id: vehicleId } = useParams();
  const [vehicle, setVehicle] = useState(null);
  const [operation, setOperation] = useState(null);
  const [vehiclePos, setVehiclePos] = useState(null);

  useEffect(() => {
    if (!vehicleId) return;

    const loadData = async () => {
      try {
        const resVehicle = await fetchVehicleById(vehicleId);
        const vehicleData = resVehicle.data.vehicle;
        setVehicle(vehicleData);

        // find operation for this vehicle
        const today = new Date().toISOString().split("T")[0];
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split("T")[0];

        const [todayOpsRes, tomorrowOpsRes] = await Promise.all([
          apiClient
            .get(`/operation?date=${today}`)
            .catch(() => ({ data: { operations: [] } })),
          apiClient
            .get(`/operation?date=${tomorrowStr}`)
            .catch(() => ({ data: { operations: [] } })),
        ]);

        const allOperations = [
          ...(todayOpsRes.data.operations || []),
          ...(tomorrowOpsRes.data.operations || []),
        ];

      
        const foundOp = allOperations.find((op) => {
          const vid = op.vehicleId?._id || op.vehicleId;
          return vid === vehicleData._id;
        });

        let positionSet = false;

        if (foundOp) {
          setOperation(foundOp);
          if (foundOp.lastKnownLat != null && foundOp.lastKnownLng != null) {
            if (foundOp.lastKnownLat !== 0 || foundOp.lastKnownLng !== 0) {
              setVehiclePos({
                lat: foundOp.lastKnownLat,
                lng: foundOp.lastKnownLng,
              });
              positionSet = true;
            }
          } else if (foundOp.pickupPoints && foundOp.pickupPoints.length > 0) {
            // Start at first pickup point alwayys
            const firstPickup = foundOp.pickupPoints[0];
            if (firstPickup && firstPickup.lat && firstPickup.lng) {
              setVehiclePos({ lat: firstPickup.lat, lng: firstPickup.lng });
              positionSet = true;
            }
          } else if (foundOp.route && foundOp.route.length > 0) {
            // Follow the first route point
            const firstRoute = foundOp.route[0];
            if (firstRoute && firstRoute.lat && firstRoute.lng) {
              setVehiclePos({ lat: firstRoute.lat, lng: firstRoute.lng });
              positionSet = true;
            }
          }
        }

        //fallback to vehicle last known position if available and no position was set from operation

        if (
          !positionSet &&
          vehicleData.lastKnownLat != null &&
          vehicleData.lastKnownLng != null
        ) {
          if (
            vehicleData.lastKnownLat !== 0 ||
            vehicleData.lastKnownLng !== 0
          ) {
            setVehiclePos({
              lat: vehicleData.lastKnownLat,
              lng: vehicleData.lastKnownLng,
            });
          }
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };

    loadData();
  }, [vehicleId]);

  useEffect(() => {
    if (!vehicleId) return;

    console.log(`Joining vehicle room: ${vehicleId}`);
    joinVehicleRoom(vehicleId);

    // socket connection listeners
    socket.on("connect", () => {
      console.log("Socket connected, joining vehicle room:", vehicleId);
      joinVehicleRoom(vehicleId);
    });

    const handleVehiclePos = (data) => {
      console.log(
        "Received vehicle position update:",
        data,
        "for vehicle:",
        vehicleId
      );
      const dataVehicleId = data.vehicleId?.toString();
      const currentVehicleId = vehicleId?.toString();

      if (
        dataVehicleId === currentVehicleId &&
        data.lat != null &&
        data.lng != null
      ) {
        // Only update if coordinates are valid
        if (data.lat !== 0 || data.lng !== 0) {
          console.log(
            `Updating vehicle position to [${data.lat}, ${data.lng}]`
          );
          setVehiclePos({ lat: data.lat, lng: data.lng });
        }
      } else {
        console.log(
          "Position update ignored - vehicleId mismatch:",
          dataVehicleId,
          "!=",
          currentVehicleId
        );
      }
    };

    socket.on("vehicle_position", handleVehiclePos);

    return () => {
      console.log("Cleaning up socket listeners for vehicle:", vehicleId);
      socket.off("vehicle_position", handleVehiclePos);
      socket.off("connect");
    };
  }, [vehicleId]);

  if (!vehicle) {
    return <div className="p-6">Loading vehicle details…</div>;
  }

  // If operation not found, show message instead of map
  if (!operation) {
    return (
      <div className="p-6 space-y-4">
        <h1 className="text-3xl font-bold">Vehicle: {vehicle.licensePlate}</h1>
        <p className="text-gray-600">
          Make: {vehicle.make} {vehicle.model}
        </p>
        <p className="text-gray-600">Year: {vehicle.year}</p>
        <p className="text-gray-600">
          Driver: {vehicle.driverId?.username || "Unassigned"}
        </p>

        <div className="mt-6 p-4 bg-yellow-100 text-yellow-800 rounded-lg">
          This vehicle is currently not assigned to an operation.
        </div>
      </div>
    );
  }

  const route = operation.route || [];
  const pickupPoints = operation.pickupPoints || [];

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-3xl font-bold">Vehicle: {vehicle.licensePlate}</h1>
      <p className="text-gray-600">
        Make: {vehicle.make} {vehicle.model}
      </p>
      <p className="text-gray-600">Year: {vehicle.year}</p>
      <p className="text-gray-600">
        Driver: {vehicle.driverId?.username || "Unassigned"}
      </p>

      <h2 className="text-2xl font-semibold mt-6">Live Location</h2>
      <MapView
        route={route}
        vehiclePos={vehiclePos}
        pickupPoints={pickupPoints}
      />

      <h2 className="text-2xl font-semibold mt-6">Passengers</h2>
      <PaxList operationId={operation._id} />
    </div>
  );
};

export default VehicleDetail;
