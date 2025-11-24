import jwt from "jsonwebtoken";
import User from "../models/User.js";

const handleSocketConnection = async (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error("Authentication invalid: No token"));
      }

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload._id);

      if (!user) {
        return next(new Error("Authentication invalid: User not found"));
      }
      socket.user = user;
      next();
    } catch (error) {
      console.error("Authentication error:", error);
      return next(new Error("Authentication invalid: " + error.message));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.user;
    console.log("User connected:", user.username, user.role);

    socket.on("join_operation", (operationId) => {
      if (!operationId) {
        console.warn("join_operation called without operationId by", socket.id);
        return;
      }

      const roomName = `operation:${operationId}`;

      socket.join(roomName);
      console.log(`Socket ${socket.id} joined room ${roomName}`);
    });

    socket.on("join_vehicle", (vehicleId) => {
      if (!vehicleId) {
        console.warn("join_vehicle called without vehicleId by", socket.id);
        return;
      }
      const roomName = `vehicle:${vehicleId}`;
      socket.join(roomName);
      console.log(`Socket ${socket.id} joined room ${roomName}`);
    });

    //vehicle location update
    socket.on("vehicle_location_update", (data) => {
      const { vehicleId, operationId, lat, lng, speed, heading, timestamp } =
        data;
      if (!vehicleId || lat == null || lng == null) {
        console.warn("Invalid vehicle_location_update payload:", data);
        return;
      }

      //emit to vehicle room
      const vehicleRoom = `vehicle:${vehicleId}`;
      io.to(vehicleRoom).emit("vehicle_position", {
        vehicleId,
        lat,
        lng,
        speed,
        heading,
        timestamp,
      });

      if (operationId) {
        const opRoom = `operation:${operationId}`;
        io.to(opRoom).emit("vehicle_position", {
          vehicleId,
          operationId,
          lat,
          lng,
          speed,
          heading,
          timestamp,
        });
      }

      console.log(
        `Emitted vehicle_position for vehicle ${vehicleId} to room ${vehicleRoom} and operation ${operationId}`
      );
    });

    socket.on("pax_checked_in", (data) => {
      const { paxId, operationId, checkedInCount, totalPax } = data;
      if (!operationId) {
        console.warn("pax_checked_in without operationId:", data);
        return;
      }

      const roomName = `operation:${operationId}`;
      io.to(roomName).emit("pax_checked_in", {
        paxId,
        operationId,
        checkedInCount,
        totalPax,
      });
      console.log(
        `Emitted pax_checked_in for operation: ${operationId}, pax: ${paxId}`
      );
    });

    // alert subscription
    socket.on("subscribe_alerts", (operationId) => {
      if (!operationId) {
        console.warn("subscribe_alerts without operationId:", socket.id);
        return;
      }
      const roomName = `operation:${operationId}`;
      socket.join(roomName);
      console.log(`Socket ${socket.id} subscribed to alerts room ${roomName}`);
    });

    socket.on("disconnect", () => {
      console.log(`Socket ${socket.id} disconnected`);
    });
  });
};

export default handleSocketConnection;
