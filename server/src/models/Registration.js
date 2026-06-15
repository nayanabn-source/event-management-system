import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true
    },
    attendee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed"
    },
    notes: {
      type: String,
      trim: true,
      default: ""
    },
    paymentStatus: {
      type: String,
      enum: ["free", "paid"],
      default: "free"
    },
    paymentMethod: {
      type: String,
      enum: ["none", "demo_upi", "demo_card"],
      default: "none"
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0
    },
    transactionId: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { timestamps: true }
);

registrationSchema.index({ event: 1, attendee: 1 }, { unique: true });

export default mongoose.model("Registration", registrationSchema);
