export class MigrationError extends Error {
	constructor(message, details = []) {
		super(message);
		this.name = 'MigrationError';
		this.details = details;
	}
}
