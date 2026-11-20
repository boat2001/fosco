import { useState } from "react";

const requiredDocuments = [
  { key: "admission-letter", label: "Admission Letter" },
  { key: "results", label: "WASSCE Results" },
  { key: "id-card", label: "Birth Certificate / Ghana Card" },
  { key: "photo", label: "Passport Photo" }
];

export default function Step_5({
  documents = [],
  onUpload,
  onBack,
  onSaveForLater,
  onNext,
  isSaving
}) {
  const [selectedFiles, setSelectedFiles] = useState({});
  const [uploadingKey, setUploadingKey] = useState(null);

  const uploadedNames = new Set(documents.map((doc) => doc.name));

  const handleFileChange = (docKey, file) => {
    setSelectedFiles((prev) => ({ ...prev, [docKey]: file }));
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Unable to read file"));
      reader.readAsDataURL(file);
    });

  const handleUpload = async (doc) => {
    const file = selectedFiles[doc.key];
    if (!file) return;
    setUploadingKey(doc.key);
    try {
      const url = await readFileAsDataUrl(file);
      await onUpload?.({ name: doc.label, url });
    } catch {
      // ignore
    }
    setUploadingKey(null);
  };

  return (
    <section className="ad-step-card">
      <div className="ad-step-head">
        <h2>Step 5: Upload Required Documents</h2>
        <p>Upload clear copies of the listed documents to complete your admission.</p>
      </div>
      <div className="ad-step-form">
        <span className="ad-note">Upload the following required documents:</span>

        <div className="ad-document-list">
          {requiredDocuments.map((doc) => (
            <div key={doc.key} className="ad-document-item">
              <label>{doc.label}</label>
              <input
                type="file"
                className="input"
                onChange={(event) => handleFileChange(doc.key, event.target.files?.[0])}
              />
              <div className="ad-document-actions">
                <button
                  className="ad-btn secondary"
                  type="button"
                  onClick={() => handleUpload(doc)}
                  disabled={isSaving || uploadingKey === doc.key}
                >
                  {uploadingKey === doc.key ? "Uploading..." : uploadedNames.has(doc.label) ? "Re-upload" : "Upload"}
                </button>
                {uploadedNames.has(doc.label) && (
                  <span className="ad-uploaded">Uploaded</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="ad-nav-actions">
          <button className="ad-btn ghost" type="button" onClick={onBack} disabled={isSaving}>
            Back
          </button>
          <button className="ad-btn save-later" type="button" onClick={onSaveForLater} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save & continue later"}
          </button>
          <button className="ad-btn primary" type="button" onClick={onNext} disabled={isSaving}>
            Continue to onboarding
          </button>
        </div>
      </div>
    </section>
  );
}
