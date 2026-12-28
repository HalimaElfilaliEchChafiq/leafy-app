"use client";

import { useEffect } from "react";
import { Button, PageHeading } from "@/components/ui";
import { reportError } from "@/lib/report-error";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportError(error), [error]);
  return (
    <>
      <PageHeading title="The page could not be loaded">
        <p>Something went wrong on our side. Your cart is safe in this browser.</p>
      </PageHeading>
      <div className="shell pb-24">
        <Button onClick={retry}>Try again</Button>
      </div>
    </>
  );
}
