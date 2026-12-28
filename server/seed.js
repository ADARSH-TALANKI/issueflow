import 'dotenv/config';
import { connect, disconnect } from './db.js';
import Issue from './models/Issue.js';

const samples = [
  [
    'Checkout fails on saved cards',
    'Web app',
    'Urgent',
    'Open',
    'Maya Chen',
    'Reproduce with a saved card after changing the billing address.',
  ],
  [
    'Search results flicker while typing',
    'Mobile',
    'High',
    'In progress',
    'Sam Rivera',
    'Type several letters quickly on a slow connection. Older results briefly replace the new query.',
  ],
  [
    'Duplicate webhook deliveries',
    'API',
    'High',
    'Resolved',
    'Arun Nair',
    'The same event sometimes creates two notifications.',
    'Added idempotency checks for incoming event IDs.',
  ],
  [
    'Fix focus ring on modal close',
    'Design system',
    'Medium',
    'Closed',
    'Leah Kim',
    'Keyboard focus disappears when the overlay closes.',
    'Restored focus to the original trigger and checked keyboard navigation.',
  ],
  [
    'Avatar upload loses transparency',
    'Mobile',
    'Medium',
    'Open',
    'Leah Kim',
    'Transparent PNG avatars show a black background.',
  ],
  [
    'Retry failed invoice exports',
    'API',
    'Urgent',
    'In progress',
    'Arun Nair',
    'Retry transient upstream errors without duplicating invoice files.',
  ],
  [
    'Align dropdown icons in compact mode',
    'Design system',
    'Low',
    'Resolved',
    'Maya Chen',
    'The icon sits below the baseline in compact menus.',
    'Updated flex alignment and verified both menu sizes.',
  ],
  [
    'Reset filters on workspace switch',
    'Web app',
    'Low',
    'Closed',
    'Sam Rivera',
    'Old filters hide issues in the new workspace.',
    'Reset filter state on workspace change.',
  ],
  [
    'Expose rate limit reset time',
    'API',
    'Low',
    'Open',
    '',
    'Return the time at which the client can retry.',
  ],
  [
    'Support keyboard shortcuts in search',
    'Web app',
    'Medium',
    'In progress',
    'Maya Chen',
    'Allow opening search without touching the mouse.',
  ],
  [
    'Long labels overflow narrow screens',
    'Design system',
    'High',
    'Open',
    'Sam Rivera',
    'The label clips at 360px viewport width.',
  ],
  [
    'Keep scroll position on back',
    'Mobile',
    'Medium',
    'Resolved',
    'Leah Kim',
    'Returning from a detail view jumps to the top.',
    'Saved and restored the visible list index.',
  ],
];

try {
  await connect();
  if (await Issue.exists({})) {
    console.log('Board already has issues. No changes made.');
  } else {
    const rows = samples.map(
      ([title, project, priority, status, assignee, description, resolution = ''], i) => {
        const updatedAt = new Date(Date.now() - 3600000 * (i * 6 + 1));
        const createdAt = new Date(updatedAt.getTime() - (status === 'Open' ? 0 : 86400000));
        const history = [{ summary: 'Created as Open', at: createdAt }];
        if (status !== 'Open')
          history.push({ summary: 'Open → ' + status, at: updatedAt, note: resolution });
        return {
          key: 'IF-' + (128 - i),
          title,
          project,
          priority,
          status,
          assignee,
          description,
          resolution,
          history,
          createdAt,
          updatedAt,
        };
      },
    );
    await Issue.insertMany(rows);
    console.log('Inserted ' + rows.length + ' sample issues.');
  }
} finally {
  await disconnect();
}
