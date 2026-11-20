const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const updateableFields = [
  'kind',
  'subject',
  'courseCode',
  'courseTitle',
  'timeRange',
  'duration',
  'location',
  'instructor',
  'day',
  'status',
  'priority',
  'type'
];

const pickAllowedFields = (updates = {}) => {
  const payload = {};
  updateableFields.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  return payload;
};

const parseTimeToMinutes = (value) => {
  if (!value) return null;
  const text = String(value).trim();
  if (!text) return null;

  const twentyFourHour = text.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (twentyFourHour) {
    const hours = Number(twentyFourHour[1]);
    const minutes = Number(twentyFourHour[2]);
    return hours * 60 + minutes;
  }

  const twelveHour = text.match(/^(\d{1,2}):([0-5]\d)\s*([AaPp][Mm])$/);
  if (twelveHour) {
    let hours = Number(twelveHour[1]) % 12;
    const minutes = Number(twelveHour[2]);
    const period = twelveHour[3].toUpperCase();
    if (period === 'PM') hours += 12;
    return hours * 60 + minutes;
  }

  return null;
};

const splitTimeRange = (timeRange) => {
  if (!timeRange) return { start: '', end: '' };
  const parts = String(timeRange).split(/\s*-\s*/);
  if (parts.length < 2) return { start: '', end: '' };
  return {
    start: parts[0]?.trim() || '',
    end: parts[1]?.trim() || ''
  };
};

const minutesToDurationLabel = (totalMinutes) => {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
};

const getDurationFromRange = (timeRange) => {
  const { start, end } = splitTimeRange(timeRange);
  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);
  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) return '';
  return minutesToDurationLabel(endMinutes - startMinutes);
};

const deriveStatusFromRange = (timeRange, fallback = 'upcoming') => {
  const { start, end } = splitTimeRange(timeRange);
  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);
  if (startMinutes === null || endMinutes === null) return fallback;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (startMinutes <= nowMinutes && endMinutes > nowMinutes) return 'ongoing';
  if (endMinutes <= nowMinutes) return 'completed';
  return 'upcoming';
};

const normalizeSchedulePayload = (body = {}, existing = null) => {
  const normalized = {
    ...body
  };

  if (normalized.location === undefined && normalized.venue !== undefined) {
    normalized.location = normalized.venue;
  }
  if (normalized.courseTitle === undefined && normalized.courseName !== undefined) {
    normalized.courseTitle = normalized.courseName;
  }

  const finalTimeRange = normalized.timeRange ?? existing?.timeRange;
  if (!normalized.duration && finalTimeRange) {
    normalized.duration = getDurationFromRange(finalTimeRange);
  }
  if (!normalized.status && finalTimeRange) {
    normalized.status = deriveStatusFromRange(finalTimeRange, existing?.status || 'upcoming');
  }

  delete normalized.venue;
  delete normalized.courseName;
  return normalized;
};

const getSchedule = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.id || req.query.studentId;
  const query = { collegeId };
  if (studentId) query.studentId = studentId;
  const items = await prisma.academicSchedule.findMany({
    where: query,
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'academics',
    action: 'schedule_viewed',
    entity: 'academic_schedule',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const getSummary = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.id || req.query.studentId;
  const query = { collegeId };
  if (studentId) query.studentId = studentId;

  const schedules = await prisma.academicSchedule.findMany({
    where: query,
    orderBy: { createdAt: 'desc' }
  });
  const lectures = schedules.filter((item) => item.kind === 'lecture');
  const studySchedules = schedules.filter((item) => item.kind === 'study');

  const stats = await prisma.libraryStats.findFirst({ where: { collegeId, studentId } });
  const resources = await prisma.libraryResource.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });

  const quickLinks = [
    { label: 'Lectures', count: lectures.length, icon: 'lecture' },
    { label: 'Study sessions', count: studySchedules.length, icon: 'study' },
    {
      label: 'Library resources',
      count: resources.reduce((sum, item) => sum + (item.materials?.length || 0), 0),
      icon: 'library'
    }
  ];

  await trackEvent(req, {
    module: 'academics',
    action: 'summary_viewed',
    entity: 'academic_summary',
    status: 'success',
    metadata: { lectures: lectures.length, studySchedules: studySchedules.length }
  });

  return res.json({
    lectures,
    studySchedules,
    libraryStats: stats || {},
    libraryResources: resources.map((item) => ({
      category: item.category,
      materials: item.materials || []
    })),
    quickLinks
  });
};

const createSchedule = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.id || req.body.studentId;
  const payload = normalizeSchedulePayload(req.body || {});
  const { kind } = payload;
  if (!kind) return res.status(400).json({ message: 'kind is required' });

  const schedule = await prisma.academicSchedule.create({
    data: {
      collegeId,
      studentId,
      kind,
      subject: payload.subject,
      courseCode: payload.courseCode,
      courseTitle: payload.courseTitle,
      timeRange: payload.timeRange,
      duration: payload.duration,
      location: payload.location,
      instructor: payload.instructor,
      day: payload.day,
      status: payload.status || 'upcoming',
      priority: payload.priority || 'medium',
      type: payload.type || 'self-study'
    }
  });

  await trackEvent(req, {
    module: 'academics',
    action: 'schedule_created',
    entity: 'academic_schedule',
    entityId: schedule.id,
    status: schedule.status,
    metadata: { kind: schedule.kind }
  });

  return res.status(201).json(schedule);
};

const updateSchedule = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const existing = await prisma.academicSchedule.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Schedule not found' });
  const normalized = normalizeSchedulePayload(req.body || {}, existing);
  const schedule = await prisma.academicSchedule.update({
    where: { id },
    data: pickAllowedFields(normalized)
  });
  await trackEvent(req, {
    module: 'academics',
    action: 'schedule_updated',
    entity: 'academic_schedule',
    entityId: schedule.id,
    status: schedule.status
  });
  return res.json(schedule);
};

const deleteSchedule = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const existing = await prisma.academicSchedule.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Schedule not found' });
  await prisma.academicSchedule.delete({ where: { id } });
  await trackEvent(req, {
    module: 'academics',
    action: 'schedule_deleted',
    entity: 'academic_schedule',
    entityId: id,
    status: 'deleted'
  });
  return res.json({ success: true });
};

module.exports = { getSchedule, getSummary, createSchedule, updateSchedule, deleteSchedule };
