async function request(path = '', method = 'GET', data) {
  const response = await fetch('/api/issues' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Unable to load issues.');
  return result;
}

export const listIssues = () => request();
export const createIssue = (data) => request('', 'POST', data);
export const updateIssue = (issue, data) =>
  request('/' + issue._id, 'PATCH', { ...data, version: issue.version });
export const deleteIssue = (issue) =>
  request('/' + issue._id, 'DELETE', { version: issue.version });
