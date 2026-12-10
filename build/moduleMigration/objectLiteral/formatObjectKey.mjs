export function formatObjectKey(key, isJson) {
	if (isJson) return JSON.stringify(key);
	if (/^[A-Za-z_$][\w$]*$/.test(key) || /^\d+$/.test(key)) return key;
	return `'${key.replaceAll("'", "\\'")}'`;
}
