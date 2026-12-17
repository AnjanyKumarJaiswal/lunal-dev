import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
} from "framer-motion";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { IconEye, IconEyeOff, IconLock } from "@/icons";
import Spinner from "@/components/ui/Spinner";

import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/lib/toast";
import { lastSignInMethod, noteSignInAttempt } from "@/lib/lastSignIn";

export type AuthMode = "signin" | "signup";

interface AuthCardProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
}

const inputClass = "field";
const labelClass = "mb-[7px] block px-0.5 text-[13px] font-medium text-foreground";
const submitClass = "btn btn-primary mt-1 w-full";

const AuthCard = ({ mode, onModeChange }: AuthCardProps) => {
  const {
    loginWithGoogle,
    loginWithGithub,
    signInWithEmail,
    startEmailSignup,
    resendEmailVerification,
    verifyEmailCode,
    verifySignInCode,
    resendSignInCode,
    sendPasswordResetCode,
    resetPassword,
  } = useAuth();

  // Read once: how this browser signed in last time.
  const [lastUsed] = useState(lastSignInMethod);
  // Only on Sign in: on Sign up it would read as a suggestion to make a second account.
  const tag = (method: "google" | "github" | "email") =>
    mode === "signin" && lastUsed === method ? <LastUsed /> : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Signup code-verification phase.
  const [codeSent, setCodeSent] = useState(false);
  // Which flow the code belongs to: a new account's email, or an existing
  // account's extra sign-in step (new device / second factor).
  const [codeKind, setCodeKind] = useState<"signup" | "signin">("signup");
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Forgot-password phase.
  const [forgotPassword, setForgotPassword] = useState(false);
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Track content height so the card can animate when its contents change.
  const contentRef = useRef<HTMLDivElement>(null);
  // A motion value (not state) so resizing never re-renders the card, which
  // would restart in-flight layout animations like the tab pill.
  const contentHeight = useMotionValue<number | "auto">("auto");

  useEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    let measured = false;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.borderBoxSize[0]?.blockSize ?? node.offsetHeight;
      if (!measured) {
        measured = true;
        contentHeight.jump(next);
        return;
      }
      animate(contentHeight, next, {
        duration: 0.25,
        ease: [0.16, 1, 0.3, 1],
      });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [contentHeight]);

  const resetState = () => {
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setCodeSent(false);
    setCode("");
    setForgotPassword(false);
    setResetCodeSent(false);
    setResetCode("");
    setNewPassword("");
    setResetError(null);
  };

  const switchMode = (next: AuthMode) => {
    if (next === mode) return;
    resetState();
    onModeChange(next);
  };

  const handleGoogle = async () => {
    noteSignInAttempt("google");
    try {
      await loginWithGoogle();
    } catch {
      // Authentication errors are handled by the auth provider.
    }
  };

  const handleGithub = async () => {
    noteSignInAttempt("github");
    try {
      await loginWithGithub();
    } catch {
      // Authentication errors are handled by the auth provider.
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    noteSignInAttempt("email");

    const result =
      mode === "signin"
        ? await signInWithEmail(email.trim(), password)
        : await startEmailSignup(email.trim(), password);

    // On success the hook routes to the dashboard once the profile is loaded;
    // keep the loader up until then instead of flashing the form back.
    if (result.ok && result.status === "signed_in") return;

    if (result.ok && result.status === "verify_code") {
      setCodeKind(mode === "signin" ? "signin" : "signup");
      setCodeSent(true);
      if (mode === "signin") toast.success(result.message);
    } else if (!result.ok) {
      toast.error(result.message);
    }

    setIsSubmitting(false);
  };

  const handleVerifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isVerifying || code.trim().length < 6) return;

    setIsVerifying(true);
    const result =
      codeKind === "signin"
        ? await verifySignInCode(code.trim())
        : await verifyEmailCode(code.trim());
    if (result.ok && result.status === "signed_in") return;
    if (!result.ok) toast.error(result.message);
    setIsVerifying(false);
  };

  const handleResendCode = async () => {
    if (isResending) return;

    setIsResending(true);
    const result =
      codeKind === "signin"
        ? await resendSignInCode()
        : await resendEmailVerification(email.trim(), password);
    if (result.ok && result.status === "verify_code") setCodeSent(true);
    else if (!result.ok) toast.error(result.message);
    setIsResending(false);
  };

  const handleSendResetCode = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (isSendingReset || !email.trim()) return;

    setIsSendingReset(true);
    setResetError(null);
    const result = await sendPasswordResetCode(email.trim());
    if (result.ok) {
      setResetCodeSent(true);
    } else {
      setResetError(result.message);
    }
    setIsSendingReset(false);
  };

  const handleResetPassword = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (isResettingPassword || resetCode.trim().length < 6 || !newPassword) {
      return;
    }

    setIsResettingPassword(true);
    setResetError(null);
    const result = await resetPassword(resetCode.trim(), newPassword);
    if (!result.ok) setResetError(result.message);
    setIsResettingPassword(false);
  };

  const isSignup = mode === "signup";

  const heading = forgotPassword
    ? resetCodeSent
      ? "Set a new password"
      : "Reset your password"
    : codeSent
      ? codeKind === "signin"
        ? "Verify it's you"
        : "Verify your email"
      : isSignup
        ? "Create your account"
        : "Welcome back";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full max-w-[380px] rounded-[18px] bg-tray p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.035)]"
    >
      <motion.div
        style={{ height: contentHeight }}
        className="overflow-hidden rounded-2xl bg-surface shadow-card"
      >
        <div ref={contentRef} className="p-6">
          <h2
            key={heading}
            className="animate-blur-in text-lg leading-7 font-semibold tracking-[-0.015em] text-foreground"
          >
            {heading}
          </h2>

          {forgotPassword ? (
            resetCodeSent ? (
              <form
                className="mt-5 flex w-full flex-col gap-3"
                onSubmit={handleResetPassword}
              >
                <div>
                  <label
                    htmlFor="reset-code"
                    className={labelClass}
                  >
                    Code
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="123456"
                    value={resetCode}
                    onChange={(e) =>
                      setResetCode(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    className={`${inputClass} tracking-[0.3em] placeholder:tracking-normal`}
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-password"
                    className={labelClass}
                  >
                    New password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
                {resetError && (
                  <p role="alert" className="text-[13px] text-danger">{resetError}</p>
                )}
                <button
                  type="submit"
                  disabled={
                    isResettingPassword ||
                    resetCode.trim().length < 6 ||
                    !newPassword
                  }
                  className={submitClass}
                >
                  {isResettingPassword ? "Resetting..." : "Reset password"}
                </button>
              </form>
            ) : (
              <form
                className="mt-5 flex w-full flex-col gap-3"
                onSubmit={handleSendResetCode}
              >
                <div>
                  <label
                    htmlFor="forgot-email"
                    className={labelClass}
                  >
                    Email
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    required
                    autoFocus
                  />
                </div>
                {resetError && (
                  <p role="alert" className="text-[13px] text-danger">{resetError}</p>
                )}
                <button
                  type="submit"
                  disabled={isSendingReset || !email.trim()}
                  className={submitClass}
                >
                  {isSendingReset ? "Sending..." : "Send code"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotPassword(false);
                    setResetError(null);
                  }}
                  className="text-center text-[12.5px] font-medium text-fg-muted underline-offset-[3px] hover:text-foreground hover:underline"
                >
                  Back to sign in
                </button>
              </form>
            )
          ) : codeSent ? (
            <form
              className="mt-5 flex w-full flex-col gap-3"
              onSubmit={handleVerifyCode}
            >
              <p className="text-[13.5px] leading-5 text-fg-muted">
                Sent to{" "}
                <span className="font-medium text-foreground">
                  {email.trim()}
                </span>
              </p>
              <label className="field flex items-center gap-2">
                <IconLock className="size-4 shrink-0 text-fg-subtle" />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Verification code"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="h-full min-w-0 flex-1 bg-transparent tracking-[0.3em] outline-none placeholder:tracking-normal placeholder:text-fg-faint focus-visible:outline-none"
                  required
                  autoFocus
                />
              </label>
              <button
                type="submit"
                disabled={isVerifying || code.trim().length < 6}
                className={submitClass}
              >
                {isVerifying ? (
                  <>
                    <Spinner />
                    Verifying...
                  </>
                ) : (
                  "Verify & Continue"
                )}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isResending}
                  className="font-medium text-foreground underline-offset-[3px] hover:underline disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isResending ? "Sending..." : "Resend code"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCodeSent(false);
                    setCode("");
                  }}
                  className="text-fg-muted underline-offset-[3px] hover:text-foreground hover:underline"
                >
                  Use a different email
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="mt-5 flex h-9 w-full rounded-[9px] bg-tray p-1 shadow-[inset_0_0_0_var(--hairline)_var(--border)]">
                {(["signin", "signup"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchMode(tab)}
                    className={`relative flex-1 rounded-lg text-[13.5px] font-medium transition-colors ${
                      mode === tab
                        ? "text-foreground"
                        : "text-fg-muted hover:text-foreground"
                    }`}
                  >
                    {mode === tab && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 40,
                        }}
                        className="absolute inset-0 rounded-lg bg-surface shadow-pill dark:bg-muted"
                      />
                    )}
                    <span className="relative">
                      {tab === "signin" ? "Sign in" : "Sign up"}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleGoogle}
                  className="btn btn-secondary relative w-full"
                >
                  <FcGoogle size={18} />
                  <span>Continue with Google</span>
                  {tag("google")}
                </button>

                <button
                  type="button"
                  onClick={handleGithub}
                  className="btn btn-secondary relative w-full"
                >
                  <FaGithub size={18} />
                  <span>Continue with GitHub</span>
                  {tag("github")}
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-border" />
                  <p className="text-[12.5px] text-fg-subtle">or</p>
                  <div className="h-px flex-1 bg-border" />
                </div>

                <form
                  className="flex w-full flex-col gap-3"
                  onSubmit={handleSubmit}
                >
                  <div>
                    <label
                      htmlFor="email"
                      className={`${labelClass.replace("block", "flex")} items-center justify-between`}
                    >
                      Email
                      {mode === "signin" && lastUsed === "email" && <LastUsed inline />}
                    </label>
                    <input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="password"
                      className={labelClass}
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputClass} pr-10`}
                        required
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((current) => !current)}
                        className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-wash hover:text-foreground"
                      >
                        {showPassword ? (
                          <IconEyeOff className="size-4" />
                        ) : (
                          <IconEye className="size-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {!isSignup && (
                      <motion.div
                        key="forgot-password"
                        // Negative margin cancels the form gap while collapsed.
                        initial={{
                          height: 0,
                          opacity: 0,
                          marginTop: -12,
                        }}
                        animate={{
                          height: "auto",
                          opacity: 1,
                          marginTop: -4,
                        }}
                        exit={{ height: 0, opacity: 0, marginTop: -12 }}
                        transition={{
                          duration: 0.25,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="flex justify-end overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setForgotPassword(true)}
                          className="text-[12.5px] font-medium text-fg-muted underline-offset-[3px] hover:text-foreground hover:underline"
                        >
                          Forgot password?
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button
                    type="submit"
                    disabled={isSubmitting || !email.trim() || !password}
                    className={submitClass}
                  >
                    {isSubmitting ? (
                      <>
                        <Spinner />
                        {isSignup ? "Creating account..." : "Signing in..."}
                      </>
                    ) : isSignup ? (
                      "Sign up"
                    ) : (
                      "Sign in"
                    )}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

/** Tags the sign-in method this browser used last time: on a button's top-right corner, or inline beside a label. */
const LastUsed = ({ inline = false }: { inline?: boolean }) => (
  <span
    className={`pointer-events-none rounded-full px-2 py-0.5 text-[11px] font-medium text-fg-muted ${
      inline
        ? "bg-wash-strong"
        : // Sits on the border, so it needs to be opaque: the wash over the card's surface.
          "absolute top-0 right-3 -translate-y-1/2 bg-surface bg-[linear-gradient(var(--wash-strong),var(--wash-strong))]"
    }`}
  >
    Last used
  </span>
);

export default AuthCard;
