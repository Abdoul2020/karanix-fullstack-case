import mongoose from "mongoose";

const pickupPointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, required: true },
  },
  { _id: false }
);

const operationSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true, //remove the spaces
    },
    tourName: {
      type: String,
      required: true,
      trim: true,
    },
    tourDate: {
      type: Date,
      required: true,
    },
    startTime: {
      type: Date,
      required: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    guideId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    totalPax: {
      type: Number,
      required: true,
    },

    checkInCount: {
      type: Number,
      default: 0,
    },
    route: [{ lat: Number, lng: Number }],
    pickupPoints: [pickupPointSchema],
    status: {
      type: String,
      enum: ["planned", "active", "completed"],
      default: "planned",
    },
    startedAt: { type: Date, default: null },
    alertTriggered: { type: Boolean, default: false },
    lastKnownLat: { type: Number, default: null },
    lastKnownLng: { type: Number, default: null },
  },
  { timestamps: true }
);

const Operation = mongoose.model("Operation", operationSchema);

export default Operation;
