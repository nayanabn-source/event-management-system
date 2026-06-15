import express from "express";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { allowRoles, protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/mine", protect, async (req, res, next) => {
  try {
    const registrations = await Registration.find({ attendee: req.user._id })
      .populate("event")
      .sort({ createdAt: -1 });

    res.json(registrations);
  } catch (error) {
    next(error);
  }
});

router.get("/event/:eventId", protect, allowRoles("organizer", "admin"), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const ownsEvent = event.organizer.equals(req.user._id);
    if (!ownsEvent && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only the organizer can view attendees" });
    }

    const registrations = await Registration.find({ event: event._id })
      .populate("attendee", "name email")
      .sort({ createdAt: -1 });

    res.json(registrations);
  } catch (error) {
    next(error);
  }
});

router.post("/:eventId", protect, async (req, res, next) => {
  try {
    if (req.user.role !== "attendee") {
      return res.status(403).json({
        message: "Only attendees can register for events. Organizers can manage events from the dashboard."
      });
    }

    const event = await Event.findById(req.params.eventId);
    if (!event || event.status !== "published") {
      return res.status(404).json({ message: "Event is not available" });
    }

    const confirmedRegistrations = await Registration.countDocuments({
      event: event._id,
      status: "confirmed"
    });

    if (confirmedRegistrations >= event.capacity) {
      return res.status(409).json({
        message: "This event is full. No seats are available."
      });
    }

    const isPaidEvent = event.price > 0;
    const payment = req.body.payment || {};

    if (isPaidEvent && !["demo_upi", "demo_card"].includes(payment.method)) {
      return res.status(402).json({
        message: "Demo payment is required before registering for this paid event."
      });
    }

    const registration = await Registration.create({
      event: event._id,
      attendee: req.user._id,
      notes: req.body.notes || "",
      paymentStatus: isPaidEvent ? "paid" : "free",
      paymentMethod: isPaidEvent ? payment.method : "none",
      amountPaid: isPaidEvent ? event.price : 0,
      transactionId: isPaidEvent ? `DEMO-${Date.now()}-${Math.floor(Math.random() * 10000)}` : ""
    });

    res.status(201).json(registration);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You are already registered for this event" });
    }
    next(error);
  }
});

router.patch("/:id/cancel", protect, async (req, res, next) => {
  try {
    const registration = await Registration.findById(req.params.id);
    if (!registration) return res.status(404).json({ message: "Registration not found" });

    const ownsRegistration = registration.attendee.equals(req.user._id);
    if (!ownsRegistration && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only the attendee can cancel this registration" });
    }

    registration.status = "cancelled";
    await registration.save();
    res.json(registration);
  } catch (error) {
    next(error);
  }
});

export default router;
