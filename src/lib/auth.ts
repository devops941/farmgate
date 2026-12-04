import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { DEFAULT_ADMIN_EMAIL, ensureDefaultAdmin } from "@/lib/bootstrap-admin";
import { User, AccountStatus, UserRole } from "@/models/User";
import { loginSchema } from "@/lib/validators/auth";
import { authConfig } from "@/lib/auth.config";

declare module "next-auth" {
  interface User {
    id: string;
    role: UserRole;
    accountStatus: AccountStatus;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
      accountStatus: AccountStatus;
    };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        await connectDB();
        if (parsed.data.email.toLowerCase() === DEFAULT_ADMIN_EMAIL.toLowerCase()) {
          await ensureDefaultAdmin(true);
        }
        const user = await User.findOne({ email: parsed.data.email.toLowerCase() }).select(
          "+passwordHash"
        );
        if (!user) return null;
        if (user.accountStatus === "suspended") {
          throw new Error("Account suspended. Contact administrator.");
        }

        const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          accountStatus: user.accountStatus,
        };
      },
    }),
  ],
});
