export function decode_vapid_key(value: string): Uint8Array {
	const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
	const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
	const raw = atob(padded);
	return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}
