import express from "express";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { allowRoles, protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { search = "", category = "", status = "published" } = req.query;
    const query = {};

    if (status !== "all") query.status = status;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { title: new RegExp(search, "i") },
        { city: new RegExp(search, "i") },
        { venue: new RegExp(search, "i") }
      ];
    }

    const events = await Event.find(query)
      .populate("organizer", "name email")
      .populate("registrations")
      .sort({ startsAt: 1 });

    res.json(events);
  } catch (error) {
    next(error);
  }
});

router.get("/stats", protect, allowRoles("organizer", "admin"), async (req, res, next) => {
  try {
    const eventQuery = req.user.role === "admin" ? {} : { organizer: req.user._id };
    const eventIds = await Event.find(eventQuery).distinct("_id");
    const [totalEvents, publishedEvents, registrations, revenue] = await Promise.all([
      Event.countDocuments(eventQuery),
      Event.countDocuments({ ...eventQuery, status: "published" }),
      Registration.countDocuments({ event: { $in: eventIds }, status: "confirmed" }),
      Registration.aggregate([
        { $match: { event: { $in: eventIds }, status: "confirmed" } },
        { $lookup: { from: "events", localField: "event", foreignField: "_id", as: "event" } },
        { $unwind: "$event" },
        { $group: { _id: null, total: { $sum: "$event.price" } } }
      ])
    ]);

    res.json({
      totalEvents,
      publishedEvents,
      registrations,
      revenue: revenue[0]?.total || 0
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name email")
      .populate("registrations");

    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, allowRoles("organizer", "admin"), async (req, res, next) => {
  try {
    const event = await Event.create({ ...req.body, organizer: req.user._id });
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", protect, allowRoles("organizer", "admin"), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const ownsEvent = event.organizer.equals(req.user._id);
    if (!ownsEvent && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only the organizer can edit this event" });
    }

    Object.assign(event, req.body);
    await event.save();
    res.json(event);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", protect, allowRoles("organizer", "admin"), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const ownsEvent = event.organizer.equals(req.user._id);
    if (!ownsEvent && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only the organizer can delete this event" });
    }

    await Registration.deleteMany({ event: event._id });
    await event.deleteOne();
    res.json({ message: "Event deleted" });
  } catch (error) {
    next(error);
  }
});

export default router;
