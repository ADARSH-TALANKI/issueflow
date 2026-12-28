export const statuses = ['Open', 'In progress', 'Resolved', 'Closed'];
export const priorities = ['Urgent', 'High', 'Medium', 'Low'];
export const projects = ['Web app', 'Mobile', 'API', 'Design system'];
export const needsResolution = (status) => ['Resolved', 'Closed'].includes(status);
