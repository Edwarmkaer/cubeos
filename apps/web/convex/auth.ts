import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupGithub } from "@convex-dev/auth/methods/github/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";

import { components, internal } from "./_generated/api";

/** Orígenes a los que puede volver un inicio de sesión OAuth. */
const ORIGINS = ["http://localhost:3100", "http://127.0.0.1:3100", "https://cubeos-ruby.vercel.app"];

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGithub, completeSignInWithGithub } = setupGithub(auth, {
  component: components.authGithub,
  allowedRedirectOrigins: ORIGINS,
}).attachUserCallbacks({ createUser: internal.users.createUserGithub });

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(auth, {
  component: components.authGoogle,
  allowedRedirectOrigins: ORIGINS,
}).attachUserCallbacks({ createUser: internal.users.createUserGoogle });

export const { signUpWithUsernamePassword, signInWithUsernamePassword } = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({ createUser: internal.users.createUserPassword });
