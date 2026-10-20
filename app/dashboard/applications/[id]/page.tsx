import ApplicationDetailsClient from "@/app/components/applications/ApplicationsDetailsClient";

type ApplicationPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ApplicationPage({
  params,
}: ApplicationPageProps) {
  const { id } = await params;

  return <ApplicationDetailsClient applicationId={id} />;
}
