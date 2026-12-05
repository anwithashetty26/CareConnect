import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8002";

function AppointmentBooking({ language = "en" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [facilities, setFacilities] = useState([]);
  const [patientName, setPatientName] = useState("");
  const [selectedFacilityId, setSelectedFacilityId] = useState("");
  const [doctor, setDoctor] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [booking, setBooking] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    fetch(`${API_BASE}/api/facilities?lang=${encodeURIComponent(language)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setFacilities(data.facilities || []))
      .catch(() => setFacilities([]));
  }, [language]);

  const handleBooking = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setCopied(false);

    const chosen = facilities.find((f) => f.id === selectedFacilityId);
    const hospitalName = chosen ? chosen.name_en || chosen.name : selectedFacilityId;

    try {
      const res = await fetch(`${API_BASE}/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_name: patientName.trim(),
          facility_id: chosen ? chosen.id : null,
          hospital: hospitalName,
          doctor,
          date,
          time,
          lang: language,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const saved = await res.json();
      setBooking(saved);
      setIsOpen(true);
    } catch {
      setError("Could not reach backend on port 8002 to save appointment.");
    } finally {
      setSubmitting(false);
    }
  };

  const buildPrepText = () => {
    if (!booking) return "";
    return [
      "CareConnect Appointment & Visit Prep Card",
      `Booking ID: ${booking.booking_id}`,
      `Patient: ${booking.patient_name}`,
      `Hospital: ${booking.hospital}`,
      `Doctor: ${booking.doctor}`,
      `Date & Time: ${booking.date} at ${booking.time}`,
      booking.address ? `Address: ${booking.address}` : null,
      booking.phone ? `Phone: ${booking.phone}` : null,
      `Carry: ${(booking.documents_to_carry || []).join(", ")}`,
      `Prep Tip: ${booking.prep_hint}`,
      `Maps: ${booking.maps_url}`,
    ]
      .filter(Boolean)
      .join("\n");
  };

  const handleCopy = async () => {
    const text = buildPrepText();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="card appointment-section">
      <button
        type="button"
        className="dropdown-toggle-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <div>
          <strong>Book an Appointment</strong>
          <div className="meta">
            Schedule a visit, get Google Maps directions &amp; Visit Prep Card
          </div>
        </div>
        <span className="dropdown-chevron">{isOpen ? "▲" : "▼"}</span>
      </button>

      {isOpen && (
        <div className="dropdown-body">
          <form onSubmit={handleBooking} className="appointment-form-grid">
            <div className="form-field">
              <label htmlFor="appt-patient">Patient Name</label>
              <input
                id="appt-patient"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient name"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="appt-hospital">Hospital / Health Center</label>
              <select
                id="appt-hospital"
                value={selectedFacilityId}
                onChange={(e) => setSelectedFacilityId(e.target.value)}
                required
              >
                <option value="">Select hospital</option>
                {facilities.length > 0 ? (
                  facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.facility_type})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="City Hospital">City Hospital</option>
                    <option value="Care Medical Center">Care Medical Center</option>
                  </>
                )}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="appt-doctor">Doctor</label>
              <select
                id="appt-doctor"
                value={doctor}
                onChange={(e) => setDoctor(e.target.value)}
                required
              >
                <option value="">Select doctor</option>
                <option value="General Physician">General Physician</option>
                <option value="Pediatrician">Pediatrician</option>
                <option value="Dermatologist">Dermatologist</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="appt-date">Appointment Date</label>
              <input
                id="appt-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-field form-field-full">
              <label htmlFor="appt-time">Appointment Time</label>
              <select
                id="appt-time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              >
                <option value="">Select time</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="2:00 PM">2:00 PM</option>
                <option value="4:00 PM">4:00 PM</option>
              </select>
            </div>

            <div className="form-field form-field-full">
              <button type="submit" className="primary" disabled={submitting}>
                {submitting ? "Booking..." : "Book Appointment & Create Prep Card"}
              </button>
            </div>
          </form>

          {error && <p className="meta" style={{ color: "#991b1b" }}>{error}</p>}

          {booking && (
            <div className="booking-confirmation">
              <h3>Appointment Confirmed!</h3>
              <pre className="prep-box">{buildPrepText()}</pre>
              <div className="actions">
                <button type="button" className="secondary" onClick={handleCopy}>
                  {copied ? "Copied!" : "Copy Prep Card"}
                </button>
                {booking.maps_url && (
                  <a
                    href={booking.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open in Google Maps
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AppointmentBooking;