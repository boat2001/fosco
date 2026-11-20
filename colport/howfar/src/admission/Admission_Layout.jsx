import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { useSearchParams } from "react-router-dom";
import Header from "./Ad_Header";
import Footer from "./Ad_Footer";
import Step_1 from "./steps/Step_1";
import Step_2 from "./steps/Step_2";
import Step_3 from "./steps/Step_3";
import Step_4 from "./steps/Step_4";
import Step_5 from "./steps/Step_5";
import Step_6 from "./steps/Step_6";
import "./styles.css";
import { api, safeRequest } from "../lib/api";

const ADMISSION_STEPS = [
  { id: 1, shortLabel: "Academic", title: "Academic Information" },
  { id: 2, shortLabel: "Contact", title: "Contact Information" },
  { id: 3, shortLabel: "Residence", title: "Residence Information" },
  { id: 4, shortLabel: "Payment", title: "Pay Admission Fees" },
  { id: 5, shortLabel: "Documents", title: "Upload Required Documents" },
  { id: 6, shortLabel: "Onboarding", title: "Student Onboarding" }
];

const buildDraftKey = (collegeId, admissionToken) =>
  `colport_admission_draft_${collegeId || "default"}_${admissionToken || "public"}`;

const parseAdmissionTokenPayload = (token) => {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = `${base64}${"=".repeat((4 - (base64.length % 4 || 4)) % 4)}`;
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const resolveStepFromApplication = (item) => {
  if (!item) return 1;
  if (String(item.status || "").toLowerCase() === "completed") return 6;

  const hasAcademicInfo = Boolean(
    item.applicationNumber &&
      item.firstName &&
      item.lastName &&
      item.programmeCategory &&
      item.programme
  );
  if (!hasAcademicInfo) return 1;

  const hasContactInfo = Boolean(item.email && item.phone && item.gender);
  if (!hasContactInfo) return 2;

  const hasResidenceInfo = Boolean(item.residence && item.parentName && item.parentPhone);
  if (!hasResidenceInfo) return 3;

  const hasPaymentInfo = Boolean(
    item.paymentStatus && item.paymentStatus !== "pending"
      ? true
      : item.paymentReference || item.paymentMethod
  );
  if (!hasPaymentInfo) return 4;

  return 5;
};

const buildPreviewOnboarding = ({ application, resolvedCollegeId, collegeName }) => ({
  applicationNumber: application.applicationNumber || "Preview",
  college: {
    code: resolvedCollegeId || "preview",
    name: collegeName || "Your College",
    shortName: null
  },
  student: {
    id: null,
    firstName: application.firstName || "",
    lastName: application.lastName || "",
    email: application.email || "",
    status: "preview"
  },
  activation: {
    isActive: false,
    paymentConfirmed: false,
    reason: "preview_mode"
  },
  reportDate: "To be announced",
  prospectusUrl: "",
  department: application.programme || "To be assigned",
  hall: "Hall allocation pending",
  portals: {
    ucc: "https://portal.ucc.edu.gh",
    howfar: "/"
  },
  accessLinks: {
    web: "/",
    android: "",
    ios: ""
  }
});

export default function Admission_Layout() {
  const [searchParams] = useSearchParams();
  const queryCollegeId = (
    searchParams.get("collegeId") ||
    searchParams.get("college") ||
    ""
  ).trim();
  const admissionToken = (searchParams.get("admissionToken") || "").trim();
  const admissionAmount = Number(searchParams.get("amount") || 0);
  const tokenPayload = useMemo(
    () => parseAdmissionTokenPayload(admissionToken),
    [admissionToken]
  );

  const [application, setApplication] = useState({
    applicationNumber: "",
    firstName: "",
    lastName: "",
    middleName: "",
    programmeCategory: "",
    programme: "",
    email: "",
    phone: "",
    gender: "",
    residence: "",
    digitalAddress: "",
    parentName: "",
    parentPhone: "",
    paymentMethod: "",
    paymentStatus: "pending",
    paymentReference: "",
    status: "in_progress",
    documents: []
  });
  const [resolvedCollegeId, setResolvedCollegeId] = useState(
    queryCollegeId || tokenPayload?.collegeId || ""
  );
  const [applicationId, setApplicationId] = useState(null);
  const [activeStep, setActiveStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [isLinkValidated, setIsLinkValidated] = useState(!admissionToken);
  const [onboardingData, setOnboardingData] = useState(null);
  const [loadingOnboarding, setLoadingOnboarding] = useState(false);
  const [collegeName, setCollegeName] = useState("");
  const draftKey = useMemo(
    () => buildDraftKey(resolvedCollegeId, admissionToken),
    [admissionToken, resolvedCollegeId]
  );
  const isWalkthroughMode = !String(application.applicationNumber || "").trim();

  useEffect(() => {
    if (queryCollegeId) {
      setResolvedCollegeId(queryCollegeId);
      return;
    }
    if (!resolvedCollegeId && tokenPayload?.collegeId) {
      setResolvedCollegeId(tokenPayload.collegeId);
    }
  }, [queryCollegeId, resolvedCollegeId, tokenPayload]);

  const updateField = (field, value) => {
    setSaveNotice("");
    setApplication((prev) => ({ ...prev, [field]: value }));
  };

  const persistLocalDraft = (nextApplication, nextStep = activeStep) => {
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          application: nextApplication,
          activeStep: nextStep,
          updatedAt: new Date().toISOString()
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const clearLocalDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed?.application) return;
      setApplication((prev) => ({ ...prev, ...parsed.application }));
      if (parsed?.activeStep) {
        setActiveStep((prev) => Math.max(prev, Number(parsed.activeStep) || 1));
      }
      setSaveNotice("Recovered your saved draft from this device.");
    } catch {
      // ignore storage errors
    }
  }, [draftKey]);

  useEffect(() => {
    let cancelled = false;

    const validateAccessLink = async () => {
      if (!admissionToken) {
        setIsLinkValidated(Boolean(resolvedCollegeId));
        return;
      }

      const hintedCollegeId = resolvedCollegeId || tokenPayload?.collegeId || "";
      if (!hintedCollegeId) {
        setIsLinkValidated(false);
        setError("Invalid admission link. Please use the original link from your college.");
        return;
      }

      const { data, error: validationError } = await safeRequest(() =>
        api.get("/admissions/validate-link", {
          collegeId: hintedCollegeId,
          admissionToken
        })
      );

      if (cancelled) return;

      if (validationError || !data?.valid) {
        setIsLinkValidated(false);
        setError(validationError || "Invalid admission link. Please request a fresh link.");
        return;
      }

      const payload = data.payload || {};
      setIsLinkValidated(true);
      setError("");
      if (payload.collegeId) setResolvedCollegeId(payload.collegeId);
      setApplication((prev) => ({
        ...prev,
        applicationNumber: prev.applicationNumber || payload.applicationNumber || "",
        email: prev.email || payload.email || ""
      }));
    };

    validateAccessLink();

    return () => {
      cancelled = true;
    };
  }, [admissionToken, resolvedCollegeId, tokenPayload]);

  useEffect(() => {
    const loadExisting = async () => {
      if (!resolvedCollegeId || !application.applicationNumber || !admissionToken || !isLinkValidated) return;
      const { data } = await safeRequest(() =>
        api.get(`/admissions/applications/${application.applicationNumber}`, {
          collegeId: resolvedCollegeId,
          admissionToken,
          email: application.email || undefined
        })
      );
      if (data) {
        setApplication((prev) => ({ ...prev, ...data }));
        setApplicationId(data._id || data.id || null);
        setActiveStep((prev) => Math.max(prev, resolveStepFromApplication(data)));
        clearLocalDraft();
      }
    };

    loadExisting();
  }, [
    application.applicationNumber,
    application.email,
    admissionToken,
    isLinkValidated,
    resolvedCollegeId
  ]);

  const saveApplication = async (updates = {}) => {
    const payload = {
      ...application,
      ...updates,
      applicationNumber: (updates.applicationNumber ?? application.applicationNumber ?? "").trim()
    };
    if (!payload.applicationNumber) {
      const localPayload = { ...payload };
      setApplication((prev) => ({ ...prev, ...localPayload }));
      persistLocalDraft(localPayload, activeStep);
      setError("");
      setSaveNotice("Walkthrough mode: progress is local until you add an application number.");
      return { data: localPayload, error: null, localOnly: true };
    }

    if (!resolvedCollegeId) {
      const localPayload = { ...payload };
      setApplication((prev) => ({ ...prev, ...localPayload }));
      persistLocalDraft(localPayload, activeStep);
      setError("");
      setSaveNotice(
        "Walkthrough mode: college link details are missing, so progress is saved locally only."
      );
      return { data: localPayload, error: null, localOnly: true };
    }

    if (admissionToken && !isLinkValidated) {
      const message = "This admission link could not be validated. Request a new link from your college.";
      setError(message);
      return { error: message };
    }

    setIsSaving(true);
    setError("");
    const { data, error: saveError } = await safeRequest(
      () =>
        api.post(
          "/admissions/applications",
          { ...payload, admissionToken: admissionToken || undefined },
          { params: { collegeId: resolvedCollegeId } }
        ),
      {
        errorTitle: "Could not save admission form",
        reportPath: "/help",
        allowRetry: true
      }
    );
    if (data) {
      setApplicationId(data._id || data.id || applicationId);
      setApplication((prev) => ({ ...prev, ...data }));
      persistLocalDraft({ ...application, ...payload, ...data }, activeStep);
    }
    if (saveError) {
      setError(saveError);
    }
    setIsSaving(false);
    return { data, error: saveError };
  };

  const handleNext = async (nextStep) => {
    const { error: saveError, localOnly } = await saveApplication();
    if (!saveError) {
      if (!localOnly) setSaveNotice("");
      setActiveStep(Math.min(ADMISSION_STEPS.length, nextStep));
    }
  };

  const handlePayOnline = async () => {
    const { error: saveError, localOnly } = await saveApplication({
      paymentMethod: "online",
      paymentStatus: "initiated"
    });
    if (saveError) return;
    if (localOnly) {
      setSaveNotice("Walkthrough mode: online payment is disabled until application number is added.");
      return;
    }

    if (!admissionAmount) {
      setError("Admission fee amount is missing in the admission link.");
      return;
    }

    const { data, error: paymentError } = await safeRequest(
      () =>
        api.post(
          "/payments/initialize",
          {
            amount: admissionAmount,
            applicationNumber: application.applicationNumber,
            admissionToken: admissionToken || undefined
          },
          { params: { collegeId: resolvedCollegeId } }
        ),
      {
        errorTitle: "Unable to start payment",
        reportPath: "/help",
        allowRetry: true
      }
    );
    if (paymentError) {
      setError(paymentError);
      return;
    }

    const authorizationUrl = data?.authorization_url || data?.authorizationUrl;
    if (!authorizationUrl) {
      setError("Payment authorization URL not returned.");
      return;
    }
    window.location.href = authorizationUrl;
  };

  const handlePayAtBank = async (reference) => {
    if (!reference?.trim()) {
      setError("Enter the bank reference or teller number.");
      return;
    }
    const { error: saveError } = await saveApplication({
      paymentMethod: "bank",
      paymentReference: reference.trim(),
      paymentStatus: "submitted"
    });
    if (!saveError) {
      setSaveNotice("Bank payment details saved. Continue when ready.");
      setActiveStep(5);
    }
  };

  const handleUploadDocument = async ({ name, url }) => {
    if (isWalkthroughMode) {
      const nextDocuments = [
        ...(Array.isArray(application.documents) ? application.documents : []),
        { name, url, uploadedAt: new Date().toISOString(), preview: true }
      ];
      setApplication((prev) => ({ ...prev, documents: nextDocuments }));
      persistLocalDraft({ ...application, documents: nextDocuments }, activeStep);
      setError("");
      setSaveNotice("Walkthrough mode: document stored locally.");
      return true;
    }

    let appId = applicationId;
    if (!appId) {
      const { data, error: saveError } = await saveApplication();
      if (saveError) return false;
      appId = data?._id || data?.id;
    }
    if (!appId) return false;

    const { data, error: uploadError } = await safeRequest(
      () =>
        api.post(
          `/admissions/applications/${appId}/documents`,
          { name, url, email: application.email, admissionToken: admissionToken || undefined },
          { params: { collegeId: resolvedCollegeId } }
        ),
      {
        successMessage: "Document uploaded successfully.",
        errorTitle: "Document upload failed",
        reportPath: "/help",
        allowRetry: true
      }
    );
    if (uploadError) {
      setError(uploadError);
      return false;
    }
    if (data) {
      setApplication((prev) => ({ ...prev, documents: data.documents || prev.documents }));
      persistLocalDraft(
        { ...application, documents: data.documents || application.documents },
        activeStep
      );
    }
    return true;
  };

  const handleSaveForLater = async () => {
    setError("");
    persistLocalDraft({ ...application }, activeStep);

    if (!resolvedCollegeId || !application.applicationNumber?.trim()) {
      setSaveNotice(
        "Draft saved on this device. Add your application number later to sync online."
      );
      return;
    }

    const { error: saveError } = await saveApplication();
    if (saveError) return;
    setSaveNotice("Progress saved. You can continue later with this same admission link.");
  };

  const handleProceedToOnboarding = async () => {
    const { error: saveError } = await saveApplication({ status: "submitted" });
    if (!saveError) {
      setSaveNotice("");
      setActiveStep(6);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadOnboarding = async () => {
      if (activeStep !== 6) return;
      if (!application.applicationNumber?.trim()) {
        setLoadingOnboarding(false);
        setOnboardingData(
          buildPreviewOnboarding({
            application,
            resolvedCollegeId,
            collegeName
          })
        );
        return;
      }
      if (!resolvedCollegeId) return;

      setLoadingOnboarding(true);
      const { data, error: onboardingError } = await safeRequest(() =>
        api.get(`/admissions/applications/${application.applicationNumber}/onboarding`, {
          collegeId: resolvedCollegeId,
          admissionToken: admissionToken || undefined,
          email: application.email || undefined
        })
      );

      if (cancelled) return;

      if (onboardingError) {
        setError(onboardingError);
        setLoadingOnboarding(false);
        return;
      }

      setError("");
      setOnboardingData(data);
      if (data?.college?.name) setCollegeName(data.college.name);
      if (data?.activation?.isActive) clearLocalDraft();
      setLoadingOnboarding(false);
    };

    loadOnboarding();

    return () => {
      cancelled = true;
    };
  }, [
    activeStep,
    admissionToken,
    application.applicationNumber,
    application.email,
    resolvedCollegeId
  ]);

  return (
    <>
      <Header collegeName={collegeName} collegeCode={resolvedCollegeId} />

      <main className="main admission-layout">
        <Helmet><title>Admissions | Howfar</title></Helmet>
        <div className="admission-shell">
          <section className="admission-message-card">
            <p className="admission-badge">🎉 congrats! on your admission</p>
            <h1>Welcome to your admission form</h1>
            <p>
              Complete one step at a time. Your details are saved as you continue.
            </p>
            {saveNotice && <p className="admission-save-note">{saveNotice}</p>}
            {error && <p className="admission-error">{error}</p>}
          </section>

          <section className="admission-progress-wrap" aria-label="Admission form progress">
            <ol className="admission-progress">
              {ADMISSION_STEPS.map((step) => {
                const isCompleted = step.id < activeStep;
                const isActive = step.id === activeStep;
                return (
                  <li
                    key={step.id}
                    className={`ad-progress-step${isActive ? " active" : ""}${isCompleted ? " completed" : ""}`}
                  >
                    <button
                      type="button"
                      disabled={step.id > activeStep}
                      onClick={() => setActiveStep(step.id)}
                    >
                      <span className="step-number">{step.id}</span>
                      <span className="step-label">{step.shortLabel}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="admission-step-panel">
            {activeStep === 1 && (
              <Step_1
                values={application}
                onChange={updateField}
                onSaveForLater={handleSaveForLater}
                onNext={() => handleNext(2)}
                allowBypassValidation={isWalkthroughMode}
                allowSkipApplicationNumber={isWalkthroughMode}
                isSaving={isSaving}
              />
            )}

            {activeStep === 2 && (
              <Step_2
                values={application}
                onChange={updateField}
                onBack={() => setActiveStep(1)}
                onSaveForLater={handleSaveForLater}
                onNext={() => handleNext(3)}
                allowBypassValidation={isWalkthroughMode}
                isSaving={isSaving}
              />
            )}

            {activeStep === 3 && (
              <Step_3
                values={application}
                onChange={updateField}
                onBack={() => setActiveStep(2)}
                onSaveForLater={handleSaveForLater}
                onNext={() => handleNext(4)}
                allowBypassValidation={isWalkthroughMode}
                isSaving={isSaving}
              />
            )}

            {activeStep === 4 && (
              <Step_4
                values={application}
                onChange={updateField}
                onBack={() => setActiveStep(3)}
                onSaveForLater={handleSaveForLater}
                onNext={() => handleNext(5)}
                onPayOnline={handlePayOnline}
                onPayAtBank={handlePayAtBank}
                allowContinueWithoutPayment={isWalkthroughMode}
                isSaving={isSaving}
              />
            )}

            {activeStep === 5 && (
              <Step_5
                documents={application.documents || []}
                onUpload={handleUploadDocument}
                onBack={() => setActiveStep(4)}
                onSaveForLater={handleSaveForLater}
                onNext={handleProceedToOnboarding}
                isSaving={isSaving}
              />
            )}

            {activeStep === 6 && (
              <Step_6
                values={application}
                onboarding={onboardingData}
                loading={loadingOnboarding}
                onBack={() => setActiveStep(5)}
                onSaveForLater={handleSaveForLater}
                isSaving={isSaving}
              />
            )}
          </section>

          <Footer />
        </div>
      </main>
    </>
  );
}
