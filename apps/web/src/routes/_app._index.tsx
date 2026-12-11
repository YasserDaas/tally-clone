import { useRouteLoaderData } from "react-router";

import type { clientLoader } from "./_app";

export default function Dashboard() {
  const data = useRouteLoaderData<typeof clientLoader>("routes/_app");
  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-muted-foreground">Welcome {data?.user.name}</p>
    </div>
  );
}
