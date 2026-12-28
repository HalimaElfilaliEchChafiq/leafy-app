import { ButtonLink, PageHeading } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <PageHeading title="This page does not exist">
        <p>The link may be incomplete, or the oil is no longer in the catalogue.</p>
      </PageHeading>
      <div className="shell pb-24">
        <ButtonLink href="/shop">See all oils</ButtonLink>
      </div>
    </>
  );
}
