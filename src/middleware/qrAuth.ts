import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { dbInstance } from '../services/dbService.ts';

const QR_SECRET = process.env.QR_SECRET || 'super-secret-key-for-myanmar-sme-qr-tables-2026';

export interface TableSessionRequest extends Request {
  tableSession?: {
    tenantId: string;
    branchId: string;
    tableId: string;
    tableNumber: string;
    sessionKey: string;
  };
}

// Generate cryptographically signed, time-sensitive Table Token (expires in 3 hours)
export function generateTableToken(payload: {
  tenantId: string;
  branchId: string;
  tableId: string;
  tableNumber: string;
  sessionKey: string;
}) {
  return jwt.sign(payload, QR_SECRET, { expiresIn: '3h' });
}

// Verify Table QR Token Middleware for customers ordering
export function verifyTableSession(req: TableSessionRequest, res: Response, next: NextFunction) {
  const token = req.headers['x-table-token'] as string || req.query.token as string;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Table QR Token is required' });
  }

  try {
    const decoded = jwt.verify(token, QR_SECRET) as any;
    
    // Cross-verify with DB to ensure session was not cleared/invalidated by Cashier
    const table = dbInstance.tables.find(t => t.id === decoded.tableId);
    if (!table) {
      return res.status(404).json({ error: 'Table not found' });
    }

    // Check if the QR token matches the current active table session
    if (table.activeSessionToken && table.activeSessionToken !== decoded.sessionKey) {
      return res.status(403).json({
        error: 'Session Expired: This table QR session has been cleared. Please scan the newly printed QR code.',
        code: 'QR_SESSION_EXPIRED'
      });
    }

    req.tableSession = {
      tenantId: decoded.tenantId,
      branchId: decoded.branchId,
      tableId: decoded.tableId,
      tableNumber: decoded.tableNumber,
      sessionKey: decoded.sessionKey
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Session Expired: Table QR code has expired after 3 hours. Please request a new one from the waiter.' });
    }
    return res.status(401).json({ error: 'Unauthorized: Invalid Table QR code' });
  }
}

// Verify socket connection token
export function verifySocketToken(token: string): any {
  try {
    const decoded = jwt.verify(token, QR_SECRET) as any;
    const table = dbInstance.tables.find(t => t.id === decoded.tableId);
    if (!table || (table.activeSessionToken && table.activeSessionToken !== decoded.sessionKey)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
