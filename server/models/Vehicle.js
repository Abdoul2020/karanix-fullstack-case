import mongoose from "mongoose";

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    licensePlate: {
      type: String,
      trim: true,
      default: "",
    },
    make: { type: String, trim: true, default: "" },
    model: { type: String, trim: true, default: "" },
    year: { type: Number, default: null },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastKnownLat: { type: Number },
    lastKnownLng: { type: Number },
    lastPing: { type: Date, default: null },
  },
  { timestamps: true }
);

const Vehicle = mongoose.model("Vehicle", vehicleSchema);

export default Vehicle;
