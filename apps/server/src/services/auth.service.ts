import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "@deep/config";
import {
  authRegisterSchema,
  authCredentialsSchema,
} from "../schemas/auth.schema";
import { userRepository, sessionRepository } from "@deep/db";
import { AppError } from "../utils/errors";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 1000 * 60 * 60 * 24 * 30,
};

function signTokens(userId: string, role: string, sessionId: string) {
  const accessToken = jwt.sign(
    { sub: userId, role, sessionId },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
  const refreshToken = jwt.sign(
    { sub: userId, role, sessionId },
    env.JWT_REFRESH_SECRET,
    { expiresIn: "30d" },
  );
  return { accessToken, refreshToken };
}

function publicUser(user: {
  id: string;
  email: string;
  name: string;
  role: string;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export const authService = {
  async register(input: unknown) {
    const data = authRegisterSchema.parse(input);
    const existingUser = await userRepository.findByEmail(data.email);
    if (existingUser) {
      throw new AppError("User already exists", 409, "USER_EXISTS");
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await userRepository.create({
      email: data.email,
      name: data.name,
      passwordHash,
      role: "user",
    });

    const session = await sessionRepository.create({
      user: { connect: { id: user.id } },
      refreshTokenHash: "pending",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
    });

    const tokens = signTokens(user.id, user.role, session.id);
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
    await sessionRepository.updateRefreshTokenHash(
      session.id,
      refreshTokenHash,
    );

    return {
      payload: {
        user: publicUser(user),
        tokens: { accessToken: tokens.accessToken },
      },
      tokens: { ...tokens, sessionId: session.id },
      cookieOptions,
    };
  },

  async login(input: unknown) {
    const data = authCredentialsSchema.parse(input);
    const user = await userRepository.findByEmail(data.email);
    if (!user) {
      throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const matches = await bcrypt.compare(data.password, user.passwordHash);
    if (!matches) {
      throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const session = await sessionRepository.create({
      user: { connect: { id: user.id } },
      refreshTokenHash: "pending",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
    });

    const tokens = signTokens(user.id, user.role, session.id);
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
    await sessionRepository.updateRefreshTokenHash(
      session.id,
      refreshTokenHash,
    );

    return {
      payload: {
        user: publicUser(user),
        tokens: { accessToken: tokens.accessToken },
      },
      tokens: { ...tokens, sessionId: session.id },
      cookieOptions,
    };
  },

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) {
      throw new AppError("Refresh token missing", 401, "REFRESH_REQUIRED");
    }

    const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
      sub: string;
      role: string;
      sessionId: string;
    };
    const sessions = await sessionRepository.findActiveByUserId(decoded.sub);
    const session = sessions.find(
      (item: { id: string }) => item.id === decoded.sessionId,
    );
    if (!session) {
      throw new AppError("Session not found", 401, "SESSION_INVALID");
    }

    const sessionMatches = await bcrypt.compare(
      refreshToken,
      session.refreshTokenHash,
    );
    if (!sessionMatches) {
      throw new AppError("Session token mismatch", 401, "SESSION_INVALID");
    }

    const tokens = signTokens(decoded.sub, decoded.role, session.id);
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
    await sessionRepository.updateRefreshTokenHash(
      session.id,
      refreshTokenHash,
    );

    return {
      payload: { tokens: { accessToken: tokens.accessToken } },
      tokens: { ...tokens, sessionId: session.id },
      cookieOptions,
    };
  },

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
        sub: string;
        sessionId: string;
      };
      await sessionRepository.revokeById(decoded.sessionId);
    } catch {
      return;
    }
  },

  async logoutAllSessions(userId: string) {
    if (!userId) {
      throw new AppError("User id required", 400, "USER_ID_REQUIRED");
    }
    await sessionRepository.revokeByUserId(userId);
    await userRepository.updateRefreshTokenHash(userId, null);
  },

  async me(userId: string) {
    if (!userId) {
      throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    return publicUser(user);
  },
};
