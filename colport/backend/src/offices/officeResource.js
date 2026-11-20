const { Prisma } = require('@prisma/client');

/*
 * Each office record type is a dedicated table described once in ./definitions.js.
 * This module turns a definition into input parsing, role checks and the
 * college-scoped list/create/update handlers, so every office follows the same rules.
 */

class ValidationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const userRoles = (user) =>
  [...new Set([...(user?.roles || []), user?.activeRole, user?.mainRole].filter(Boolean))];

const hasAnyRole = (user, roles) => userRoles(user).some((role) => roles.includes(role));

const canRead = (resource, user) =>
  user?.userType === 'admin' && hasAnyRole(user, [...resource.write, ...resource.read]);
const canWrite = (resource, user) => user?.userType === 'admin' && hasAnyRole(user, resource.write);

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

/** Converts one submitted value to the column's type, or throws a message the officer can act on. */
const parseValue = (field, raw) => {
  const { label } = field;
  switch (field.type) {
    case 'int': {
      const value = Number(raw);
      if (!Number.isInteger(value)) throw new ValidationError(`${label} must be a whole number.`);
      if (field.min !== undefined && value < field.min) throw new ValidationError(`${label} must be at least ${field.min}.`);
      if (field.max !== undefined && value > field.max) throw new ValidationError(`${label} must be at most ${field.max}.`);
      return value;
    }
    case 'money': {
      const text = String(raw).trim();
      if (!/^\d+(\.\d{1,2})?$/.test(text)) throw new ValidationError(`${label} must be an amount such as 1250.00.`);
      return new Prisma.Decimal(text);
    }
    case 'date': {
      const text = String(raw).trim().slice(0, 10);
      const value = new Date(`${text}T00:00:00.000Z`);
      if (!DATE_ONLY.test(text) || Number.isNaN(value.getTime()) || value.toISOString().slice(0, 10) !== text) {
        throw new ValidationError(`${label} must be a valid date.`);
      }
      return value;
    }
    case 'time': {
      const text = String(raw).trim();
      if (!TIME.test(text)) throw new ValidationError(`${label} must be a time such as 08:30.`);
      return text;
    }
    case 'enum': {
      const text = String(raw).trim();
      if (!field.options.includes(text)) throw new ValidationError(`${label} must be one of: ${field.options.join(', ')}.`);
      return text;
    }
    case 'email': {
      const text = String(raw).trim().toLowerCase();
      if (!EMAIL.test(text) || text.length > 254) throw new ValidationError(`${label} must be a valid email address.`);
      return text;
    }
    default: {
      if (typeof raw !== 'string' && typeof raw !== 'number') throw new ValidationError(`${label} must be text.`);
      const text = String(raw).trim();
      const maxLength = field.maxLength || (field.type === 'longtext' ? 5000 : 200);
      if (text.length > maxLength) throw new ValidationError(`${label} must be ${maxLength} characters or fewer.`);
      if (field.pattern && !field.pattern.test(text)) throw new ValidationError(field.patternMessage || `${label} is not in the expected format.`);
      return text;
    }
  }
};

/**
 * Reads only the fields the definition allows a client to set. On create every
 * required field must be present; on update only the submitted fields change, and
 * a required field cannot be cleared.
 */
const parseInput = (resource, body, { partial }) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ValidationError('Send the record as a JSON object.');
  const data = {};
  for (const field of resource.fields) {
    if (field.readOnly || (partial && field.createOnly)) continue;
    const provided = Object.prototype.hasOwnProperty.call(body, field.key);
    if (!provided) {
      if (!partial && field.required && field.default === undefined) throw new ValidationError(`${field.label} is required.`);
      if (!partial && field.default !== undefined) data[field.key] = field.default;
      continue;
    }
    const raw = body[field.key];
    if (isBlank(raw)) {
      if (field.required) throw new ValidationError(`${field.label} is required.`);
      data[field.key] = null;
      continue;
    }
    data[field.key] = parseValue(field, raw);
  }
  return data;
};

/** The field list a client needs to render forms and tables; server-only details stay here. */
const describeField = (field) => {
  const out = { key: field.key, label: field.label, type: field.type, required: !!field.required };
  for (const key of ['options', 'min', 'max', 'maxLength', 'ref', 'readOnly', 'createOnly', 'help', 'columnLabel']) {
    if (field[key] !== undefined) out[key] = field[key];
  }
  if (field.type === 'ref') out.refLabel = field.labelField;
  if (field.default !== undefined) out.default = field.default;
  return out;
};

const describeResource = (resource, user) => ({
  key: resource.key,
  title: resource.title,
  office: resource.office,
  fields: resource.fields.map(describeField),
  columns: resource.columns,
  derived: resource.derived || {},
  // What the dashboard counts for this register: by default, records whose status is still open.
  attention: resource.attention || (resource.openStatuses ? { values: resource.openStatuses, label: 'open' } : null),
  canWrite: canWrite(resource, user),
  canUpdate: canWrite(resource, user) && resource.updatable !== false
});

const refInclude = (resource) => {
  const include = {};
  for (const field of resource.fields) {
    if (field.type === 'ref') include[field.relation] = { select: { [field.labelField]: true } };
  }
  return Object.keys(include).length ? include : undefined;
};

/** Flattens a related record's label onto the row (stockItemId -> stockItemIdLabel) and applies derived values. */
const present = (resource, row) => {
  const out = { ...row };
  for (const field of resource.fields) {
    if (field.type !== 'ref') continue;
    out[`${field.key}Label`] = row[field.relation]?.[field.labelField] ?? null;
    delete out[field.relation];
  }
  return resource.decorate ? resource.decorate(out) : out;
};

const respondError = (res, error) => {
  if (error instanceof ValidationError) return res.status(error.status).json({ message: error.message });
  throw error;
};

const createHandlers = (resource, { prisma, trackEvent }) => {
  const delegate = (client) => client[resource.model];
  const event = (req, action, item, metadata) =>
    trackEvent(req, {
      module: 'offices',
      action: `${resource.entity}_${action}`,
      entity: resource.entity,
      entityId: item?.id,
      status: item?.status ?? 'success',
      metadata
    });

  const scopeWhere = async (req) => (resource.scope ? resource.scope(req, { prisma }) : {});
  // Re-read a written row so related labels (e.g. the stock item's name) come back with it.
  const reload = (item) =>
    refInclude(resource) ? delegate(prisma).findUnique({ where: { id: item.id }, include: refInclude(resource) }) : item;

  const list = async (req, res) => {
    if (!canRead(resource, req.user)) return res.status(403).json({ message: 'Forbidden' });
    try {
      const where = { collegeId: req.collegeId, ...(await scopeWhere(req)) };
      const rows = await delegate(prisma).findMany({
        where,
        include: refInclude(resource),
        orderBy: resource.orderBy || { createdAt: 'desc' },
        take: 1000
      });
      return res.json(rows.map((row) => present(resource, row)));
    } catch (error) {
      return respondError(res, error);
    }
  };

  const create = async (req, res) => {
    if (!canWrite(resource, req.user)) return res.status(403).json({ message: 'Forbidden' });
    try {
      const data = parseInput(resource, req.body, { partial: false });
      Object.assign(data, await scopeWhere(req));
      const ctx = { prisma, req, collegeId: req.collegeId, ValidationError };
      if (resource.validate) await resource.validate(data, null, ctx);
      const record = { ...data, collegeId: req.collegeId, createdById: req.user.id };
      const item = resource.onCreate
        ? await prisma.$transaction((tx) => resource.onCreate(record, { ...ctx, tx }))
        : await delegate(prisma).create({ data: record });
      await event(req, 'created', item);
      return res.status(201).json(present(resource, await reload(item)));
    } catch (error) {
      return respondError(res, error);
    }
  };

  const update = async (req, res) => {
    if (!canWrite(resource, req.user) || resource.updatable === false) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    try {
      const scope = await scopeWhere(req);
      const existing = await delegate(prisma).findFirst({ where: { id: req.params.id, collegeId: req.collegeId, ...scope } });
      if (!existing) return res.status(404).json({ message: `${resource.singular} not found` });
      // Scoped values (a head of department's department) cannot be edited away.
      const data = { ...parseInput(resource, req.body, { partial: true }), ...scope };
      if (!Object.keys(data).length) throw new ValidationError('Nothing to update.');
      const ctx = { prisma, req, collegeId: req.collegeId, ValidationError };
      if (resource.validate) await resource.validate({ ...existing, ...data }, existing, ctx);
      const item = resource.onUpdate
        ? await prisma.$transaction((tx) => resource.onUpdate(existing, data, { ...ctx, tx }))
        : await delegate(prisma).update({ where: { id: existing.id }, data });
      await event(req, 'updated', item, { fields: Object.keys(data) });
      return res.json(present(resource, await reload(item)));
    } catch (error) {
      return respondError(res, error);
    }
  };

  return { list, create, update };
};

module.exports = {
  ValidationError,
  userRoles,
  hasAnyRole,
  canRead,
  canWrite,
  parseInput,
  describeResource,
  present,
  createHandlers
};
