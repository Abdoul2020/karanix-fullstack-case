import catchAsync from "../errors/catchAsync.js";
import appError from "../errors/appErrors.js";
import Vehicle from "../models/Vehicle.js";
import VehicleHeartbeat from "../models/VehicleHeartbeat.js";



const postHeartbeat = catchAsync(async (req, res, next) => {
  try {
    const { vehicleId, lat, lng, speed, heading, timestamp, operationId } = req.body;

    if (!vehicleId || !lat || !lng) {
      return next(
        new appError(
          "Missing required fields, vehicleId, lat, lng are required",
          400
        )
      );
    }
    //validate if vehicle exist
    const vehicleExists = await Vehicle.findById(vehicleId);
    if (!vehicleExists) {
      return next(new appError("Vehicle not found", 404));
    }

    //create heartbeat record
    const heartbeat = new VehicleHeartbeat({
      vehicleId,
      lat,
      lng,
      speed: speed || 0,
      heading: heading || 0,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });
    await heartbeat.save();

    //update location in vehicle
    vehicleExists.lat = lat;
    vehicleExists.lng = lng;
    vehicleExists.lastPing = heartbeat.timestamp;
    await vehicleExists.save();


    const payload={
        vehicleId: vehicleExists._id,
        lat: lat,
        lng: lng,
        speed: heartbeat.speed,
        heading: heartbeat.heading,
        timestamp: heartbeat.timestamp,
    }

    const vehicleRoom = `vehicle:${vehicleExists._id}`;
    //emit the vehicle location update to the vehicle room
    req.io.to(vehicleRoom).emit("vehicle_location_update", payload);
    console.log(`Emitted to room ${vehicleRoom}`);

    if (operationId) {
        const operationRoom = `operation:${operationId}`;
        req.io.to(operationRoom).emit('vehicle_position', {
          ...payload,
          operationId: operationId,
        });
        console.log(`Emitted to room ${operationRoom}`);
      }

    return res.status(201).json({
      status: "success",
      message: "Heartbeat created successfully",
      heartbeat: heartbeat,
    });
  } catch (error) {
    console.log("Error in postHeartbeat: ", error);
    return next(new appError("Failed to post heartbeat", 500));
  }
});

export { postHeartbeat };