export const supportsNotifications = false;
export async function enableNotifications() { return false; }
export async function replaceReminder(_deadline: number | undefined, _title: string, _body: string) {}
export async function updateBadge(_count: number) {}
