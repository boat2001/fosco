import { Helmet } from "react-helmet";
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { PiBookOpen, PiChalkboardTeacher } from "react-icons/pi";
import "./Academics.css"
import QuickStats from "./QuickStats";
import LecturesSection from "./LecturesSection";
import StudySchedule from "./StudySchedule";
// import LibrarySection from "./LibrarySection"; // MVP: temporarily disabled
import EmptyState from "../../components/ui/EmptyState";
import ScheduleModal from "./ScheduleModal";
import RequestModal from "../../components/ui/RequestModal";
import InfoModal from "../../components/ui/InfoModal";
import { api, safeRequest } from "../../lib/api";
import {
  findScheduleConflict,
  formatScheduleConflictMessage,
  getDurationFromRange,
  getLectureStatusForPayload
} from "./lectureTimeUtils";

export default function Academics() {
  // get name of today
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });
  
  // State for academic data
  const [academicData, setAcademicData] = useState({
    lectures: [],
    studySchedules: [],
    libraryStats: null,
    libraryResources: [],
    quickLinks: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showLectureModal, setShowLectureModal] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [showLibraryRequest, setShowLibraryRequest] = useState(false);
  const [isSavingLecture, setIsSavingLecture] = useState(false);
  const [clashNotice, setClashNotice] = useState("");
  const [didAutoScroll, setDidAutoScroll] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const loadAcademics = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() => api.get('/academics/summary'));
      if (data) {
        setAcademicData({
          lectures: data.lectures || [],
          studySchedules: data.studySchedules || [],
          libraryStats: data.libraryStats || null,
          libraryResources: data.libraryResources || [],
          quickLinks: data.quickLinks || []
        });
      } else if (loadError) {
        setError(loadError);
        setAcademicData({
          lectures: [],
          studySchedules: [],
          libraryStats: null,
          libraryResources: [],
          quickLinks: []
        });
      }
      setIsLoading(false);
    };
    loadAcademics();
  }, []);

  useEffect(() => {
    if (didAutoScroll || isLoading) return;
    const hash = (location.hash || "").replace("#", "").trim();
    if (!hash) return;
    const node = document.getElementById(hash);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
      setDidAutoScroll(true);
    }
  }, [location.hash, didAutoScroll, isLoading, academicData.lectures]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const layoutBody = document.querySelector(".layout-body");
    const mainContent = document.querySelector(".ad-main-content");
    layoutBody?.classList.add("page-no-inner-scroll");
    mainContent?.classList.add("page-no-inner-scroll");
    return () => {
      layoutBody?.classList.remove("page-no-inner-scroll");
      mainContent?.classList.remove("page-no-inner-scroll");
    };
  }, []);

  const handleLectureSubmit = async (payload) => {
    const editingId = editingLecture?.id || editingLecture?._id;
    const timeRange = payload.timeRange || "";
    const conflict = findScheduleConflict({
      candidate: {
        ...payload,
        kind: "lecture",
        timeRange
      },
      lectures: academicData.lectures,
      studySchedules: academicData.studySchedules,
      excludeId: editingId
    });
    if (conflict) {
      setClashNotice(formatScheduleConflictMessage(conflict));
      return;
    }

    setIsSavingLecture(true);
    const duration = getDurationFromRange(timeRange);
    const status = getLectureStatusForPayload(
      {
        ...payload,
        timeRange
      },
      academicData.lectures,
      editingId
    );
    const normalizedPayload = {
      ...payload,
      courseTitle: payload.courseTitle || payload.courseName,
      location: payload.location || payload.venue || "",
      timeRange,
      duration,
      status
    };
    delete normalizedPayload.venue;
    const request = editingId
      ? safeRequest(() =>
        api.patch(`/academics/schedule/${editingId}`, {
          ...normalizedPayload,
          kind: "lecture"
        })
      )
      : safeRequest(() =>
        api.post("/academics/schedule", {
          ...normalizedPayload,
          kind: "lecture"
        })
      );
    const { data, error: saveError } = await request;
    if (data) {
      setAcademicData((prev) => ({
        ...prev,
        lectures: editingId
          ? prev.lectures.map((item) => ((item.id || item._id) === editingId ? data : item))
          : [data, ...prev.lectures]
      }));
      setEditingLecture(null);
      setShowLectureModal(false);
    } else if (saveError) {
      setError(saveError);
    }
    setIsSavingLecture(false);
  };

  const handleLectureChange = (item, _isUpdate, action) => {
    if (!item) return;
    const itemId = item.id || item._id;
    setAcademicData((prev) => {
      if (action === "delete") {
        return {
          ...prev,
          lectures: prev.lectures.filter((entry) => (entry.id || entry._id) !== itemId)
        };
      }
      const updated = prev.lectures.filter((entry) => (entry.id || entry._id) !== itemId);
      return { ...prev, lectures: [item, ...updated] };
    });
  };

  const handleScheduleChange = (item, _isUpdate, action) => {
    if (!item) return;
    const itemId = item.id || item._id;
    setAcademicData((prev) => {
      if (action === "delete") {
        return {
          ...prev,
          studySchedules: prev.studySchedules.filter((entry) => (entry.id || entry._id) !== itemId)
        };
      }
      const updated = prev.studySchedules.filter((entry) => (entry.id || entry._id) !== itemId);
      return { ...prev, studySchedules: [item, ...updated] };
    });
  };

  // const libraryResourceCount = (academicData.libraryResources || []).reduce(
  //   (count, category) => count + (category.materials?.length || 0),
  //   0
  // );

  const quickStats =
    Array.isArray(academicData.quickLinks) && academicData.quickLinks.length > 0
      ? academicData.quickLinks
      : [
        {
          label: "Lectures Today",
          count: academicData.lectures?.length || 0,
          icon: "lecture"
        },
        {
          label: "Study Schedule",
          count: academicData.studySchedules?.length || 0,
          icon: "study"
        }
      ];

  return (
    <main className="main academics">
      <Helmet><title>Academics | Howfar</title></Helmet>
      
      <div className="academics-header">
        <h1 className="page-head">Academics</h1>
        <div className="academic-status">
          {/* <span className="status-label">Today's Schedule</span> */}
          <span className="status-value">{today}</span>
        </div>
      </div>
      
      <div className="greeting">
        <span>Stay on track with your studies. Never miss a lecture or schedule.</span>
      </div>
      
      <hr />
      
      {/* Quick Stats */}
      <QuickStats quickLinks={quickStats} isLoading={isLoading} />
      
      <div className="academics-container">
        {/* Grouped Lectures */}
        {error && (
          <div className="academics-error">
            <EmptyState
              icon={<PiChalkboardTeacher />}
              title="Unable to load academics"
              message={error}
            />
          </div>
        )}
        <LecturesSection
          lectures={academicData.lectures}
          isLoading={isLoading}
          onAddLecture={() => {
            setEditingLecture(null);
            setShowLectureModal(true);
          }}
          onEditLecture={(lecture) => {
            setEditingLecture(lecture);
            setShowLectureModal(true);
          }}
          onLectureChange={handleLectureChange}
        />
        
        {/* Study Schedule */}
        <StudySchedule
          lectures={academicData.lectures}
          schedules={academicData.studySchedules}
          isLoading={isLoading}
          onScheduleChange={handleScheduleChange}
        />

        <section className="library-coming-soon-section container" aria-label="Library coming soon">
          <div className="container-head btn-library">
            <div className="head-text">
              <PiBookOpen className="head-icon" />
              <h2>Library</h2>
            </div>
            <span className="coming-soon-chip">Coming Soon</span>
          </div>
          <div className="container-body">
            <div className="library-coming-soon-card">
              <div className="library-coming-soon-blur" aria-hidden="true">
                <div className="library-coming-soon-row">
                  <span className="library-soon-pill">Course Materials</span>
                  <span className="library-soon-pill">Past Questions</span>
                  <span className="library-soon-pill">Video Lessons</span>
                </div>
                <div className="library-coming-soon-grid">
                  <div className="library-coming-soon-item" />
                  <div className="library-coming-soon-item" />
                  <div className="library-coming-soon-item" />
                </div>
              </div>
              <div className="library-coming-soon-overlay">
                <p>
                  Digital library resources and material requests will be available here soon.
                </p>
              </div>
            </div>
          </div>
        </section>
        
        {/* MVP: Library section is temporarily disabled */}
        {/*
        <LibrarySection
          stats={academicData.libraryStats}
          materials={academicData.libraryResources}
          isLoading={isLoading}
          onRequestMaterial={() => setShowLibraryRequest(true)}
        />
        */}
      </div>

      <ScheduleModal
        isOpen={showLectureModal}
        mode="lecture"
        initialData={editingLecture}
        isSaving={isSavingLecture}
        onClose={() => {
          setEditingLecture(null);
          setShowLectureModal(false);
        }}
        onSubmit={handleLectureSubmit}
      />

      <RequestModal
        isOpen={showLibraryRequest}
        title="Request library material"
        category="Library"
        onClose={() => setShowLibraryRequest(false)}
        onSubmit={async (payload) => {
          const { error } = await safeRequest(() => api.post("/tickets", payload));
          if (!error) {
            setShowLibraryRequest(false);
            return true;
          }
          setError(error);
          return false;
        }}
      />

      <InfoModal
        isOpen={Boolean(clashNotice)}
        title="Schedule Time Clash"
        message={clashNotice}
        buttonText="Okay"
        onClose={() => setClashNotice("")}
      />

    </main>
  );
}

