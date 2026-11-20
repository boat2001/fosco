import { PiStudentBold, PiChalkboardTeacher, PiNotebook, PiCalendarCheck } from "react-icons/pi";
import { useNavigate } from "react-router-dom";
import EmptyState from "../../components/ui/EmptyState";
import { formatTimeRangeWithMeridiem } from "../Academics/lectureTimeUtils";

const AcademicsCard = ({ lectures = [], studySchedules = [] }) => {
  const navigate = useNavigate();
  const totalItems = lectures.length + studySchedules.length;
  const buildPreviewTitle = (rawTitle, type) => {
    const title = String(rawTitle || "").trim();
    if (!title) {
      return type === "lecture"
        ? "Foundations of Curriculum Development and Classroom Assessment"
        : "Independent Study Session for Curriculum Design and Lesson Planning";
    }
    if (title.length >= 38) return title;
    return type === "lecture"
      ? `${title} and Instructional Practice`
      : `${title} for Revision, Reflection, and Practice`;
  };

  const handleLectureClick = (lecture, index) => {
    const lectureId = lecture?.id || lecture?._id || index;
    navigate(`/academics#lecture-${lectureId}`);
  };

  const handleStudyClick = () => {
    navigate("/academics");
  };

  return (
    <div className="card red dashboard-card dashboard-academics">
      <div className="card-head">
        <p className="card-head-text">
          Academics <span className="card-icon"><PiStudentBold /></span>
        </p>
        <span className="status">{totalItems.toString().padStart(2, '0')}</span>
      </div>
      <div className="card-contents academics-split">
        <section className="academics-block academics-block-top" aria-label="Lecture items">
          <div className="academics-block-head">
            <h3>Lectures</h3>
            <span>{lectures.length}</span>
          </div>
          {lectures.length === 0 ? (
            <EmptyState
              icon={<PiNotebook />}
              title="No lectures scheduled"
              message="Your lecture items will appear here."
            />
          ) : (
            lectures.map((lecture, index) => {
              const lectureTitle = lecture.courseTitle || lecture.courseName || lecture.course || lecture.title || "Lecture";
              return (
                <div
                  key={lecture?.id || lecture?._id || index}
                  className="ind-content each-lecture lecture-item clickable-card-item"
                  onClick={() => handleLectureClick(lecture, index)}
                >
                  <div className="lecture">
                    <span className="icons"><PiChalkboardTeacher /></span>
                    <span className="lecture-course">{buildPreviewTitle(lectureTitle, "lecture")}</span>
                  </div>
                  <span className="time">
                    {lecture.timeRange
                      ? formatTimeRangeWithMeridiem(lecture.timeRange)
                      : lecture.time || "Time TBA"}
                  </span>
                </div>
              );
            })
          )}
        </section>

        <section className="academics-block academics-block-bottom" aria-label="Study schedule items">
          <div className="academics-block-head">
            <h3>Study Schedules</h3>
            <span>{studySchedules.length}</span>
          </div>
          {studySchedules.length === 0 ? (
            <EmptyState
              icon={<PiCalendarCheck />}
              title="No study schedules"
              message="Your study plans will appear here."
            />
          ) : (
            studySchedules.map((schedule, index) => {
              const scheduleTitle = schedule.subject || schedule.title || "Study Schedule";
              return (
                <div
                  key={schedule?.id || schedule?._id || `study-${index}`}
                  className="ind-content each-study study-item clickable-card-item"
                  onClick={handleStudyClick}
                >
                  <div className="lecture">
                    <span className="icons"><PiCalendarCheck /></span>
                    <span className="lecture-course">{buildPreviewTitle(scheduleTitle, "study")}</span>
                  </div>
                  <span className="time">
                    {schedule.timeRange
                      ? formatTimeRangeWithMeridiem(schedule.timeRange)
                      : schedule.time || "Time TBA"}
                  </span>
                </div>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
};

export default AcademicsCard;

