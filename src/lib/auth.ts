import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import db from "./db";
import bcrypt from "bcryptjs";
import { logSecurityEvent } from "./audit";

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                identity: { label: "Identity", type: "text" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.identity || !credentials?.password) return null;

                try {
                    const user = await db.user.findFirst({
                        where: {
                            OR: [
                                { email: credentials.identity },
                                { username: credentials.identity }
                            ]
                        }
                    });

                    console.log('Login attempt for identity:', credentials.identity, 'User found:', !!user);

                    if (!user) return null;

                    const isValid = await bcrypt.compare(credentials.password, user.password);
                    console.log('Password valid:', isValid);

                    if (!isValid) return null;

                    return { id: user.id, email: user.email, name: user.name };
                } catch (e) {
                    console.error(e);
                    return null;
                }
            }
        })
    ],
    session: {
        strategy: "jwt",
    },
    pages: {
        signIn: '/',
    },
    callbacks: {
        async session({ session, token }) {
            if (session.user && token.sub) {
                session.user.id = token.sub;
            }
            return session;
        }
    },
    events: {
        async signIn({ user }) {
            await logSecurityEvent('User Login', user.email || user.id || 'Unknown', 'INFO');
            if (user.id) {
                await db.user.update({
                    where: { id: user.id },
                    data: {
                        isOnline: true,
                        lastLogin: new Date(),
                        lastHeartbeat: new Date()
                    }
                });
            }
        },
        async signOut({ token }) {
            await logSecurityEvent('User Logout', token.email || 'Unknown', 'INFO');
            if (token.sub) {
                await db.user.update({
                    where: { id: token.sub },
                    data: { isOnline: false }
                });
            }
        }
    }
};
