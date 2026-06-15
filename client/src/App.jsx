import {
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  CircleDollarSign,
  Pencil,
  LogOut,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Ticket,
  UserRound
} from "lucide-react";
import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { api, clearSession, getSession, setSession } from "./api.js";

const emptyEvent = {
  title: "",
  description: "",
  category: "Conference",
  venue: "",
  city: "",
  contactNumber: "",
  startsAt: "",
  endsAt: "",
  capacity: 100,
  price: 0,
  imageUrl: "",
  status: "published"
};

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function getSignedInView(user) {
  return ["admin", "organizer"].includes(user?.role) ? "dashboard" : "tickets";
}

export function App() {
  const [session, setLocalSession] = useState(getSession());
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeView, setActiveView] = useState("events");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", role: "attendee" });
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [pendingPaymentEvent, setPendingPaymentEvent] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ method: "demo_upi", payerName: "" });
  const [editingEventId, setEditingEventId] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const user = session?.user;
  const canManage = user && ["admin", "organizer"].includes(user.role);
  const categories = useMemo(() => [...new Set(events.map((event) => event.category))], [events]);

  async function loadEvents() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    const data = await api(`/events?${params.toString()}`);
    setEvents(data);
  }

  async function loadPrivateData() {
    if (!session?.token) return;
    const myRegistrations = await api("/registrations/mine");
    setRegistrations(myRegistrations);

    if (canManage) {
      const dashboardStats = await api("/events/stats");
      setStats(dashboardStats);
    }
  }

  useEffect(() => {
    loadEvents().catch((error) => setMessage(error.message));
  }, [search, category]);

  useEffect(() => {
    loadPrivateData().catch((error) => setMessage(error.message));
  }, [session?.token, user?.role]);

  async function handleAuth(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const path = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        authMode === "login"
          ? { email: authForm.email, password: authForm.password }
          : authForm;
      const data = await api(path, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      setSession(data);
      setLocalSession(data);
      setActiveView(getSignedInView(data.user));
      setMessage(`Welcome, ${data.user.name}`);
      setAuthForm({ name: "", email: "", password: "", role: "attendee" });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitEvent(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await api(editingEventId ? `/events/${editingEventId}` : "/events", {
        method: editingEventId ? "PUT" : "POST",
        body: JSON.stringify(eventForm)
      });
      setEventForm(emptyEvent);
      setEditingEventId(null);
      setMessage(editingEventId ? "Event updated successfully" : "Event created successfully");
      await loadEvents();
      await loadPrivateData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(event) {
    setEditingEventId(event._id);
    setActiveView("dashboard");
    setEventForm({
      title: event.title || "",
      description: event.description || "",
      category: event.category || "Conference",
      venue: event.venue || "",
      city: event.city || "",
      contactNumber: event.contactNumber || "",
      startsAt: event.startsAt ? event.startsAt.slice(0, 16) : "",
      endsAt: event.endsAt ? event.endsAt.slice(0, 16) : "",
      capacity: event.capacity || 100,
      price: event.price || 0,
      imageUrl: event.imageUrl || "",
      status: event.status || "published"
    });
    setMessage(`Editing "${event.title}"`);
  }

  function cancelEdit() {
    setEditingEventId(null);
    setEventForm(emptyEvent);
    setMessage("Edit cancelled");
  }

  async function registerForEvent(event) {
    if (!user) {
      setMessage("Please log in to register for an event");
      return;
    }

    if (user.role !== "attendee") {
      setMessage("Only attendees can register for events. Organizers can manage events from the dashboard.");
      return;
    }

    if ((event.registrations || 0) >= event.capacity) {
      setMessage("This event is full. No seats are available.");
      return;
    }

    if (event.price > 0) {
      setPendingPaymentEvent(event);
      setPaymentForm({ method: "demo_upi", payerName: user.name || "" });
      setMessage("");
      return;
    }

    await completeRegistration(event);
  }

  async function completeRegistration(event, payment = null) {
    setLoading(true);

    try {
      await api(`/registrations/${event._id}`, {
        method: "POST",
        body: JSON.stringify(payment ? { payment } : {})
      });
      setPendingPaymentEvent(null);
      setMessage(event.price > 0 ? "Demo payment successful. Registration confirmed." : "Registration confirmed");
      await loadEvents();
      await loadPrivateData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitDemoPayment(event) {
    event.preventDefault();

    if (!pendingPaymentEvent) return;

    await completeRegistration(pendingPaymentEvent, {
      method: paymentForm.method,
      payerName: paymentForm.payerName
    });
  }

  function cancelDemoPayment() {
    setPendingPaymentEvent(null);
    setMessage("Payment cancelled");
  }

  function getPaymentMethodLabel(method) {
    return method === "demo_card" ? "Card" : "UPI";
  }

  function getPaymentText(registration) {
    if (registration.paymentStatus === "paid") {
    return `${money(registration.amountPaid)} paid by ${getPaymentMethodLabel(registration.paymentMethod)}`;
    }

    return "Free event";
  }

  async function deleteEvent(event) {
    const confirmed = window.confirm(`Delete "${event.title}"? This will remove its registrations too.`);
    if (!confirmed) return;

    try {
      await api(`/events/${event._id}`, { method: "DELETE" });
      setMessage("Event deleted");
      await loadEvents();
      await loadPrivateData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function logout() {
    clearSession();
    setLocalSession(null);
    setRegistrations([]);
    setStats(null);
    setMessage("Logged out");
  }

  const registeredEventIds = new Set(
    registrations.filter((item) => item.status === "confirmed").map((item) => item.event?._id)
  );
  const manageableEvents = events.filter(
    (event) => user?.role === "admin" || event.organizer?._id === user?.id
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <CalendarDays size={22} />
          </span>
          <h1>Event Management System</h1>
        </div>
        {user && (
          <nav className="nav-actions">
            <button className={activeView === "events" ? "active" : ""} onClick={() => setActiveView("events")}>
              <CalendarDays size={18} />
              Events
            </button>
            {user.role === "attendee" && (
              <button className={activeView === "tickets" ? "active" : ""} onClick={() => setActiveView("tickets")}>
                <Ticket size={18} />
                Tickets
              </button>
            )}
            {canManage && (
              <button className={activeView === "dashboard" ? "active" : ""} onClick={() => setActiveView("dashboard")}>
                <ChartNoAxesCombined size={18} />
                Dashboard
              </button>
            )}
          </nav>
        )}
        <div className="account">
          {user ? (
            <>
              <span>
                <UserRound size={16} />
                {user.name}
              </span>
              <button className="icon-button" onClick={logout} aria-label="Logout">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            null
          )}
        </div>
      </header>

      {message && <div className="notice">{message}</div>}

      {pendingPaymentEvent && (
        <div className="modal-backdrop" role="presentation">
          <form className="payment-modal" onSubmit={submitDemoPayment}>
            <div className="form-title-row">
              <div>
                <p className="eyebrow">Demo payment</p>
                <h2>{pendingPaymentEvent.title}</h2>
              </div>
              <span className="price-pill">{money(pendingPaymentEvent.price)}</span>
            </div>

            <label>
              Payment Method
              <select
                value={paymentForm.method}
                onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}
              >
                <option value="demo_upi">UPI</option>
                <option value="demo_card">Card</option>
              </select>
            </label>

            <Field
              label="Payer Name"
              value={paymentForm.payerName}
              onChange={(value) => setPaymentForm({ ...paymentForm, payerName: value })}
            />

            <p className="muted">This is project demo payment only. No real money is collected.</p>

            <div className="row-actions">
              <button type="button" className="secondary" onClick={cancelDemoPayment}>
                Cancel
              </button>
              <button className="primary" disabled={loading}>
                <CircleDollarSign size={18} />
                Pay & Register
              </button>
            </div>
          </form>
        </div>
      )}

      <main className="layout">
        <section className="content">
          {activeView === "events" && (
            <>
              <div className="hero-band">
                <div>
                  <p className="eyebrow">Plan, publish, register</p>
                  <h2>Manage every event from announcement to attendance.</h2>
                  <div className="hero-metrics" aria-label="Event summary">
                    <span>{events.length} Events</span>
                    <span>{categories.length} Categories</span>
                    <span>{registrations.length} Tickets</span>
                  </div>
                </div>
                <div className="searchbar">
                  <Search size={18} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search city, venue, or event"
                  />
                  <select value={category} onChange={(event) => setCategory(event.target.value)}>
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="event-grid">
                {events.map((event) => (
                  <EventCard
                    key={event._id}
                    event={event}
                    isRegistered={registeredEventIds.has(event._id)}
                    userRole={user?.role}
                    onRegister={registerForEvent}
                  />
                ))}
              </div>
            </>
          )}

          {activeView === "tickets" && (
            <div className="panel-list">
              <h2>My Registrations</h2>
              {registrations.map((registration) => (
                <article className="ticket-row" key={registration._id}>
                  <div>
                    <strong>{registration.event?.title}</strong>
                    <span>{registration.event ? formatDate(registration.event.startsAt) : "Event unavailable"}</span>
                    <span>{getPaymentText(registration)}</span>
                  </div>
                  <span className={`status ${registration.status}`}>{registration.status}</span>
                </article>
              ))}
              {!registrations.length && <p className="muted">No registrations yet.</p>}
            </div>
          )}

          {activeView === "dashboard" && canManage && (
            <div className="dashboard">
              <div className="stats">
                <Stat icon={<CalendarDays />} label="Total events" value={stats?.totalEvents || 0} />
                <Stat icon={<CheckCircle2 />} label="Published" value={stats?.publishedEvents || 0} />
                <Stat icon={<Ticket />} label="Registrations" value={stats?.registrations || 0} />
                <Stat icon={<CircleDollarSign />} label="Revenue" value={money(stats?.revenue || 0)} />
              </div>

              <form className="event-form" onSubmit={submitEvent}>
                <div className="form-title-row">
                  <h2>{editingEventId ? "Edit Event" : "Create Event"}</h2>
                  {editingEventId && (
                    <button type="button" className="secondary" onClick={cancelEdit}>
                      Cancel
                    </button>
                  )}
                </div>
                <div className="form-grid">
                  <Field label="Title" value={eventForm.title} onChange={(value) => setEventForm({ ...eventForm, title: value })} />
                  <Field label="Category" value={eventForm.category} onChange={(value) => setEventForm({ ...eventForm, category: value })} />
                  <Field label="Venue" value={eventForm.venue} onChange={(value) => setEventForm({ ...eventForm, venue: value })} />
                  <Field label="City" value={eventForm.city} onChange={(value) => setEventForm({ ...eventForm, city: value })} />
                  <Field label="Contact Number" type="tel" value={eventForm.contactNumber} onChange={(value) => setEventForm({ ...eventForm, contactNumber: value })} />
                  <Field label="Starts at" type="datetime-local" value={eventForm.startsAt} onChange={(value) => setEventForm({ ...eventForm, startsAt: value })} />
                  <Field label="Ends at" type="datetime-local" value={eventForm.endsAt} onChange={(value) => setEventForm({ ...eventForm, endsAt: value })} />
                  <Field label="Capacity" type="number" value={eventForm.capacity} onChange={(value) => setEventForm({ ...eventForm, capacity: Number(value) })} />
                  <Field label="Price" type="number" value={eventForm.price} onChange={(value) => setEventForm({ ...eventForm, price: Number(value) })} />
                  <Field label="Image URL" value={eventForm.imageUrl} onChange={(value) => setEventForm({ ...eventForm, imageUrl: value })} />
                </div>
                <label>
                  Description
                  <textarea
                    required
                    value={eventForm.description}
                    onChange={(event) => setEventForm({ ...eventForm, description: event.target.value })}
                  />
                </label>
                <button className="primary" disabled={loading}>
                  {editingEventId ? <Pencil size={18} /> : <Plus size={18} />}
                  {editingEventId ? "Update Event" : "Create Event"}
                </button>
              </form>

              <div className="panel-list">
                <h2>Manage My Events</h2>
                {manageableEvents.map((event) => (
                  <article className="manage-row" key={event._id}>
                    <div>
                      <strong>{event.title}</strong>
                      <span>{formatDate(event.startsAt)} | {event.city}</span>
                    </div>
                    <div className="row-actions">
                      <button className="secondary" onClick={() => startEdit(event)}>
                        <Pencil size={18} />
                        Edit
                      </button>
                      <button className="danger" onClick={() => deleteEvent(event)}>
                        <Trash2 size={18} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
                {!manageableEvents.length && <p className="muted">No events created by you yet.</p>}
              </div>
            </div>
          )}
        </section>

        <aside className="sidebar">
          {!user ? (
            <form className="auth-card" onSubmit={handleAuth}>
              <div className="segmented">
                <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>
                  Login
                </button>
                <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}>
                  Register
                </button>
              </div>
              {authMode === "register" && (
                <>
                  <Field label="Name" value={authForm.name} onChange={(value) => setAuthForm({ ...authForm, name: value })} />
                  <label>
                    Role
                    <select value={authForm.role} onChange={(event) => setAuthForm({ ...authForm, role: event.target.value })}>
                      <option value="attendee">Attendee</option>
                      <option value="organizer">Organizer</option>
                    </select>
                  </label>
                </>
              )}
              <Field label="Email" type="email" value={authForm.email} onChange={(value) => setAuthForm({ ...authForm, email: value })} />
              <Field label="Password" type="password" value={authForm.password} onChange={(value) => setAuthForm({ ...authForm, password: value })} />
              <button className="primary" disabled={loading}>{authMode === "login" ? "Login" : "Create account"}</button>
            </form>
          ) : (
            <div className="auth-card">
              <p className="eyebrow">Signed in as</p>
              <h2>{user.name}</h2>
              <p className="muted">{user.email}</p>
              <span className="status confirmed">{user.role}</span>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}

function EventCard({ event, isRegistered, userRole, onRegister }) {
  const isFull = (event.registrations || 0) >= event.capacity;
  const canRegister = !userRole || userRole === "attendee";
  const registerLabel = isRegistered
    ? "Registered"
    : isFull
      ? "Event Full"
      : canRegister
        ? "Register"
        : "Attendees Only";

  return (
    <article className="event-card">
      <img src={event.imageUrl || "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80"} alt="" />
      <div className="event-body">
        <div className="event-meta">
          <span className="category-pill">{event.category}</span>
          <span className="price-pill">{money(event.price)}</span>
        </div>
        <h3>{event.title}</h3>
        <p>{event.description}</p>
        <div className="details">
          <span>
            <MapPin size={16} />
            {event.venue}, {event.city}
          </span>
          <span>
            <CalendarDays size={16} />
            {formatDate(event.startsAt)}
          </span>
          {event.contactNumber && (
            <span>
              <Phone size={16} />
              {event.contactNumber}
            </span>
          )}
        </div>
        <div className="capacity">
          <div>
            <strong>{event.registrations || 0}</strong> / {event.capacity} seats
          </div>
          <progress value={event.registrations || 0} max={event.capacity}></progress>
          {isFull && <span className="full-message">This event is full. No seats are available.</span>}
        </div>
        <button
          className="primary"
          disabled={isRegistered || isFull || !canRegister}
          onClick={() => onRegister(event)}
        >
          <CheckCircle2 size={18} />
          {registerLabel}
        </button>
      </div>
    </article>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return (
    <label>
      {label}
      <input required type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Stat({ icon, label, value }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
