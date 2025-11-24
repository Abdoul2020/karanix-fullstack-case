import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_REACT_PUBLIC_SOCKET_URL || "http://localhost:3000";

const socket = io(SOCKET_URL, {
  auth: {
    token: typeof window !== "undefined" ? localStorage.getItem("token") : null,
  },
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5,
  reconnectionDelayMax: 5000,
});

socket.on("connect", () => {
  console.log("Socket connected to:", SOCKET_URL);
});

socket.on("disconnect", (reason) => {
  console.log("Socket disconnected:", reason);
});

socket.on("connect_error", (error) => {
  console.error("Socket connection error:", error.message);
  console.log("Attempting to connect to:", SOCKET_URL);
});

//join operatin first,
export const joinOperation = (operationId) => {
  if (!operationId) {
    return;
  }

  socket.emit("join_operation", operationId);
};

export const joinVehicleRoom = (vehicleId) => {
  if (!vehicleId) {
    return;
  }
  socket.emit("join_vehicle", vehicleId);
};

export const onVehiclePosition = (callback) => {
  socket.on("vehicle_position", (data) => {
    callback(data);
  });
};

export const onPaxCheckedIn = (callback) => {
  socket.on("pax_checked_in", (data) => {
    callback(data);
  });
};

export const onCheckinAlert = (callback) => {
  socket.on("checkin_alert", (data) => {
    callback(data);
  });
};

export const emitVehicleLocationUpdate = (data) => {
  socket.emit("vehicle_location_update", data);
};

export default socket;
