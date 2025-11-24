import catchAsync from "../errors/catchAsync.js";
import appError from "../errors/appErrors.js";
import Pax from "../models/Pax.js";
import Operation from "../models/Operations.js";
import mongoose from "mongoose";

//List all pax for an operation
const listPaxByOperation = catchAsync(async (req, res, next) => {
  try {
    const { operationId } = req.params;

    const paxList = await Pax.find({ operationId: operationId }).sort("seatNo");

    return res.status(200).json({
      status: "success",
      message: "Pax list fetched successfully",
      PaxList: paxList,
    });
  } catch (error) {
    console.log("Error in listPax: ", error);
    return next(new appError("Failed to list pax", 500));
  }
});

//check in pax
const checkInPax = catchAsync(async (req, res, next) => {
  try {
    const { paxId } = req.params;
    const { method, gps, photoUrl } = req.body;

    const pax = await Pax.findById(paxId);
    if (!pax) {
      return next(new appError("Pax not found", 404));
    }

    if (pax.status === "checked_in") {
      return next(new appError("Pax already checked in", 400));
    }

    pax.status = "checked_in";
    pax.checkedInAt = new Date();
    pax.checkinMethod = method;

    if (gps) {
      pax.gps = gps;
    }
    if (photoUrl) {
      pax.photoUrl = photoUrl;
    }

    await pax.save();

    // upadte check in count
    const operation = await Operation.findById(pax.operationId);

    if (!operation) {
      return next(new appError("Operation not found", 404));
    } else {
      operation.checkInCount = (operation.checkInCount || 0) + 1;
      await operation.save();

      //emit the pax checked in event to the operation room
      if (req.io) {
        req.io.to(`operation:${pax.operationId}`).emit("pax_checked_in", {
          paxId: pax._id,
          operationId: pax.operationId,
          checkInCount: operation.checkInCount,
        });
        console.log(`Emitted to room operation:${pax.operationId}`);
      }
    }

    

    return res.status(200).json({
      status: "success",
      message: "Pax checked in successfully",
      pax: pax,
    });
  } catch (error) {
    console.log("Error in checkInPax: ", error);
    console.log("Error stack: ", error.stack);
    return next(new appError(`Failed to check in pax: ${error.message}`, 500));
  }
});

//create pax
const createPax = catchAsync(async (req, res, next) => {
  try {
    const {
      name,
      phone,
      pickupPoint,
      seatNo,
      operationId,
      reservationId,
      notes,
      status,
    } = req.body;

    // Validate required fields
    if (!name || !phone || !pickupPoint || seatNo === undefined || !operationId) {
      return next(
        new appError("Missing required fields: name, phone, pickupPoint, seatNo, operationId", 400)
      );
    }

    // Validate pickupPoint structure
    if (
      !pickupPoint.lat ||
      !pickupPoint.lng ||
      !pickupPoint.address ||
      typeof pickupPoint.lat !== "number" ||
      typeof pickupPoint.lng !== "number"
    ) {
      return next(
        new appError(
          "pickupPoint must have valid lat (number), lng (number), and address (string)",
          400
        )
      );
    }

    // Validate operationId format
    if (!mongoose.Types.ObjectId.isValid(operationId)) {
      return next(new appError("Invalid operationId format", 400));
    }

    // Validate that operation exists
    const operation = await Operation.findById(operationId);
    if (!operation) {
      return next(new appError("Operation not found", 404));
    }

    // Validate seatNo is a number
    if (typeof seatNo !== "number" || seatNo < 1) {
      return next(new appError("seatNo must be a positive number", 400));
    }

    // Check if seatNo is already taken in this operation
    const existingPax = await Pax.findOne({
      operationId: operationId,
      seatNo: seatNo,
    });
    if (existingPax) {
      return next(
        new appError(`Seat number ${seatNo} is already taken for this operation`, 409)
      );
    }

    // Validate status enum if provided
    const validStatuses = ["waiting", "checked_in", "no_show"];
    if (status && !validStatuses.includes(status)) {
      return next(
        new appError(
          `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
          400
        )
      );
    }

    // Create the pax
    const newPax = await Pax.create({
      name: name.trim(),
      phone: phone.trim(),
      pickupPoint: {
        lat: pickupPoint.lat,
        lng: pickupPoint.lng,
        address: pickupPoint.address.trim(),
      },
      seatNo: seatNo,
      operationId: operationId,
      reservationId: reservationId ? reservationId.trim() : undefined,
      notes: notes ? notes.trim() : "",
      status: status || "waiting",
    });

    // Emit socket event to notify about new pax
    if (req.io) {
      req.io.to(`operation:${operationId}`).emit("pax_created", {
        paxId: newPax._id,
        operationId: operationId,
        pax: newPax,
      });
      console.log(`Emitted pax_created to room operation:${operationId}`);
    }

    return res.status(201).json({
      status: "success",
      message: "Pax created successfully",
      pax: newPax,
    });
  } catch (error) {
    console.log("Error in createPax: ", error);
    return next(new appError("Failed to create pax", 500));
  }
});

export { listPaxByOperation, checkInPax, createPax };
