import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole, dbInstance } from '../services/dbService.ts';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-myanmar-sme-qr-saas-2026';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    tenantId: string | null;
    branchId: string | null;
  };
}

// Generate JWT token for Staff authentication
export function generateStaffToken(user: {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string | null;
  branchId: string | null;
}) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
      branchId: user.branchId,
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

// Staff authentication middleware
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
}

// Role Authorization and Tenant/Branch Isolation enforcement
export function authorizeRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { role, tenantId, branchId } = req.user;

    // SUPER_ADMIN has global overrides
    if (role === UserRole.SUPER_ADMIN) {
      return next();
    }

    // Check if the role is allowed
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        error: `Forbidden: Access restricted. Required roles: ${allowedRoles.join(', ')}`,
      });
    }

    // Row-level multi-tenancy enforcement:
    // Inject tenantId and branchId to the request query or body parameters
    // so controllers can strictly filter by the authenticated user's scope.
    if (tenantId) {
      req.query.tenantId = tenantId;
    }
    if (branchId) {
      req.query.branchId = branchId;
    }

    next();
  };
}
