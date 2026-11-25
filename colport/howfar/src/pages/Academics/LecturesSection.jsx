import {
  PiChalkboardTeacher,
  PiMapPin,
  PiGraduationCap,
  PiClock,
  PiPlus,
  PiNotePencil,
  PiTrash
} from "react-icons/pi";
import { useEffect, useState } from "react";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { api, safeRequest } from "../../lib/api";
import { deriveLectureStatuses, formatTimeRangeWithMeridiem } from "./lectureTimeUtils";

const STAGE_BY_STATUS = {
  ongoing: "Ongoing",
  upcoming: "Up Next",
  following: "Following",
  later: "Later",
  completed: "Completed"
};

const STATUS_ORDER = ["ongoing", "upcoming", "later", "following", "completed"];

const getStatusRank = (status) => {
  const index = STATUS_ORDER.indexOf(status);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
};

const sortLecturesByStatus = (items) =>
  [...items].sort((left, right) => getStatusRank(left?.status) - getStatusRank(right?.status));

export default function LecturesSection({
  lectures = [],
  isLoading,
  onAddLecture,
  onEditLecture,
  onLectureChange
}) {
  const [localLectures, setLocalLectures] = useState(lectures);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDeleteLecture, setPendingDeleteLecture] = useState(null);
  const [clockTick, setClockTick] = useState(Date.now());
  const displayLectures = sortLecturesByStatus(deriveLectureStatuses(localLectures, new Date(clockTick)));
  const activeLectures = displayLectures.filter((item) => item?.status !== "completed");
  const completedLectures = displayLectures.filter((item) => item?.status === "completed");
  const ongoingLectures = displayLectures.filter((item) => item?.status === "ongoing");
  const upcomingLectures = displayLectures.filter((item) => item?.status === "upcoming");
  const laterLectures = displayLectures.filter(
    (item) => item?.status === "later" || item?.status === "following"
  );
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setLocalLectures(lectures);
  }, [lectures]);

  useEffect(() => {
    const intervalId = setInterval(() => setClockTick(Date.now()), 15000);
    return () => clearInterval(intervalId);
  }, []);

  const handleDeleteLecture = (lecture) => {
    setPendingDeleteLecture(lecture || null);
  };

  const closeDeleteModal = () => {
    if (isSaving) return;
    setPendingDeleteLecture(null);
  };

  const confirmDeleteLecture = async () => {
    const lecture = pendingDeleteLecture;
    const lectureId = lecture?.id || lecture?._id;
    if (!lectureId) return;
    setIsSaving(true);
    const { error } = await safeRequest(() => api.del(`/academics/schedule/${lectureId}`));
    if (!error) {
      setLocalLectures((prev) => prev.filter((item) => (item.id || item._id) !== lectureId));
      onLectureChange?.(lecture, true, "delete");
      setPendingDeleteLecture(null);
    }
    setIsSaving(false);
  };

  return (
    <>
      <div className="lectures-section container">
      <div
        className="container-head btn-primary collapsible-head"
        role="button"
        tabIndex={0}
        aria-expanded={!isCollapsed}
        onClick={() => setIsCollapsed((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsCollapsed((prev) => !prev);
          }
        }}
      >
        <div className="head-text">
          <PiChalkboardTeacher className="head-icon" />
          <h2>Lectures Today</h2>
        </div>
        <div className="section-actions">
          <button
            className="action-btn add-btn"
            onClick={(event) => {
              event.stopPropagation();
              onAddLecture?.();
            }}
          >
            <PiPlus /> Add Lecture
          </button>
        </div>
      </div>

      {isCollapsed ? (
        <div className="container-collapsed-summary">
          <span>{displayLectures.length} total lecture item(s)</span>
          <span>{ongoingLectures.length} now</span>
          <span>{upcomingLectures.length} next</span>
          <span>{laterLectures.length} later</span>
        </div>
      ) : (
        <div className="container-body">
          {isLoading ? (
            <div className="skeleton-grid">
              {[0, 1, 2].map((item) => (
                <div key={item} className="skeleton-card">
                  <Skeleton style={{ width: "40%", height: 12 }} />
                  <Skeleton style={{ width: "65%", height: 12 }} />
                  <Skeleton style={{ width: "50%", height: 12 }} />
                </div>
              ))}
            </div>
          ) : displayLectures.length === 0 ? (
            <EmptyState
              icon={<PiChalkboardTeacher />}
              title="No lectures scheduled"
              message="Lectures will show up once your timetable is published."
            />
          ) : (
            <>
              <div className="lecture-list">
                {activeLectures.map((lecture, index) => (
                  <LectureCard
                    key={`${lecture.id || lecture._id || "lecture"}-${index}`}
                    lecture={lecture}
                    index={index}
                    onEdit={() => onEditLecture?.(lecture)}
                    onDelete={() => handleDeleteLecture(lecture)}
                    isSaving={isSaving}
                  />
                ))}

                {completedLectures.length ? (
                  <div className="academic-completed-divider" role="separator" aria-label="Completed lectures">
                    <span>Completed</span>
                  </div>
                ) : null}

                {completedLectures.map((lecture, index) => (
                  <LectureCard
                    key={`${lecture.id || lecture._id || "completed-lecture"}-${index}`}
                    lecture={lecture}
                    index={activeLectures.length + index}
                    onEdit={() => onEditLecture?.(lecture)}
                    onDelete={() => handleDeleteLecture(lecture)}
                    isSaving={isSaving}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      </div>

      <ConfirmModal
        isOpen={Boolean(pendingDeleteLecture)}
        title="Delete lecture?"
        message={`"${pendingDeleteLecture?.courseTitle || pendingDeleteLecture?.courseName || "This lecture"}" will be removed from your timetable.`}
        confirmText="Delete"
        cancelText="Keep"
        onClose={closeDeleteModal}
        onConfirm={confirmDeleteLecture}
        isLoading={isSaving}
      />
    </>
  );
}

function LectureCard({
  lecture,
  index,
  onEdit,
  onDelete,
  isSaving
}) {
  const lectureId = lecture?.id || lecture?._id || index;
  const titleText = lecture?.courseTitle || lecture?.courseName || "Lecture";
  const locationText = lecture?.venue || lecture?.location || "Lecture hall not set";
  const instructorText = lecture?.instructor || "Lecturer not set";
  const timeText = lecture?.timeRange
    ? formatTimeRangeWithMeridiem(lecture.timeRange)
    : "Time TBA";
  const durationText = lecture?.duration || "Hours TBA";
  const courseCodeText = lecture?.courseCode || "";
  const statusText = STAGE_BY_STATUS[lecture?.status] || "Following";
  const statusClass = lecture?.status || "later";

  return (
    <div className={`academic-timeline-item lecture-timeline-item status-${statusClass}`}>
      <span className={`academic-timeline-node status-${statusClass}`} aria-hidden="true">
        <PiChalkboardTeacher />
      </span>

      <article
        id={`lecture-${lectureId}`}
        className={`schedule-item-card lecture-card status-${statusClass}`}
      >
        <div className="schedule-item-main">
          <div className="schedule-item-top">
            <span className="course-code-pill">{courseCodeText || "COURSE"}</span>
            <span className="schedule-hours-pill">{durationText}</span>
          </div>

          <h3 className="schedule-item-title">{titleText}</h3>
          <div className="schedule-item-divider" />

          <div className="schedule-item-meta-row">
            <span className="schedule-meta-item">
              <PiMapPin className="schedule-meta-icon" />
              <span className="schedule-meta-value">{locationText}</span>
            </span>
            <span className="schedule-meta-item">
              <PiGraduationCap className="schedule-meta-icon" />
              <span className="schedule-meta-value">{instructorText}</span>
            </span>
            <span className="schedule-meta-item meta-time">
              <PiClock className="schedule-meta-icon" />
              <span className="schedule-meta-value">{timeText}</span>
            </span>
          </div>

          <div className="schedule-item-footer">
            <span className={`status-btn status-${statusClass}`}>
              {statusText}
            </span>

            <div className="schedule-item-actions">
              <button
                className="academic-action-btn"
                title="Edit"
                disabled={isSaving}
                onClick={onEdit}
              >
                <PiNotePencil />
              </button>
              <button
                className="academic-action-btn action-danger-btn"
                title="Delete"
                disabled={isSaving}
                onClick={onDelete}
              >
                <PiTrash />
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
