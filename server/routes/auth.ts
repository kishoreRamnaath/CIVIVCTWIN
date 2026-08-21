import { Router, Request, Response } from 'express';
import { db, User, hashPassword } from '../db.js';

export const authRouter = Router();

// Simple JWT / Session-like token encoder
function generateToken(user: User) {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + 7 * 24 * 3600 * 1000
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

export function parseToken(authHeader?: string): User | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const raw = Buffer.from(authHeader.substring(7), 'base64').toString('utf-8');
    const data = JSON.parse(raw);
    if (data.exp && data.exp > Date.now()) {
      return db.getUserById(data.id) || null;
    }
  } catch (err) {
    return null;
  }
  return null;
}

authRouter.post('/register', (req: Request, res: Response): void => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: 'Name, email, and password are required' });
    return;
  }

  const existing = db.getUserByEmail(email);
  if (existing) {
    res.status(400).json({ error: 'Email already registered' });
    return;
  }

  const validRole = (role === 'Authority' || role === 'Administrator') ? role : 'Citizen';
  const newUser: User = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password_hash: hashPassword(password),
    role: validRole,
    created_at: new Date().toISOString()
  };

  db.createUser(newUser);
  const token = generateToken(newUser);
  res.json({
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role
    }
  });
});

authRouter.post('/login', (req: Request, res: Response): void => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const user = db.getUserByEmail(email);
  if (!user || user.password_hash !== hashPassword(password)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = generateToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Quick 1-Click Demo Login for Judges
authRouter.post('/demo-login', (req: Request, res: Response): void => {
  const requestedRole = req.body.role || 'Authority';
  let targetUser = db.getUsers().find(u => u.role === requestedRole);

  if (!targetUser) {
    targetUser = db.getUsers()[0];
  }

  const token = generateToken(targetUser);
  res.json({
    token,
    user: {
      id: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role
    }
  });
});

authRouter.get('/me', (req: Request, res: Response): void => {
  const authHeader = req.headers.authorization;
  const user = parseToken(authHeader);
  if (!user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

authRouter.post('/logout', (_req: Request, res: Response): void => {
  res.json({ message: 'Logged out successfully' });
});
