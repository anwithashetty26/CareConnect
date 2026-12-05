import CarePathChat from "./CarePathChat";
import "./App.css";
import { useState } from "react";
import AppointmentBooking from "./appointmentbooking";

const translations = {
  en: {
    title: "CareConnect",
    subtitle: "Multilingual Primary Care Navigation",
    language: "Choose Language",
    help: "How can we help you?",
    selectConcern: "Select your healthcare concern",
    checkup: "General Checkup",
    fever: "Fever & Cold",
    medicine: "Medicine Information",
    urgent: "Urgent Help",
    findHealthcare: "Find Healthcare Near You",
    locationPlaceholder: "Enter your city or area",
    findCare: "Find Care",
    searchingCare: "Searching for nearby healthcare services...",
    selected: "You selected",
    guidanceCheckup: "Consider visiting a primary care clinic for a routine checkup.",
    guidanceFever: "A healthcare professional can assess your fever or cold symptoms.",
    guidanceMedicine: "Ask a pharmacist or healthcare professional for medicine information.",
    guidanceUrgent: "If this is a medical emergency, call 112 in India or go to the nearest emergency department.",
    guidanceTitle: "Care Guidance",
    disclaimer: "CareConnect helps you find healthcare services. It does not provide medical diagnosis.",
    clearSelection: "Clear Selection",
    feverInfoTitle: "Fever & Cold Information",
    feverSymptomsTitle: "Common Symptoms",
    feverSymptoms: "Fever, cough, runny nose, sore throat, and body aches.",
    feverCareTitle: "Basic Self-Care",
    feverCare: "Rest, drink enough fluids, and monitor your symptoms.",
    feverWarningTitle: "When to Seek Medical Help",
    feverWarning: "Seek urgent medical help if you have difficulty breathing, chest pain, confusion, or severe symptoms.",
    medicineInfoTitle: "Medicine Information",
    medicineUseTitle: "Before Taking Medicine",
    medicineUse: "Check the medicine name, purpose, expiry date, and instructions on the label.",
    medicineSafetyTitle: "Medicine Safety",
    medicineSafety: "Take medicines only as directed by a qualified healthcare professional. Do not share prescription medicines with others.",
    medicineHelpTitle: "Need More Information?",
    medicineHelp: "Ask a doctor or pharmacist about side effects, interactions, or questions about your medicine.",
  },

  kn: {
    title: "ಕೇರ್ ಕನೆಕ್ಟ್",
    subtitle: "ಬಹುಭಾಷಾ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಸೇವೆ",
    language: "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    help: "ನಾವು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?",
    selectConcern: "ನಿಮ್ಮ ಆರೋಗ್ಯ ಸಮಸ್ಯೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    checkup: "ಸಾಮಾನ್ಯ ತಪಾಸಣೆ",
    fever: "ಜ್ವರ ಮತ್ತು ಶೀತ",
    medicine: "ಔಷಧಿ ಮಾಹಿತಿ",
    urgent: "ತುರ್ತು ಸಹಾಯ",
    findHealthcare: "ನಿಮ್ಮ ಹತ್ತಿರದ ಆರೋಗ್ಯ ಸೇವೆ",
    locationPlaceholder: "ನಿಮ್ಮ ನಗರ ಅಥವಾ ಪ್ರದೇಶವನ್ನು ನಮೂದಿಸಿ",
    findCare: "ಆರೋಗ್ಯ ಸೇವೆ ಹುಡುಕಿ",
    searchingCare: "ಹತ್ತಿರದ ಆರೋಗ್ಯ ಸೇವೆಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ...",
    selected: "ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ್ದು",
    guidanceCheckup: "ನಿಯಮಿತ ಆರೋಗ್ಯ ತಪಾಸಣೆಗಾಗಿ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.",
    guidanceFever: "ಜ್ವರ ಅಥವಾ ಶೀತದ ಲಕ್ಷಣಗಳನ್ನು ಆರೋಗ್ಯ ವೃತ್ತಿಪರರು ಪರಿಶೀಲಿಸಬಹುದು.",
    guidanceMedicine: "ಔಷಧಿಗಳ ಮಾಹಿತಿಗಾಗಿ ಔಷಧಿಕಾರರನ್ನು ಅಥವಾ ಆರೋಗ್ಯ ವೃತ್ತಿಪರರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    guidanceUrgent: "ಇದು ವೈದ್ಯಕೀಯ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಾಗಿದ್ದರೆ, ಭಾರತದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ತುರ್ತು ಚಿಕಿತ್ಸಾ ವಿಭಾಗಕ್ಕೆ ಹೋಗಿ.",
    guidanceTitle: "ಆರೈಕೆ ಮಾರ್ಗದರ್ಶನ",
    disclaimer: "CareConnect ಆರೋಗ್ಯ ಸೇವೆಗಳನ್ನು ಹುಡುಕಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವನ್ನು ನೀಡುವುದಿಲ್ಲ.",
    clearSelection: "ಆಯ್ಕೆಯನ್ನು ತೆರವುಗೊಳಿಸಿ",
    feverInfoTitle: "ಜ್ವರ ಮತ್ತು ಶೀತದ ಮಾಹಿತಿ",
    feverSymptomsTitle: "ಸಾಮಾನ್ಯ ಲಕ್ಷಣಗಳು",
    feverSymptoms: "ಜ್ವರ, ಕೆಮ್ಮು, ಮೂಗು ಸೋರುವುದು, ಗಂಟಲು ನೋವು ಮತ್ತು ದೇಹದ ನೋವು.",
    feverCareTitle: "ಮೂಲ ಸ್ವಯಂ ಆರೈಕೆ",
    feverCare: "ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ಸಾಕಷ್ಟು ದ್ರವಗಳನ್ನು ಕುಡಿಯಿರಿ ಮತ್ತು ನಿಮ್ಮ ಲಕ್ಷಣಗಳನ್ನು ಗಮನಿಸಿ.",
    feverWarningTitle: "ವೈದ್ಯಕೀಯ ಸಹಾಯ ಯಾವಾಗ ಪಡೆಯಬೇಕು",
    feverWarning: "ಉಸಿರಾಟದ ತೊಂದರೆ, ಎದೆ ನೋವು, ಗೊಂದಲ ಅಥವಾ ತೀವ್ರ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ.",
    medicineInfoTitle: "ಔಷಧಿ ಮಾಹಿತಿ",
    medicineUseTitle: "ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುವ ಮೊದಲು",
    medicineUse: "ಔಷಧಿಯ ಹೆಸರು, ಬಳಕೆ, ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕ ಮತ್ತು ಲೇಬಲ್‌ನಲ್ಲಿರುವ ಸೂಚನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
    medicineSafetyTitle: "ಔಷಧಿ ಸುರಕ್ಷತೆ",
    medicineSafety: "ಅರ್ಹ ಆರೋಗ್ಯ ತಜ್ಞರು ಸೂಚಿಸಿದಂತೆ ಮಾತ್ರ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಿ. ನಿಮ್ಮ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಔಷಧಿಗಳನ್ನು ಇತರರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
    medicineHelpTitle: "ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಬೇಕೇ?",
    medicineHelp: "ಔಷಧಿಯ ಅಡ್ಡಪರಿಣಾಮಗಳು, ಇತರ ಔಷಧಿಗಳೊಂದಿಗೆ ಅದರ ಪರಿಣಾಮಗಳು ಅಥವಾ ನಿಮ್ಮ ಸಂದೇಹಗಳ ಬಗ್ಗೆ ವೈದ್ಯರು ಅಥವಾ ಔಷಧಿಕಾರರನ್ನು ಕೇಳಿ.",
  },

  hi: {
    title: "केयरकनेक्ट",
    subtitle: "बहुभाषी प्राथमिक स्वास्थ्य सेवा",
    language: "भाषा चुनें",
    help: "हम आपकी कैसे मदद कर सकते हैं?",
    selectConcern: "अपनी स्वास्थ्य समस्या चुनें",
    checkup: "सामान्य जांच",
    fever: "बुखार और सर्दी",
    medicine: "दवा की जानकारी",
    urgent: "तत्काल सहायता",
    findHealthcare: "अपने पास स्वास्थ्य सेवा खोजें",
    locationPlaceholder: "अपना शहर या क्षेत्र दर्ज करें",
    findCare: "स्वास्थ्य सेवा खोजें",
    searchingCare: "आस-पास की स्वास्थ्य सेवाएँ खोजी जा रही हैं...",
    selected: "आपने चुना",
    guidanceCheckup: "नियमित जांच के लिए प्राथमिक स्वास्थ्य क्लिनिक जाने पर विचार करें।",
    guidanceFever: "स्वास्थ्य पेशेवर आपके बुखार या सर्दी के लक्षणों का आकलन कर सकते हैं।",
    guidanceMedicine: "दवा की जानकारी के लिए फार्मासिस्ट या स्वास्थ्य पेशेवर से पूछें।",
    guidanceUrgent: "यदि यह चिकित्सा आपात स्थिति है, तो भारत में 112 पर कॉल करें या निकटतम आपातकालीन विभाग जाएँ।",
    guidanceTitle: "देखभाल मार्गदर्शन",
    disclaimer: "CareConnect आपको स्वास्थ्य सेवाएँ खोजने में मदद करता है। यह चिकित्सा निदान नहीं करता है।",
    clearSelection: "चयन हटाएँ",
    feverInfoTitle: "बुखार और सर्दी की जानकारी",
    feverSymptomsTitle: "सामान्य लक्षण",
    feverSymptoms: "बुखार, खाँसी, नाक बहना, गले में खराश और शरीर में दर्द।",
    feverCareTitle: "बुनियादी स्व-देखभाल",
    feverCare: "आराम करें, पर्याप्त तरल पदार्थ पिएँ और अपने लक्षणों पर ध्यान दें।",
    feverWarningTitle: "चिकित्सकीय सहायता कब लें",
    feverWarning: "साँस लेने में कठिनाई, सीने में दर्द, भ्रम या गंभीर लक्षण होने पर तुरंत चिकित्सकीय सहायता लें।",
    medicineInfoTitle: "दवा की जानकारी",
    medicineUseTitle: "दवा लेने से पहले",
    medicineUse: "दवा का नाम, उपयोग, समाप्ति तिथि और लेबल पर दिए गए निर्देशों की जाँच करें।",
    medicineSafetyTitle: "दवा की सुरक्षा",
    medicineSafety: "दवा केवल योग्य स्वास्थ्य विशेषज्ञ के निर्देशानुसार लें। अपनी डॉक्टर द्वारा लिखी गई दवाएँ दूसरों के साथ साझा न करें।",
    medicineHelpTitle: "अधिक जानकारी चाहिए?",
    medicineHelp: "दवा के दुष्प्रभावों, अन्य दवाओं के साथ उसके प्रभाव या किसी भी सवाल के लिए डॉक्टर या फार्मासिस्ट से पूछें।",
  },
};

const medicineInfo = {
  paracetamol: {
    use: "Commonly used to relieve pain and reduce fever.",
    safety: "Follow the medicine label. Taking too much can cause serious liver damage.",
  },
  cetirizine: {
    use: "Commonly used to relieve allergy symptoms.",
    safety: "May cause drowsiness. Check the label and ask a pharmacist if unsure.",
  },
  ibuprofen: {
    use: "Commonly used to relieve pain, inflammation, and fever.",
    safety: "May not be suitable for everyone, especially people with certain stomach or kidney problems.",
  },
};

function App() {
  const [location, setLocation] = useState("");
  const [selectedConcern, setSelectedConcern] = useState("");
  const [medicineSearch, setMedicineSearch] = useState("");
  const [lastSearch, setLastSearch] = useState("");
  const [language, setLanguage] = useState("en");

  const t = translations[language];

  const concernLabels = {
    checkup: t.checkup,
    fever: t.fever,
    medicine: t.medicine,
    urgent: t.urgent,
  };

  const careGuidance = {
    checkup: t.guidanceCheckup,
    fever: t.guidanceFever,
    medicine: t.guidanceMedicine,
    urgent: t.guidanceUrgent,
  };

  const careSearchTerms = {
    checkup: "primary care clinic",
    fever: "clinic for fever and cold symptoms",
    medicine: "pharmacy",
    urgent: "hospital emergency department",
  };

  const findCare = () => {
    if (!location.trim()) {
      alert("Please enter your city or area");
      return;
    }

    const searchTerm = careSearchTerms[selectedConcern] || "primary healthcare clinic";
    const query = encodeURIComponent(`${searchTerm} near ${location}`);

    setLastSearch(`${searchTerm} near ${location}`);
    alert(t.searchingCare);
    window.open(`https://www.google.com/maps/search/${query}`, "_blank");
  };

  const findNearbyGenericMedicine = () => {
    if (!navigator.geolocation) {
      alert("Location is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const searchQuery = `generic medicine pharmacy near ${latitude},${longitude}`;
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`;

        window.location.href = mapsUrl;
      },
      (error) => {
        if (error.code === 1) {
          alert("Please allow location access to find nearby pharmacies.");
        } else {
          alert("Unable to get your location. Please try again.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  return (
    <div className="app-container">
      <h1>{t.title}</h1>
      <p>{t.subtitle}</p>

      <div className="language-section">
        <label htmlFor="language">{t.language}:</label>
        <select
          id="language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
        >
          <option value="en">English</option>
          <option value="kn">Kannada</option>
          <option value="hi">Hindi</option>
        </select>
      </div>

      <div className="care-section">
        <h2>{t.help}</h2>
        <p>{t.selectConcern}</p>
      </div>

      <CarePathChat language={language} onLanguageChange={setLanguage} />

      <p className="disclaimer">{t.disclaimer}</p>

      <div className="care-options">
        <button
          type="button"
          className={`care-card ${selectedConcern === "checkup" ? "selected" : ""}`}
          onClick={() => setSelectedConcern("checkup")}
        >
          🩺
          <span>{t.checkup}</span>
        </button>

        <button
          type="button"
          className={`care-card ${selectedConcern === "fever" ? "selected" : ""}`}
          onClick={() => setSelectedConcern("fever")}
        >
          🤒
          <span>{t.fever}</span>
        </button>

        <button
          type="button"
          className={`care-card ${selectedConcern === "medicine" ? "selected" : ""}`}
          onClick={() => setSelectedConcern("medicine")}
        >
          💊
          <span>{t.medicine}</span>
        </button>

        <button
          type="button"
          className={`care-card ${selectedConcern === "urgent" ? "selected" : ""}`}
          onClick={() => setSelectedConcern("urgent")}
        >
          🚨
          <span>{t.urgent}</span>
        </button>
      </div>

      {selectedConcern && (
        <p className="selected-message">
          {t.selected}: {concernLabels[selectedConcern]}
        </p>
      )}

      {selectedConcern && (
        <div
          className={`guidance-message ${
            selectedConcern === "urgent" ? "urgent-guidance" : ""
          }`}
        >
          <h3>{t.guidanceTitle}</h3>
          <p>{careGuidance[selectedConcern]}</p>
        </div>
      )}

      {selectedConcern === "fever" && (
        <div className="guidance-message">
          <h3>{t.feverInfoTitle}</h3>

          <h4>{t.feverSymptomsTitle}</h4>
          <p>{t.feverSymptoms}</p>

          <h4>{t.feverCareTitle}</h4>
          <p>{t.feverCare}</p>

          <h4>{t.feverWarningTitle}</h4>
          <p>{t.feverWarning}</p>
        </div>
      )}

      {selectedConcern === "medicine" && (
        <div className="guidance-message">
          <h3>Generic Medicine Information</h3>

          <p>
            Search for a generic medicine to learn about its common use and
            important safety information.
          </p>

          <input
            type="text"
            placeholder="Enter generic medicine name"
            className="medicine-search-input"
            value={medicineSearch}
            onChange={(event) => setMedicineSearch(event.target.value)}
          />

          {medicineSearch.trim() && (
            <div className="medicine-result">
              {medicineInfo[medicineSearch.trim().toLowerCase()] ? (
                <>
                  <h4>{medicineSearch.trim()}</h4>
                  <p>
                    <strong>Common use:</strong>{" "}
                    {medicineInfo[medicineSearch.trim().toLowerCase()].use}
                  </p>
                  <p>
                    <strong>Safety information:</strong>{" "}
                    {medicineInfo[medicineSearch.trim().toLowerCase()].safety}
                  </p>
                </>
              ) : (
                <p>
                  No sample information found. Please check the spelling or ask a
                  pharmacist.
                </p>
              )}

              <button
                type="button"
                className="find-care-button"
                onClick={findNearbyGenericMedicine}
              >
                Find Nearby Generic Medicine Stores
              </button>

              <p className="medicine-location-note">
                Allow location access to search for nearby pharmacies and generic
                medicine stores on Google Maps. Please call the pharmacy to
                confirm medicine availability.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="disclaimer">
        <p>
          CareConnect provides basic health information and helps you find
          healthcare services. It does not replace professional medical advice,
          diagnosis, or treatment.
        </p>
      </div>

      <div className="location-section">
        <h2>{t.findHealthcare}</h2>

        <input
          type="text"
          placeholder={t.locationPlaceholder}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              findCare();
            }
          }}
        />

        <button
          type="button"
          className="find-care-button"
          onClick={findCare}
        >
          {t.findCare}
        </button>

        {lastSearch && <p className="selected-message">{lastSearch}</p>}
      </div>

      <AppointmentBooking />
    </div>
  );
}

export default App;