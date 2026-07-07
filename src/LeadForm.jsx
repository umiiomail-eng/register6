import { useState, useEffect } from "react";
import "./LeadForm.css";
import FingerprintJS from "@fingerprintjs/fingerprintjs-pro";
import { Turnstile } from "@marsidev/react-turnstile";
import { User, MapPin, Phone, Mail, FileText, Globe } from "lucide-react";

function LeadForm() {
  const [formData, setFormData] = useState({
    fullName: "",
    nationality: "",
    address: "",
    phone: "",
    email: "",
    notes: "",
    timezone: "",
    device: "",
    browser: "",
    os: "",
    source: "",
  });

  const [visitorId, setVisitorId] = useState("");

  useEffect(() => {
    const testFP = async () => {
      try {
        console.log("STEP 1");
        const fp = await FingerprintJS.load({ apiKey: "cjMZbYHng7dDWVSf5XwB" });
        console.log("STEP 2");
        const result = await fp.get();
        console.log("STEP 3");
        console.log(result);
        setVisitorId(result.visitorId);
      } catch (error) {
        console.error("FP ERROR:", error);
      }
    };
    testFP();
  }, []);

  // جلب المنطقة الزمنية
  useEffect(() => {
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setFormData(prev => ({ ...prev, timezone }));
      console.log("Timezone detected:", timezone);
    } catch (error) {
      console.error("Error getting timezone:", error);
      setFormData(prev => ({ ...prev, timezone: "unknown" }));
    }
  }, []);

  // كشف نوع الجهاز (Mobile أو Desktop)
  useEffect(() => {
    try {
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
      const device = isMobile ? "Mobile" : "Desktop";

      setFormData(prev => ({ ...prev, device }));
      console.log("Device detected:", device);
    } catch (error) {
      console.error("Error detecting device:", error);
      setFormData(prev => ({ ...prev, device: "unknown" }));
    }
  }, []);

  // كشف نوع المتصفح
  useEffect(() => {
    try {
      const ua = navigator.userAgent;
      let browser = "Unknown";

      if (ua.includes("Chrome") && !ua.includes("Edg")) {
        browser = "Chrome";
      } else if (ua.includes("Edg")) {
        browser = "Edge";
      } else if (ua.includes("Firefox")) {
        browser = "Firefox";
      } else if (ua.includes("Safari") && !ua.includes("Chrome")) {
        browser = "Safari";
      } else if (ua.includes("Opera") || ua.includes("OPR")) {
        browser = "Opera";
      } else if (ua.includes("MSIE") || ua.includes("Trident")) {
        browser = "Internet Explorer";
      }

      setFormData(prev => ({ ...prev, browser }));
      console.log("Browser detected:", browser);
    } catch (error) {
      console.error("Error detecting browser:", error);
      setFormData(prev => ({ ...prev, browser: "unknown" }));
    }
  }, []);

  // كشف نظام التشغيل
  useEffect(() => {
    try {
      const ua = navigator.userAgent;
      let os = "Unknown";

      if (ua.includes("Windows")) os = "Windows";
      else if (ua.includes("Android")) os = "Android";
      else if (ua.includes("iPhone") || ua.includes("iPad") || ua.includes("iPod")) os = "iOS";
      else if (ua.includes("Mac OS")) os = "Mac";
      else if (ua.includes("Linux")) os = "Linux";
      else if (ua.includes("X11")) os = "Unix";

      setFormData(prev => ({ ...prev, os }));
      console.log("Operating System detected:", os);
    } catch (error) {
      console.error("Error detecting OS:", error);
      setFormData(prev => ({ ...prev, os: "unknown" }));
    }
  }, []);

  // استخراج مصدر الزائر (Source)
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const utmSource = urlParams.get('utm_source');

      let source = "direct"; // الافتراضي

      if (utmSource) {
        source = utmSource;                    // facebook, google, tiktok, etc.
      } else if (document.referrer) {
        source = "referral";                   // جاء من رابط خارجي
      }

      setFormData(prev => ({ ...prev, source }));
      console.log("Lead Source:", source);
    } catch (error) {
      console.error("Error getting source:", error);
      setFormData(prev => ({ ...prev, source: "direct" }));
    }
  }, []);

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [honeypot, setHoneypot] = useState("");
  const [widgetKey, setWidgetKey] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");

  const SCRIPT_URL = "https://lead-for-api3.umiiomail.workers.dev/";

  const validateField = (name, value) => {
    let error = "";
    switch (name) {
      case "fullName":
        if (!value.trim()) error = "الاسم مطلوب";
        else if (value.trim().length < 5) error = "الاسم يجب أن يحتوي على 5 أحرف على الأقل";
        break;
      case "nationality":
        if (!value.trim()) {
          error = "الجنسية مطلوبة";
        } else if (value.trim().length > 30) {
          error = "الجنسية يجب أن لا تتجاوز 30 حرفاً";
        }
        break;
      case "address":
        if (!value.trim()) error = "المدينة مطلوبة";
        else if (value.trim().length < 3) error = "يرجى إدخال عنوان صحيح";
        break;
      case "phone":
        if (!value.trim()) error = "رقم الهاتف مطلوب";
        else if (!/^\+?[0-9]{9,15}$/.test(value)) error = "رقم الهاتف غير صالح";
        break;
      case "email":
        if (!value.trim()) error = "البريد الإلكتروني مطلوب";
        else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value)) error = "البريد الإلكتروني غير صالح";
        break;
      case "notes":
        if (!value.trim()) error = "الملاحظات مطلوبة";
        else if (value.trim().length > 100) error = "الحد الأقصى 100 محرف";
        break;
      default:
        break;
    }
    setErrors((prev) => ({ ...prev, [name]: error }));
    return error;
  };

  const validateAll = () => {
    const fields = ["fullName", "nationality", "address", "phone", "email", "notes"];
    const newErrors = {};
    fields.forEach((field) => {
      const error = validateField(field, formData[field]);
      if (error) newErrors[field] = error;
    });
    const allTouched = fields.reduce((acc, f) => ({ ...acc, [f]: true }), {});
    setTouched(allTouched);
    return Object.keys(newErrors).length === 0;
  };

  const isFormValid = () => {
    const requiredFields = ["fullName", "nationality", "address", "phone", "email", "notes"];
    const allFilled = requiredFields.every((f) => formData[f].trim() !== "");
    const noErrors = Object.values(errors).every((e) => e === "");
    return allFilled && noErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const finalValue = name === "phone" ? value.replace(/[^0-9+]/g, "") : value;
    setFormData({ ...formData, [name]: finalValue });
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!turnstileToken) { alert("يرجى إكمال التحقق الأمني"); return; }
    if (honeypot) return;
    if (!validateAll()) return;

    setIsSubmitting(true);
    setSubmitStatus(null);
    console.log("visitorId =", visitorId);
    console.log({ ...formData, website: honeypot, visitorId });

    try {
      console.log(formData);
      const response = await fetch(SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, website: honeypot, visitorId, turnstileToken }),
      });

      const result = await response.json();
      console.log("Worker Response:", result);

      if (!response.ok) throw new Error(result.message || "حدث خطأ أثناء الإرسال");

      setSubmitStatus("success");
      setFormData({ fullName: "", nationality: "", address: "", phone: "", email: "", notes: "" });
      setTurnstileToken("");
      setWidgetKey((prev) => prev + 1);
      setErrors({});
      setTouched({});
      setTimeout(() => { setSubmitStatus(null); }, 2000);

    } catch (error) {
      console.error(error);
      alert(error.message);
      setTurnstileToken("");
      setWidgetKey((prev) => prev + 1);
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="lead-section">
      <div className="overlay"></div>
      <div className="form-card">
        <form onSubmit={handleSubmit} dir="rtl">

          <label>الاسم الثلاثي</label>
          <div className="input-wrapper">
            <User size={18} className="input-icon" />
            <input type="text" name="fullName" placeholder="أدخل اسمك الثلاثي"
              value={formData.fullName} onChange={handleChange} onBlur={handleBlur} />
          </div>
          {errors.fullName && touched.fullName && <span className="error">{errors.fullName}</span>}

          <label>الجنسية</label>
          <div className="input-wrapper">
            <Globe size={18} className="input-icon" />
            <input type="text" name="nationality" placeholder="أدخل جنسيتك"
              value={formData.nationality} onChange={handleChange} onBlur={handleBlur} />
          </div>
          {errors.nationality && touched.nationality && <span className="error">{errors.nationality}</span>}
          <label>المدينة</label>
          <div className="input-wrapper">
            <MapPin size={18} className="input-icon" />
            <input type="text" name="address" placeholder="أدخل مدينتك"
              value={formData.address} onChange={handleChange} onBlur={handleBlur} />
          </div>
          {errors.address && touched.address && <span className="error">{errors.address}</span>}

          <label>رقم الهاتف</label>
          <div className="input-wrapper">
            <Phone size={18} className="input-icon" />
            <input type="tel" name="phone" placeholder="أدخل رقم هاتفك"
              value={formData.phone} onChange={handleChange} onBlur={handleBlur}
              dir="ltr" style={{ textAlign: "right" }} />
          </div>
          {errors.phone && touched.phone && <span className="error">{errors.phone}</span>}

          <label>البريد الإلكتروني</label>
          <div className="input-wrapper">
            <Mail size={18} className="input-icon" />
            <input type="email" name="email" placeholder="أدخل بريدك الإلكتروني"
              value={formData.email} onChange={handleChange} onBlur={handleBlur} />
          </div>
          {errors.email && touched.email && <span className="error">{errors.email}</span>}

          <label>التفاصيل</label>
          <div className="input-wrapper textarea-wrapper">
            <FileText size={18} className="input-icon input-icon--top" />
            <textarea name="notes" placeholder="اكتب التفاصيل هنا..."
              value={formData.notes} onChange={handleChange} onBlur={handleBlur} maxLength={100} />
          </div>
          {formData.notes.length > 0 && <div className="counter">{formData.notes.length} / 100</div>}
          {errors.notes && touched.notes && <span className="error">{errors.notes}</span>}

          {/* Honeypot */}
          <input type="text" name="website" value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1} autoComplete="off"
            style={{ display: "none" }} aria-hidden="true" />
          {/* Turnstile */}
          <div className="turnstile-wrapper">
            <Turnstile
              key={widgetKey}
              siteKey="0x4AAAAAADkmRR7dii5qICxc"
              onSuccess={(token) => setTurnstileToken(token)}
              options={{
                theme: "light",
                language: "ar",
                size: "normal",
                appearance: "interaction-only",   // أنظف شكل
              }}
            />
          </div>

          <button type="submit" disabled={isSubmitting || !isFormValid() || !turnstileToken}>
            <span>{isSubmitting ? "جاري الإرسال..." : "إرسال الطلب"}</span>
            {!isSubmitting && <span className="btn-icon">←</span>}
          </button>

          {submitStatus === "success" && <div className="success-msg">✅ تم إرسال طلبك بنجاح!</div>}
          {submitStatus === "error" && <div className="error-msg">❌ حدث خطأ، يرجى المحاولة مرة أخرى</div>}

        </form>
      </div>
    </section>
  );
}

export default LeadForm;