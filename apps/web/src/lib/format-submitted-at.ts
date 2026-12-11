const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n: number) => String(n).padStart(2, "0");

/** "Dec 11, 02:27 PM" in the viewer's local time. */
export function formatSubmittedAt(input: Date | string): string {
	const date = new Date(input);
	const hours = date.getHours();
	const hour12 = hours % 12 === 0 ? 12 : hours % 12;
	return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${pad(hour12)}:${pad(date.getMinutes())} ${hours < 12 ? "AM" : "PM"}`;
}
