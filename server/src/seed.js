import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDB } from "./config/db.js";
import Event from "./models/Event.js";
import Registration from "./models/Registration.js";
import User from "./models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const events = [
  {
    title: "Tech Leadership Summit",
    description: "A practical conference for engineering leads, founders, and product builders.",
    category: "Conference",
    venue: "Innovation Convention Center",
    city: "Bengaluru",
    contactNumber: "+91 98765 43210",
    startsAt: new Date("2026-07-18T09:30:00+05:30"),
    endsAt: new Date("2026-07-18T17:30:00+05:30"),
    capacity: 220,
    price: 2499,
    imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
    status: "published"
  },
  {
    title: "Campus Music Night",
    description: "Live bands, food stalls, and student performances under the open sky.",
    category: "Festival",
    venue: "City Arts Grounds",
    city: "Hyderabad",
    contactNumber: "+91 91234 56780",
    startsAt: new Date("2026-08-02T18:00:00+05:30"),
    endsAt: new Date("2026-08-02T22:30:00+05:30"),
    capacity: 500,
    price: 499,
    imageUrl: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80",
    status: "published"
  },
  {
    title: "Startup Hiring Expo",
    description: "Meet high-growth companies, attend resume clinics, and interview on-site.",
    category: "Expo",
    venue: "Nehru Exhibition Hall",
    city: "Mumbai",
    contactNumber: "+91 99887 76655",
    startsAt: new Date("2026-09-10T10:00:00+05:30"),
    endsAt: new Date("2026-09-10T16:00:00+05:30"),
    capacity: 350,
    price: 0,
    imageUrl: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
    status: "published"
  }
];

async function seed() {
  await connectDB();
  const shouldReset = process.argv.includes("--reset");

  if (shouldReset) {
    await Promise.all([User.deleteMany({}), Event.deleteMany({}), Registration.deleteMany({})]);
    console.log("Database reset complete");
  }

  const admin =
    (await User.findOne({ email: "admin@example.com" })) ||
    (await User.create({
      name: "Admin User",
      email: "admin@example.com",
      password: "password123",
      role: "admin"
    }));

  const attendee =
    (await User.findOne({ email: "attendee@example.com" })) ||
    (await User.create({
      name: "Demo Attendee",
      email: "attendee@example.com",
      password: "password123",
      role: "attendee"
    }));

  const createdEvents = [];
  for (const event of events) {
    const savedEvent = await Event.findOneAndUpdate(
      { title: event.title },
      { $setOnInsert: { ...event, organizer: admin._id } },
      { new: true, upsert: true }
    );
    createdEvents.push(savedEvent);
  }

  await Registration.findOneAndUpdate(
    {
      event: createdEvents[0]._id,
      attendee: attendee._id
    },
    {
      $setOnInsert: {
        status: "confirmed",
        notes: "Interested in backend architecture sessions."
      }
    },
    { upsert: true }
  );

  console.log(shouldReset ? "Seed reset complete" : "Seed complete without deleting existing data");
  console.log("Admin login: admin@example.com / password123");
  console.log("Attendee login: attendee@example.com / password123");
  process.exit(0);
}

async function resetAndSeed() {
  process.argv.push("--reset");
  await seed();
}

if (process.argv.includes("--reset")) {
  resetAndSeed().catch((error) => {
    console.error(error);
    process.exit(1);
  });
} else {
  seed().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
