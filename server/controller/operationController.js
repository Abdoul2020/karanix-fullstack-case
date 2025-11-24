import mongoose from "mongoose";
import Operation from "../models/Operations.js";
import catchAsync from "../errors/catchAsync.js";
import appError from "../errors/appErrors.js";
import Vehicle from "../models/Vehicle.js";
import User from "../models/User.js";
import { simulateVehicleMovement } from "../utils/vehicleSimulation.js";



const createOperation = catchAsync(async (req, res, next) => {
  try {
    const {
      code,
      tourName,
      tourDate,
      startTime,
      vehicleId,
      driverId,
      guideId,
      totalPax,
      route,
      pickupPoints,
      status,
      checkInCount,
      startedAt,
      alertTriggered,
    } = req.body;

    // Validate required fields (route and pickupPoints are optional)
    if (
      !code ||
      !tourName ||
      !tourDate ||
      !startTime ||
      !vehicleId ||
      !driverId ||
      !guideId ||
      totalPax === undefined ||
      totalPax === null
    ) {
      return next(
        new appError("All required fields are missing, Please recheck the body", 400)
      );
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
      return next(new appError("Invalid vehicleId format", 400));
    }
    if (!mongoose.Types.ObjectId.isValid(driverId)) {
      return next(new appError("Invalid driverId format", 400));
    }
    if (!mongoose.Types.ObjectId.isValid(guideId)) {
      return next(new appError("Invalid guideId format", 400));
    }

    // Validate that vehicle, driver, and guide exist
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return next(new appError("Vehicle not found", 404));
    }

    const driver = await User.findById(driverId);
    if (!driver) {
      return next(new appError("Driver not found", 404));
    }

    const guide = await User.findById(guideId);
    if (!guide) {
      return next(new appError("Guide not found", 404));
    }

    // Validate totalPax is a number
    if (typeof totalPax !== "number" || totalPax < 0) {
      return next(new appError("totalPax must be a positive number", 400));
    }


    //check if operation exists
    const operationExists = await Operation.findOne({ code: code.trim() });
    if (operationExists) {
      return next(new appError("Operation with this code already exists", 409));
    }

    // Validate status enum if provided
    const validStatuses = ["planned", "active", "completed"];
    if (status && !validStatuses.includes(status)) {
      return next(
        new appError(
          `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
          400
        )
      );
    }

    // Parse and validate dates
    let parsedStartTime;
    if (typeof startTime === 'string' && startTime.includes(':') && !startTime.includes('T')) {
      const dateStr = tourDate.split('T')[0]; 
      parsedStartTime = new Date(`${dateStr}T${startTime}`);
    } else {
      parsedStartTime = new Date(startTime);
    }

    const parsedTourDate = new Date(tourDate);

    if (isNaN(parsedTourDate.getTime())) {
      return next(new appError("Invalid tourDate format", 400));
    }
    if (isNaN(parsedStartTime.getTime())) {
      return next(new appError("Invalid startTime format", 400));
    }

    // Validate route structure if provided
    if (route && Array.isArray(route)) {
      const invalidRoute = route.some(
        (point) =>
          typeof point.lat !== "number" ||
          typeof point.lng !== "number" ||
          isNaN(point.lat) ||
          isNaN(point.lng)
      );
      if (invalidRoute) {
        return next(
          new appError(
            "Route must be an array of objects with numeric lat and lng properties",
            400
          )
        );
      }
    }

    // Validate pickupPoints 
    if (pickupPoints && Array.isArray(pickupPoints)) {
      const invalidPickupPoint = pickupPoints.some(
        (point) =>
          typeof point.lat !== "number" ||
          typeof point.lng !== "number" ||
          typeof point.address !== "string" ||
          !point.address.trim() ||
          isNaN(point.lat) ||
          isNaN(point.lng)
      );
      if (invalidPickupPoint) {
        return next(
          new appError(
            "pickupPoints must be an array of objects with numeric lat, lng, and string address properties",
            400
          )
        );
      }
    }

    // Validate checkInCount if provided
    if (checkInCount !== undefined && checkInCount !== null) {
      if (typeof checkInCount !== "number" || checkInCount < 0) {
        return next(new appError("checkInCount must be a non-negative number", 400));
      }
    }

    // Validate startedAt if provided
    if (startedAt !== undefined && startedAt !== null) {
      const parsedStartedAt = new Date(startedAt);
      if (isNaN(parsedStartedAt.getTime())) {
        return next(new appError("Invalid startedAt format", 400));
      }
    }

    // Validate alertTriggered if provided
    if (alertTriggered !== undefined && alertTriggered !== null) {
      if (typeof alertTriggered !== "boolean") {
        return next(new appError("alertTriggered must be a boolean", 400));
      }
    }

    // Create operation object
    const operationData = {
      code: code.trim(),
      tourName: tourName.trim(),
      tourDate: parsedTourDate,
      startTime: parsedStartTime,
      vehicleId,
      driverId,
      guideId,
      totalPax,
      route: route || [],
      pickupPoints: pickupPoints || [],
      status: status || "planned",
    };

    if (checkInCount !== undefined && checkInCount !== null) {
      operationData.checkInCount = checkInCount;
    }
    if (startedAt !== undefined && startedAt !== null) {
      operationData.startedAt = new Date(startedAt);
    }
    if (alertTriggered !== undefined && alertTriggered !== null) {
      operationData.alertTriggered = alertTriggered;
    }

    const operation = new Operation(operationData);
    await operation.save();

    return res.status(201).json({
      status: "success",
      message: "Operation created successfully",
      operation: operation,
      id: operation._id,
    });
  } catch (error) {
    console.error("Error creating operation:", error);
    return next(new appError(error.message || "Failed to create operation", 500));
  }
});

//get operation by date (today or tomorrow) Filters: date  status
const getOperationsByDate = catchAsync(async (req, res, next) => {
  try {
    const { date, status } = req.query;

    if (!date) {
      return next(
        new appError(
          "Date is required, please check the query params",
          400
        )
      );
    }

    const fromDate = new Date(date);
    const toDate = new Date(date);
    toDate.setDate(toDate.getDate() + 1);

    const query = {
      tourDate: { $gte: fromDate, $lt: toDate },
    };

    if (status) {
      query.status = status;
    }

    const operations = await Operation.find(query)
      .populate("vehicleId")
      .populate("driverId")
      .populate("guideId");

    return res.status(200).json({
      status: "success",
      message: "Operations fetched successfully",
      operations: operations,
    });
  } catch (error) {
    return next(new appError("Failed to get operations by date", 500));
  }
});

//get single operation by ID
const getOperationById = catchAsync(async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new appError("Invalid operation ID format", 400));
    }

    const operation = await Operation.findById(id)
      .populate("vehicleId")
      .populate("driverId")
      .populate("guideId");

    if (!operation) {
      return next(new appError("Operation not found", 404));
    }

    return res.status(200).json({
      status: "success",
      message: "Operation fetched successfully",
      operation: operation,
    });
  } catch (error) {
    return next(new appError("Failed to get operation by ID", 500));
  }
});

//start operation
const startOperation = catchAsync(async (req, res, next) => {
  try {
    const { id } = req.params; 
    const operation = await Operation.findById(id);

    if (!operation) {
      return next(new appError("Operation not found", 404));
    }

    if (operation.status !== "planned") {
      return next(new appError("Only planned operations can be started", 400));
    }

    operation.status = "active";
    operation.startedAt = new Date();
    await operation.save();

    // Trigger vehicle simulation immediately for this operation
    if (req.io) {
      console.log(`Operation ${id} started, triggering vehicle simulation`);
      // Run simulation immediately to start vehicle movement
      simulateVehicleMovement(req.io).catch(err => {
        console.error("Error triggering simulation for started operation:", err);
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Operation started successfully",
      operation: operation,
    });
  } catch (error) {
    console.log("Error in startOperation: ", error);
    return next(new appError("Failed to start operation", 500));
  }
});

export { createOperation, getOperationsByDate, getOperationById, startOperation };
