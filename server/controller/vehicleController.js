import catchAsync from "../errors/catchAsync.js";
import appError from "../errors/appErrors.js";
import Vehicle from "../models/Vehicle.js";


const createVehicle = catchAsync(async (req, res, next) => {
  try {
    const { vehicleId, licensePlate, make, model, year, driverId } = req.body;

    if (!vehicleId || !driverId) {
      return next(
        new appError(
          "vehicleId and driverId are required, please check the body",
          400
        )
      );
    }

    const vehicleExists = await Vehicle.findOne({ vehicleId });
    if (vehicleExists) {
      return next(
        new appError("Vehicle with this vehicleId already exists", 409)
      );
    }

    const vehicle = new Vehicle({
      vehicleId,
      licensePlate,
      make,
      model,
      year,
      driverId,
    });
    await vehicle.save();

    return res.status(201).json({
      status: "success",
      message: "Vehicle created successfully",
      vehicle: vehicle,
    });
  } catch (error) {
    console.log("Error in createVehicle: ", error);
    return next(new appError("Failed to create vehicle", 500));
  }
});

// list of vehicles
const getVehiclesList = catchAsync(async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find().populate("driverId");
    return res.status(200).json({
      status: "success",
      message: "Vehicles fetched successfully",
      vehicles: vehicles,
    });
  } catch (error) {
    console.log("Error in getVehicles: ", error);
    return next(new appError("Failed to get vehicles", 500));
  }
});

//get single vehicle info
const getSingleVehicleInfo = catchAsync(async (req, res, next) => {
  try {
    const { id } = req.params;
    const vehicle = await Vehicle.findById(id).populate("driverId");
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found." });
    }
    return res.status(200).json({
      status: "success",
      message: "Vehicle fetched successfully",
      vehicle: vehicle,
    });
  } catch (error) {
    console.log("Error in getSingleVehicleInfo: ", error);
    return next(new appError("Failed to get vehicle info", 500));
  }
});

//update vehicle info
const updateVehicleInfo = catchAsync(async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const vehicle = await Vehicle.findByIdAndUpdate(id, updates, { new: true });
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found." });
    }
    return res.status(200).json({
      status: "success",
      message: "Vehicle updated successfully",
      vehicle: vehicle,
    });
  } catch (error) {
    console.log("Error in updateVehicleInfo: ", error);
    return next(new appError("Failed to update vehicle info", 500));
  }
});

//delete vehicle
const deleteVehicle = catchAsync(async (req, res, next) => {
  try {
    const { id } = req.params;
    const vehicle = await Vehicle.findByIdAndDelete(id);
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found." });
    }
    return res.status(200).json({
      status: "success",
      message: "Vehicle deleted successfully",
      vehicle: vehicle,
    });
  } catch (error) {
    console.log("Error in deleteVehicle: ", error);
    return next(new appError("Failed to delete vehicle", 500));
  }
});

export { createVehicle, getVehiclesList, getSingleVehicleInfo, updateVehicleInfo, deleteVehicle };