const MINUTES_IN_DAY = 24 * 60;

export function parseTimeToMinutes(timeValue) {
  if (!timeValue) return null;
  const value = String(timeValue).trim();
  if (!value) return null;

  const twentyFourHour = value.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (twentyFourHour) {
    const hours = Number(twentyFourHour[1]);
    const minutes = Number(twentyFourHour[2]);
    return hours * 60 + minutes;
  }

  const twelveHour = value.match(/^(\d{1,2}):([0-5]\d)\s*([AaPp][Mm])$/);
  if (twelveHour) {
    let hours = Number(twelveHour[1]) % 12;
    const minutes = Number(twelveHour[2]);
    const period = twelveHour[3].toUpperCase();
    if (period === "PM") hours += 12;
    return hours * 60 + minutes;
  }

  return null;
}

export function splitTimeRange(timeRange) {
  if (!timeRange) return { start: "", end: "" };
  const raw = String(timeRange).trim();
  const parts = raw.split(/\s*-\s*/);
  if (parts.length < 2) return { start: "", end: "" };
  const start = parts[0]?.trim() || "";
  const end = parts[1]?.trim() || "";
  return { start, end };
}

export function buildTimeRange(startTime, endTime) {
  if (!startTime || !endTime) return "";
  return `${startTime} - ${endTime}`;
}

export function toTimeInputValue(timeValue) {
  const minutes = parseTimeToMinutes(timeValue);
  if (minutes === null) return "";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function formatMinutesToMeridiem(totalMinutes) {
  if (!Number.isFinite(totalMinutes) || totalMinutes < 0) return "";
  const normalized = ((totalMinutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatTimeWithMeridiem(timeValue) {
  const minutes = parseTimeToMinutes(timeValue);
  if (minutes === null) return String(timeValue || "").trim();
  return formatMinutesToMeridiem(minutes);
}

export function formatTimeRangeWithMeridiem(timeRange) {
  const { start, end } = splitTimeRange(timeRange);
  if (!start || !end) return String(timeRange || "").trim();
  const startText = formatTimeWithMeridiem(start);
  const endText = formatTimeWithMeridiem(end);
  if (!startText || !endText) return String(timeRange || "").trim();
  return `${startText} - ${endText}`;
}

export function minutesToDurationLabel(totalMinutes) {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

export function getDurationFromRange(timeRange) {
  const { start, end } = splitTimeRange(timeRange);
  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) return "";
  return minutesToDurationLabel(endMinutes - startMinutes);
}

function getNowMinutes(now = new Date()) {
  return now.getHours() * 60 + now.getMinutes();
}

function getFutureLabelByPosition(index) {
  if (index <= 0) return "upcoming";
  if (index === 1) return "later";
  return "following";
}

export function deriveLectureStatuses(lectures = [], now = new Date()) {
  const nowMinutes = getNowMinutes(now);
  const normalized = lectures.map((lecture, index) => {
    const { start, end } = splitTimeRange(lecture?.timeRange);
    const startMinutes = parseTimeToMinutes(start);
    const endMinutes = parseTimeToMinutes(end);
    const key = lecture?.id || lecture?._id || `lecture-${index}`;
    return {
      lecture,
      key,
      startMinutes,
      endMinutes
    };
  });

  const futureLectures = normalized
    .filter((entry) => entry.startMinutes !== null && entry.startMinutes > nowMinutes)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const futureStatusMap = new Map(
    futureLectures.map((entry, index) => [entry.key, getFutureLabelByPosition(index)])
  );

  return normalized.map((entry) => {
    const { lecture, key, startMinutes, endMinutes } = entry;
    let resolvedStatus = lecture?.status || "upcoming";

    if (startMinutes !== null && endMinutes !== null) {
      if (startMinutes <= nowMinutes && endMinutes > nowMinutes) {
        resolvedStatus = "ongoing";
      } else if (endMinutes <= nowMinutes) {
        resolvedStatus = "completed";
      } else {
        resolvedStatus = futureStatusMap.get(key) || "upcoming";
      }
    }

    return {
      ...lecture,
      status: resolvedStatus
    };
  });
}

export function getLectureStatusForPayload(candidate, existingLectures = [], editingId) {
  const tempId = "__candidate__";
  const candidateEntry = { ...candidate, id: tempId, _id: tempId };
  const baseEntries = existingLectures.filter((item) => {
    const itemId = item?.id || item?._id;
    return editingId ? itemId !== editingId : true;
  });
  const resolved = deriveLectureStatuses([...baseEntries, candidateEntry]);
  const selected = resolved.find((item) => (item.id || item._id) === tempId);
  return selected?.status || "upcoming";
}

export function isValidLectureTimeRange(startTime, endTime) {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);
  if (startMinutes === null || endMinutes === null) return false;
  return startMinutes >= 0 && endMinutes <= MINUTES_IN_DAY && endMinutes > startMinutes;
}

function resolveScheduleKind(item = {}) {
  const rawKind = String(item.kind || "").toLowerCase();
  if (rawKind === "lecture") return "lecture";
  if (rawKind === "study") return "study";
  if (item.courseTitle || item.courseName || item.courseCode) return "lecture";
  return "study";
}

function resolveScheduleTitle(item = {}) {
  return (
    item.courseTitle ||
    item.courseName ||
    item.subject ||
    item.title ||
    "Untitled schedule"
  );
}

function toRangeMinutes(timeRange) {
  const { start, end } = splitTimeRange(timeRange);
  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    return null;
  }
  return { startMinutes, endMinutes };
}

function rangesOverlap(left, right) {
  return left.startMinutes < right.endMinutes && right.startMinutes < left.endMinutes;
}

export function findScheduleConflict({
  candidate,
  lectures = [],
  studySchedules = [],
  excludeId
}) {
  const candidateRange = toRangeMinutes(candidate?.timeRange);
  if (!candidateRange) return null;

  const pool = [
    ...lectures.map((item) => ({ ...item, kind: item.kind || "lecture" })),
    ...studySchedules.map((item) => ({ ...item, kind: item.kind || "study" }))
  ];

  for (const existing of pool) {
    const existingId = existing?.id || existing?._id;
    if (excludeId && existingId === excludeId) continue;

    const existingRange = toRangeMinutes(existing?.timeRange);
    if (!existingRange) continue;

    if (rangesOverlap(candidateRange, existingRange)) {
      const kind = resolveScheduleKind(existing);
      return {
        id: existingId,
        kind,
        title: resolveScheduleTitle(existing),
        timeRange: formatTimeRangeWithMeridiem(existing.timeRange || "")
      };
    }
  }

  return null;
}

export function formatScheduleConflictMessage(conflict) {
  if (!conflict) return "";
  const label = conflict.kind === "lecture" ? "lecture" : "study schedule";
  const title = conflict.title || "Untitled schedule";
  const time = conflict.timeRange ? ` (${conflict.timeRange})` : "";
  return `You can't create this schedule since it clashes with ${label}: ${title}${time}.`;
}
