import { Button } from "@tally-clone/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@tally-clone/ui/components/card";
import { Input } from "@tally-clone/ui/components/input";
import { Label } from "@tally-clone/ui/components/label";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import z from "zod";

import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

const copy = {
  "sign-in": {
    title: "Sign in",
    description: "Welcome back. Enter your details to continue.",
    submit: "Sign in",
    switchText: "Need an account?",
    switchLink: "Sign up",
    switchTo: "/sign-up",
  },
  "sign-up": {
    title: "Create an account",
    description: "Sign up with your email and a password.",
    submit: "Sign up",
    switchText: "Already have an account?",
    switchLink: "Sign in",
    switchTo: "/sign-in",
  },
} as const;

const schema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type Errors = Partial<Record<"name" | "email" | "password" | "form", string>>;

export function AuthForm({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const c = copy[mode];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = (mode === "sign-in" ? schema.omit({ name: true }) : schema).safeParse(raw);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setPending(true);
    const { email, password } = parsed.data;
    const result =
      mode === "sign-in"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: raw.name });
    setPending(false);
    if (result.error) {
      setErrors({ form: result.error.message || result.error.statusText });
      return;
    }
    navigate("/");
  }

  return (
    <Card className="mx-auto mt-16 w-full max-w-sm">
      <CardHeader>
        <CardTitle>{c.title}</CardTitle>
        <CardDescription>{c.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {mode === "sign-up" && (
            <Field id="name" label="Name" error={errors.name} autoComplete="name" />
          )}
          <Field id="email" label="Email" type="email" error={errors.email} autoComplete="email" />
          <Field
            id="password"
            label="Password"
            type="password"
            error={errors.password}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          />
          {errors.form && (
            <p role="alert" className="text-sm text-destructive">
              {errors.form}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Please wait..." : c.submit}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {c.switchText}{" "}
          <Link to={c.switchTo} className="text-foreground underline underline-offset-4">
            {c.switchLink}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

function Field({
  id,
  label,
  error,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  error?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} type={type} autoComplete={autoComplete} aria-invalid={!!error} />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
