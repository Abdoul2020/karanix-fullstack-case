import Operation from "../models/Operations.js";
import Vehicle from "../models/Vehicle.js";
import VehicleHeartbeat from "../models/VehicleHeartbeat.js";

// Store active simulations
const activeSimulations = new Map();

const EARTH_RADIUS_METERS = 6371e3;
const AVERAGE_SPEED_KMH = 50;
const UPDATE_INTERVAL_MS = 1000;
const DISTANCE_PER_UPDATE_METERS = 208;

//calculate distance between two place
function calculateDistance(lat1, lng1, lat2, lng2) {
  const latitude1Radians = (lat1 * Math.PI) / 180;
  const latitude2Radians = (lat2 * Math.PI) / 180;
  const deltaLatitudeRadians = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLongitudeRadians = ((lng2 - lng1) * Math.PI) / 180;

  const haversineA =
    Math.sin(deltaLatitudeRadians / 2) * Math.sin(deltaLatitudeRadians / 2) +
    Math.cos(latitude1Radians) *
      Math.cos(latitude2Radians) *
      Math.sin(deltaLongitudeRadians / 2) *
      Math.sin(deltaLongitudeRadians / 2);
  const haversineC =
    2 * Math.atan2(Math.sqrt(haversineA), Math.sqrt(1 - haversineA));

  return EARTH_RADIUS_METERS * haversineC;
}

//calculate direction from one point to another
function calculateBearing(lat1, lng1, lat2, lng2) {
  const latitude1Radians = (lat1 * Math.PI) / 180;
  const latitude2Radians = (lat2 * Math.PI) / 180;
  const deltaLongitudeRadians = ((lng2 - lng1) * Math.PI) / 180;

  const y = Math.sin(deltaLongitudeRadians) * Math.cos(latitude2Radians);
  const x =
    Math.cos(latitude1Radians) * Math.sin(latitude2Radians) -
    Math.sin(latitude1Radians) *
      Math.cos(latitude2Radians) *
      Math.cos(deltaLongitudeRadians);

  const bearingRadians = Math.atan2(y, x);
  const bearingDegrees = ((bearingRadians * 180) / Math.PI + 360) % 360;

  return bearingDegrees;
}

//connect with point during direction changing
function interpolatePosition(startPoint, endPoint, progress) {
  return {
    lat: startPoint.lat + (endPoint.lat - startPoint.lat) * progress,
    lng: startPoint.lng + (endPoint.lng - startPoint.lng) * progress,
  };
}

//calculate next position
function getNextPosition(route, currentIndex, progress) {
  if (!route || route.length === 0) {
    return null;
  }

  if (currentIndex >= route.length - 1) {
    const lastPoint = route[route.length - 1];
    return {
      lat: lastPoint.lat,
      lng: lastPoint.lng,
      index: route.length - 1,
      progress: 1,
    };
  }

  const startPoint = route[currentIndex];
  const endPoint = route[currentIndex + 1];

  if (progress >= 1) {
    return getNextPosition(route, currentIndex + 1, 0);
  }

  const interpolatedPosition = interpolatePosition(
    startPoint,
    endPoint,
    progress
  );
  return {
    lat: interpolatedPosition.lat,
    lng: interpolatedPosition.lng,
    index: currentIndex,
    progress: progress,
  };
}

//get route
function getOperationRoute(operation) {
  // Prioritize pickupPoints if available, as they represent the actual stops
  if (
    operation.pickupPoints &&
    Array.isArray(operation.pickupPoints) &&
    operation.pickupPoints.length > 0
  ) {
    console.log(`Using ${operation.pickupPoints.length} pickup points for route`);
    return operation.pickupPoints.map((point) => ({
      lat: point.lat,
      lng: point.lng,
    }));
  }
  if (
    operation.route &&
    Array.isArray(operation.route) &&
    operation.route.length > 0
  ) {
    console.log(`Using ${operation.route.length} route points`);
    return operation.route.map((point) => ({ lat: point.lat, lng: point.lng }));
  }
  console.warn(`No route or pickup points found for operation ${operation._id}`);
  return null;
}

//initialize new operation
async function initializeSimulation(operationId, vehicleId, route, io) {
  activeSimulations.set(operationId, {
    currentIndex: 0,
    progress: 0,
    route: route,
    vehicleId: vehicleId,
    completed: false, // Track if operation has been marked as completed
  });

  const initialLat = route[0].lat;
  const initialLng = route[0].lng;

  await Vehicle.findByIdAndUpdate(vehicleId, {
    lastKnownLat: initialLat,
    lastKnownLng: initialLng,
    lastPing: new Date(),
  });

  await Operation.findByIdAndUpdate(operationId, {
    lastKnownLat: initialLat,
    lastKnownLng: initialLng,
  });

  const vehicleRoom = `vehicle:${vehicleId}`;
  const operationRoom = `operation:${operationId}`;
  const initialPositionPayload = {
    vehicleId: vehicleId,
    lat: initialLat,
    lng: initialLng,
    speed: 0,
    heading: 0,
    timestamp: new Date().toISOString(),
  };

  io.to(vehicleRoom).emit("vehicle_position", initialPositionPayload);
  io.to(operationRoom).emit("vehicle_position", {
    ...initialPositionPayload,
    operationId: operationId,
  });
}

//upgrate vehicle position
async function updateVehiclePosition(
  operationId,
  vehicleId,
  latitude,
  longitude,
  heading,
  route,
  currentSegmentIndex,
  io
) {
  await Vehicle.findByIdAndUpdate(vehicleId, {
    lastKnownLat: latitude,
    lastKnownLng: longitude,
    lastPing: new Date(),
  });

  await Operation.findByIdAndUpdate(operationId, {
    lastKnownLat: latitude,
    lastKnownLng: longitude,
  });

  const heartbeat = new VehicleHeartbeat({
    vehicleId: vehicleId,
    lat: latitude,
    lng: longitude,
    speed: AVERAGE_SPEED_KMH,
    heading: heading,
  });
  await heartbeat.save();

  const vehicleRoom = `vehicle:${vehicleId}`;
  const operationRoom = `operation:${operationId}`;
  const positionPayload = {
    vehicleId: vehicleId,
    lat: latitude,
    lng: longitude,
    speed: AVERAGE_SPEED_KMH,
    heading: heading,
    timestamp: new Date().toISOString(),
  };

  io.to(vehicleRoom).emit("vehicle_position", positionPayload);
  io.to(operationRoom).emit("vehicle_position", {
    ...positionPayload,
    operationId: operationId,
  });
}

//vehicle movement
async function simulateVehicleMovement(io) {
  try {
    const activeOperations = await Operation.find({
      status: "active",
    })
      .populate("vehicleId")
      .lean();

    if (activeOperations.length === 0) {
      return;
    }

    for (const operation of activeOperations) {
      const operationId = operation._id.toString();
      const vehicleId =
        operation.vehicleId?._id?.toString() || operation.vehicleId?.toString();

      if (!vehicleId) {
        continue;
      }

      const route = getOperationRoute(operation);
      if (!route || route.length === 0) {
        console.warn(`No route found for operation ${operationId}`);
        continue;
      }

      // Initialize simulation if this is the first time
      if (!activeSimulations.has(operationId)) {
        console.log(`Initializing simulation for operation ${operationId} with ${route.length} points`);
        await initializeSimulation(operationId, vehicleId, route, io);
        continue;
      }

      const simulationState = activeSimulations.get(operationId);
      // Update route if it has changed (e.g., pickup points were updated)
      if (simulationState.route.length !== route.length) {
        console.log(`Route updated for operation ${operationId}: ${simulationState.route.length} -> ${route.length} points`);
        simulationState.route = route;
        // Reset to start if route changed significantly
        if (simulationState.currentIndex >= route.length) {
          simulationState.currentIndex = 0;
          simulationState.progress = 0;
        }
      }
      const currentRoute = simulationState.route;

      if (!currentRoute || currentRoute.length === 0) {
        continue;
      }

      // Ensure we don't go beyond the route
      if (simulationState.currentIndex >= currentRoute.length) {
        console.log(`Vehicle completed all ${currentRoute.length} pickup points for operation ${operationId}`);
        // Keep simulation active but don't move further
        continue;
      }

      const currentPoint = currentRoute[simulationState.currentIndex];
      const nextIndex = Math.min(simulationState.currentIndex + 1, currentRoute.length - 1);
      const nextPoint = currentRoute[nextIndex];

      const segmentDistance = calculateDistance(
        currentPoint.lat,
        currentPoint.lng,
        nextPoint.lat,
        nextPoint.lng
      );

      const progressIncrement =
        segmentDistance > 0 ? DISTANCE_PER_UPDATE_METERS / segmentDistance : 1;

      simulationState.progress += progressIncrement;

      const nextPosition = getNextPosition(
        currentRoute,
        simulationState.currentIndex,
        simulationState.progress
      );

      if (nextPosition) {
        const oldIndex = simulationState.currentIndex;
        simulationState.currentIndex = nextPosition.index;
        simulationState.progress = nextPosition.progress;

        // Log when moving to next pickup point
        if (nextPosition.index > oldIndex) {
          console.log(`Vehicle ${vehicleId} moving to pickup point ${nextPosition.index + 1}/${currentRoute.length} for operation ${operationId}`);
        }

        const currentPointForHeading = currentRoute[nextPosition.index];
        const nextPointForHeading =
          currentRoute[
            Math.min(currentRoute.length - 1, nextPosition.index + 1)
          ];

        const heading = calculateBearing(
          currentPointForHeading.lat,
          currentPointForHeading.lng,
          nextPointForHeading.lat,
          nextPointForHeading.lng
        );

        await updateVehiclePosition(
          operationId,
          vehicleId,
          nextPosition.lat,
          nextPosition.lng,
          heading,
          currentRoute,
          nextPosition.index,
          io
        );
      }

      // Check if we've reached the last point and completed it
      if (
        simulationState.currentIndex >= currentRoute.length - 1 &&
        simulationState.progress >= 0.99 &&
        !simulationState.completed
      ) {
        console.log(`Vehicle completed visiting all ${currentRoute.length} pickup points for operation ${operationId}`);
        
        // Mark operation as completed if it's still active (only once)
        const currentOperation = await Operation.findById(operationId);
        if (currentOperation && currentOperation.status === "active") {
          currentOperation.status = "completed";
          await currentOperation.save();
          
          // Mark simulation as completed to prevent duplicate updates
          simulationState.completed = true;
          
          console.log(`Operation ${operationId} marked as completed`);
          
          // Emit completion event to operation room
          const operationRoom = `operation:${operationId}`;
          io.to(operationRoom).emit("operation_completed", {
            operationId: operationId,
            status: "completed",
            completedAt: new Date().toISOString(),
          });
        }
        
        // Keep simulation active but don't delete it - vehicle stays at last point
        // Don't delete so we can track the final position
      }
    }

    // Clean up simulations for operations that are no longer active
    const activeOperationIds = new Set(
      activeOperations.map((operation) => operation._id.toString())
    );
    for (const [operationId] of activeSimulations) {
      if (!activeOperationIds.has(operationId)) {
        activeSimulations.delete(operationId);
      }
    }
  } catch (error) {
    console.error("Error in simulateVehicleMovement:", error);
  }
}

//initialize vehicle simulation
function initVehicleSimulation(io) {
  if (!io) {
    console.error("Socket.IO instance not provided to vehicle simulation");
    return;
  }

  console.log("Initializing vehicle movement simulation...");

  simulateVehicleMovement(io);
  setInterval(() => {
    simulateVehicleMovement(io);
  }, UPDATE_INTERVAL_MS);

  console.log(
    `Vehicle movement simulation started (updates every ${
      UPDATE_INTERVAL_MS / 1000
    } seconds)`
  );
}

export { initVehicleSimulation, simulateVehicleMovement };
