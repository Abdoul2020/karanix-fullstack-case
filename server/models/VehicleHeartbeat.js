import mongoose from "mongoose";

const vehicleHeartbeatSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },
    lat: {
      type: Number,
      required: true,
    },
    lng: {
      type: Number,
      required: true,
    },
    speed: {
      type: Number,
      default: 0,
    },
    heading: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

vehicleHeartbeatSchema.index({ vehicleId: 1, createdAt: -1 });

const VehicleHeartbeat = mongoose.model(
  "VehicleHeartbeat",
  vehicleHeartbeatSchema
);

export default VehicleHeartbeat;
