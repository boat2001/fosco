// Sample notices, so the noticeboard is legible before College offices start posting.
//
// Each is marked twice: the author `sample` (no such account, so only an admin
// can edit or remove them) and a "Sample:" title, so nobody reading the live
// board mistakes them for real notices. Dates are relative to when they are
// written — a demo with last term's deadlines on it convinces nobody.
import { query, transaction } from './db.js';

export const SAMPLE_AUTHOR = 'sample';
const PREFIX = 'Sample: ';

const day = (n) => {
  const d = new Date(Date.now() + n * 86400000);
  return d.toISOString().slice(0, 19).replace('T', ' ');
};

const SAMPLE_NOTICES = [
  {
    title: 'Second semester registration closes Friday',
    body: 'All continuing students must complete online registration before 5:00 pm on Friday. Late registration attracts a penalty and you will not appear on lecture attendance lists until it is cleared.',
    category: 'Academic', source: 'Academic Office', audience: 'Students',
    pinned: 1, urgent: 1, due_at: day(4),
  },
  {
    title: 'Second fees instalment now due',
    body: 'The second instalment of academic user fees is due this month. Payment is by bank transfer or at the Finance Office between 9:00 am and 3:00 pm.',
    category: 'Fees', source: 'Finance Office', audience: 'Students',
    pinned: 1, urgent: 0, due_at: day(11),
  },
  {
    title: 'End of semester examination timetable published',
    body: 'The provisional timetable is on the noticeboard outside the Examinations Office. Report any clashes to your Head of Department before the end of next week.',
    category: 'Examinations', source: 'Registry', audience: 'Students',
    pinned: 0, urgent: 0, due_at: day(9),
  },
  {
    title: 'Water supply interruption — Wednesday morning',
    body: 'Ghana Water will be working on the Assin Fosu main on Wednesday between 6:00 am and 12:00 noon. Halls of residence should store water on Tuesday evening.',
    category: 'Hostel', source: 'Estates', audience: 'Everyone',
    pinned: 0, urgent: 1, expires_at: day(3),
  },
  {
    title: 'Staff durbar — Thursday, 10:00 am, Assembly Hall',
    body: 'All teaching and non-teaching staff are expected. The agenda covers the academic calendar, the affiliation review and staff development plans for the year.',
    category: 'General', source: "Principal's Office", audience: 'Staff',
    pinned: 0, urgent: 0, due_at: day(2),
  },
  {
    title: 'SRC general meeting and executive handover',
    body: 'The outgoing executive will present accounts before the handover. All students are invited to attend and ask questions.',
    category: 'SRC', source: 'SRC', audience: 'Students',
    pinned: 0, urgent: 0, due_at: day(6),
  },
  {
    title: 'Inter-departmental football: Science 2 – 1 Languages',
    body: 'Science Department go top of the table after Saturday’s win at the college park. Next fixture: Mathematics against Social Sciences on Saturday at 3:30 pm.',
    category: 'Sports', source: 'Sports Directorate', audience: 'Everyone',
    pinned: 0, urgent: 0,
  },
  {
    title: 'Free medical screening at the college clinic',
    body: 'The clinic is offering free blood pressure and malaria screening to students and staff all week, 8:00 am to 4:00 pm. No appointment needed.',
    category: 'Health', source: 'College Clinic', audience: 'Everyone',
    pinned: 0, urgent: 0, expires_at: day(5),
  },
  {
    title: 'Library opening hours extended for revision',
    body: 'From Monday the library and e-learning centre will stay open until 10:00 pm on weekdays through to the end of examinations.',
    category: 'Academic', source: 'College Library', audience: 'Students',
    pinned: 0, urgent: 0,
  },
  {
    title: 'Teaching practice placement lists are out',
    body: 'Level 300 students should check their placement school and reporting date with their department secretary. Travel allowances will be paid on reporting.',
    category: 'Academic', source: 'Academic Office', audience: 'Level 300',
    pinned: 0, urgent: 0, due_at: day(14),
  },
];

/**
 * Replaces any earlier samples with a fresh set dated from now. Real notices are
 * never touched. Earlier versions seeded these same titles unmarked under the
 * office posters' accounts, so those exact titles are cleared too.
 */
export async function replaceSampleNotices() {
  const titles = SAMPLE_NOTICES.map((n) => n.title);
  let removed = 0;
  await transaction(async (client) => {
    removed = (await query(
      `DELETE FROM notices WHERE author = ? OR (title = ANY(?) AND author IN ('academic', 'finance', 'registry', 'src', 'sports'))`,
      [SAMPLE_AUTHOR, titles],
      client
    )).rowCount;
    for (const [i, n] of SAMPLE_NOTICES.entries()) {
      await query(`
        INSERT INTO notices (title, body, category, source, audience, pinned, urgent, due_at, expires_at, author, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        PREFIX + n.title, n.body, n.category, n.source, n.audience,
        n.pinned, n.urgent, n.due_at || '', n.expires_at || '', SAMPLE_AUTHOR,
        // Staggered back over a few days so relative times read naturally.
        day(-i * 0.4),
      ], client);
    }
  });
  return { removed, added: SAMPLE_NOTICES.length };
}
