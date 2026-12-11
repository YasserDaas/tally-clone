import { Toaster } from "@tally-clone/ui/components/sonner";
import { QueryClientProvider } from "@tanstack/react-query";

import "./index.css";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Loader2Icon } from "lucide-react";
import {
	isRouteErrorResponse,
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
	useMatches
} from "react-router";

import type { Route } from "./+types/root";
import Header from "./components/header";
import { APP_NAME } from "./lib/page-title";
import { ThemeProvider } from "./components/theme-provider";
import { queryClient } from "./utils/trpc";

const THEME_STORAGE_KEY = "vite-ui-theme";

/**
 * Runs before first paint in the prebuilt index.html (SPA mode only prerenders `Layout` and
 * `HydrateFallback`), so the loading screen already has the saved or system theme. Mirrors
 * next-themes, which takes over once the app hydrates.
 */
const themeScript = `(() => {
	try {
		const saved = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
		const theme = saved === "light" || saved === "dark" ? saved
			: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
		document.documentElement.classList.add(theme);
		document.documentElement.style.colorScheme = theme;
	} catch {}
})()`;

export function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<script dangerouslySetInnerHTML={{ __html: themeScript }} />
				<Meta />
				<Links />
			</head>
			<body>
				{children}
				<ScrollRestoration />
				<Scripts />
			</body>
		</html>
	);
}

export function HydrateFallback() {
	return (
		<div role="status" className="flex h-svh items-center justify-center bg-background">
			<title>{APP_NAME}</title>
			<Loader2Icon className="size-6 animate-spin text-muted-foreground" aria-hidden />
			<span className="sr-only">Loading…</span>
		</div>
	);
}

/** Routes that set `handle = { standalone: true }` render without the app header (e.g. the Public link). */
function useStandalone() {
	return useMatches().some((m) => (m.handle as { standalone?: boolean } | undefined)?.standalone);
}

export default function App() {
	const standalone = useStandalone();
	return (
		<QueryClientProvider client={queryClient}>
			<ThemeProvider
				attribute="class"
				defaultTheme="system"
				enableSystem
				disableTransitionOnChange
				storageKey={THEME_STORAGE_KEY}
				// Its own anti-flash script only renders client-side here, where it never runs
				// (themeScript does that job); a data-block type keeps React from warning about it.
				scriptProps={{ type: "application/json" }}
			>
				<div className={standalone ? "h-svh" : "grid grid-rows-[auto_1fr] h-svh"}>
					{!standalone && <Header />}
					<Outlet />
				</div>
				<Toaster richColors />
			</ThemeProvider>
			<ReactQueryDevtools position="bottom" buttonPosition="bottom-right" />
		</QueryClientProvider>
	);
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	let message = "Oops!";
	let details = "An unexpected error occurred.";
	let stack: string | undefined;
	if (isRouteErrorResponse(error)) {
		message = error.status === 404 ? "404" : "Error";
		details =
			error.status === 404 ? "The requested page could not be found." : error.statusText || details;
	} else if (import.meta.env.DEV && error && error instanceof Error) {
		details = error.message;
		stack = error.stack;
	}
	return (
		<main className="pt-16 p-4 container mx-auto">
			<title>{`${message} - ${APP_NAME}`}</title>
			<h1>{message}</h1>
			<p>{details}</p>
			{stack && (
				<pre className="w-full p-4 overflow-x-auto">
					<code>{stack}</code>
				</pre>
			)}
		</main>
	);
}
