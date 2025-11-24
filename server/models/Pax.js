import mongoose from "mongoose";

const pickupPointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, required: true },
  },
  { _id: false }
);

const paxSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    pickupPoint: { type: pickupPointSchema, required: true },
    seatNo: { type: Number, required: true },
    status: {
      type: String,
      enum: ["waiting", "checked_in", "no_show"],
      default: "waiting",
    },
    reservationId: { type: String, required: false, trim: true },
    operationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Operation",
      required: true,
    },
    notes: { type: String, default: "" },
    checkedInAt: { type: Date, default: null },
    checkinMethod: { type: String, trim: true },
    gps: {
      lat: { type: Number },
      lng: { type: Number },
    },
    photoUrl: { type: String, trim: true },
  },
  
  { timestamps: true }
);

const Pax = mongoose.model("Pax", paxSchema);
export default Pax;
