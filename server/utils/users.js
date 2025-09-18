import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const USERS_FILE = path.join(process.cwd(), 'server', 'mock', 'users.json');

function ensureUsersFile() {
	const dir = path.dirname(USERS_FILE);
	if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
	if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');
}

function readUsers() {
	ensureUsersFile();
	try {
		const raw = fs.readFileSync(USERS_FILE, 'utf-8').trim() || '[]';
		const json = JSON.parse(raw);
		return Array.isArray(json) ? json : [];
	} catch {
		return [];
	}
}

function writeUsers(users) {
	fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export function findUserByEmail(email) {
	const users = readUsers();
	return users.find(u => u.email.toLowerCase() === String(email || '').toLowerCase()) || null;
}

export async function createUser({ name, email, password, role = 'user', orgName = '' }) {
	const existing = findUserByEmail(email);
	if (existing) {
		const err = new Error('User already exists');
		err.status = 409;
		throw err;
	}
	const users = readUsers();
	const id = 'USR-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
	const passwordHash = await bcrypt.hash(String(password), 10);
	const user = { id, name, email, passwordHash, role, orgName, createdAt: new Date().toISOString() };
	users.push(user);
	writeUsers(users);
	return { id, name, email, role, orgName, createdAt: user.createdAt };
}

export async function verifyCredentials(email, password) {
	const user = findUserByEmail(email);
	if (!user) return null;
	const ok = await bcrypt.compare(String(password), user.passwordHash);
	if (!ok) return null;
	return { id: user.id, name: user.name, email: user.email, role: user.role, orgName: user.orgName, createdAt: user.createdAt };
}


